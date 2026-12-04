import json
from typing import Literal

from sqlalchemy import func
from sqlmodel import Session, select

from app.contract import (
    CONTRACT_VERSION,
    BuildIntake,
    BuildListResponse,
    BuildRecommendation,
    BuildSummary,
    MascotState,
    PriceBand,
    RiskTier,
    SavedBuild,
    SessionHistory,
    SessionMessageSchema,
    Slot,
)
from app.db.models import (
    BuildPartRecord,
    BuildRecord,
    SessionMessageRecord,
    SessionRecord,
    new_uuid,
    utc_now,
)


def is_legacy_contract_version(stored_version: str) -> bool:
    """Return True if the stored snapshot major version differs from current CONTRACT_VERSION."""
    try:
        stored_major = int(stored_version.split(".")[0])
        current_major = int(CONTRACT_VERSION.split(".")[0])
        return stored_major != current_major
    except (ValueError, IndexError):
        return True


def _default_build_title(recommendation: BuildRecommendation) -> str:
    cpu = next((bp.part.name for bp in recommendation.parts if bp.part.slot == Slot.CPU), "PC")
    gpu = next((bp.part.name for bp in recommendation.parts if bp.part.slot == Slot.GPU), "")
    short_gpu = gpu.replace("NVIDIA GeForce ", "").replace("AMD Radeon ", "")
    return f"{cpu} + {short_gpu}".strip()[:120]


class BuildRepository:
    """SQLite persistence repository for saved builds."""

    def __init__(self, session: Session) -> None:
        self._session = session

    def create(self, recommendation: BuildRecommendation, title: str | None = None) -> SavedBuild:
        build_id = new_uuid()
        now = utc_now()
        snapshot = recommendation.model_copy(update={"build_id": build_id})
        resolved_title = (title or "").strip() or _default_build_title(snapshot)

        record = BuildRecord(
            id=build_id,
            title=resolved_title,
            created_at=now,
            updated_at=now,
            risk_tier=snapshot.risk_tier.value,
            price_band=snapshot.price_band.value,
            intake_json=snapshot.intake.model_dump_json(),
            recommendation_json=snapshot.model_dump_json(),
            contract_version=snapshot.contract_version,
        )
        self._session.add(record)

        for bp in snapshot.parts:
            self._session.add(
                BuildPartRecord(
                    build_id=build_id,
                    slot=bp.part.slot.value,
                    part_id=bp.part.id,
                    name=bp.part.name,
                    brand=bp.part.brand,
                )
            )

        self._session.commit()
        self._session.refresh(record)
        return self._to_saved_build(record)

    def get(self, build_id: str) -> SavedBuild | None:
        record = self._session.get(BuildRecord, build_id)
        if record is None:
            return None
        return self._to_saved_build(record)

    def list(self, limit: int = 20, offset: int = 0) -> BuildListResponse:
        total = int(self._session.exec(select(func.count()).select_from(BuildRecord)).one())
        stmt = (
            select(BuildRecord)
            .order_by(BuildRecord.created_at.desc())  # type: ignore[attr-defined]
            .offset(offset)
            .limit(limit)
        )
        records = list(self._session.exec(stmt).all())

        build_ids = [r.id for r in records]
        parts_by_build: dict[str, dict[Slot, str]] = {bid: {} for bid in build_ids}
        if build_ids:
            parts_stmt = select(BuildPartRecord).where(
                BuildPartRecord.build_id.in_(build_ids)  # type: ignore[attr-defined]
            )
            for part_rec in self._session.exec(parts_stmt).all():
                parts_by_build[part_rec.build_id][Slot(part_rec.slot)] = part_rec.name

        items = [
            BuildSummary(
                id=r.id,
                title=r.title,
                created_at=r.created_at,
                risk_tier=RiskTier(r.risk_tier),
                price_band=PriceBand(r.price_band),
                contract_version=r.contract_version,
                is_legacy_contract=is_legacy_contract_version(r.contract_version),
                key_parts=parts_by_build.get(r.id, {}),
            )
            for r in records
        ]
        return BuildListResponse(items=items, total=total, limit=limit, offset=offset)

    def delete(self, build_id: str) -> bool:
        record = self._session.get(BuildRecord, build_id)
        if record is None:
            return False
        parts_stmt = select(BuildPartRecord).where(BuildPartRecord.build_id == build_id)
        for part_rec in self._session.exec(parts_stmt).all():
            self._session.delete(part_rec)
        self._session.delete(record)
        self._session.commit()
        return True

    def duplicate(self, build_id: str, new_title: str | None = None) -> SavedBuild | None:
        existing = self.get(build_id)
        if existing is None:
            return None
        title = (new_title or "").strip() or f"{existing.title} (cópia)"[:120]
        return self.create(existing.recommendation, title=title)

    @staticmethod
    def _to_saved_build(record: BuildRecord) -> SavedBuild:
        rec = BuildRecommendation.model_validate(json.loads(record.recommendation_json))
        return SavedBuild(
            id=record.id,
            title=record.title,
            created_at=record.created_at,
            updated_at=record.updated_at,
            risk_tier=RiskTier(record.risk_tier),
            price_band=PriceBand(record.price_band),
            contract_version=record.contract_version,
            is_legacy_contract=is_legacy_contract_version(record.contract_version),
            recommendation=rec,
        )


class SessionRepository:
    """SQLite persistence repository for assistant sessions and conversation history."""

    def __init__(self, session: Session) -> None:
        self._session = session

    def create(self, intake: BuildIntake | None = None) -> SessionHistory:
        record = SessionRecord(
            id=new_uuid(),
            created_at=utc_now(),
            intake_json=intake.model_dump_json() if intake is not None else None,
        )
        self._session.add(record)
        self._session.commit()
        self._session.refresh(record)
        return self._to_history(record, [])

    def get(self, session_id: str) -> SessionHistory | None:
        record = self._session.get(SessionRecord, session_id)
        if record is None:
            return None
        messages = self.list_messages(session_id)
        return self._to_history(record, messages)

    def update_intake(self, session_id: str, intake: BuildIntake) -> SessionHistory | None:
        record = self._session.get(SessionRecord, session_id)
        if record is None:
            return None
        record.intake_json = intake.model_dump_json()
        self._session.add(record)
        self._session.commit()
        self._session.refresh(record)
        return self._to_history(record, self.list_messages(session_id))

    def add_message(
        self,
        session_id: str,
        role: Literal["user", "assistant"],
        content: str,
        mascot_state: MascotState | None = None,
    ) -> SessionMessageSchema:
        msg = SessionMessageRecord(
            id=new_uuid(),
            session_id=session_id,
            role=role,
            content=content,
            mascot_state=mascot_state.value if mascot_state is not None else None,
            created_at=utc_now(),
        )
        self._session.add(msg)
        self._session.commit()
        self._session.refresh(msg)
        return self._to_message_schema(msg)

    def list_messages(self, session_id: str) -> list[SessionMessageSchema]:
        stmt = (
            select(SessionMessageRecord)
            .where(SessionMessageRecord.session_id == session_id)
            .order_by(SessionMessageRecord.created_at.asc())  # type: ignore[attr-defined]
        )
        return [self._to_message_schema(m) for m in self._session.exec(stmt).all()]

    @staticmethod
    def _to_message_schema(msg: SessionMessageRecord) -> SessionMessageSchema:
        role_val: Literal["user", "assistant"] = "user" if msg.role == "user" else "assistant"
        return SessionMessageSchema(
            id=msg.id,
            role=role_val,
            content=msg.content,
            mascot_state=MascotState(msg.mascot_state) if msg.mascot_state else None,
            created_at=msg.created_at,
        )

    @staticmethod
    def _to_history(record: SessionRecord, messages: list[SessionMessageSchema]) -> SessionHistory:
        intake = (
            BuildIntake.model_validate(json.loads(record.intake_json))
            if record.intake_json
            else None
        )
        return SessionHistory(
            id=record.id,
            created_at=record.created_at,
            intake=intake,
            messages=messages,
        )
