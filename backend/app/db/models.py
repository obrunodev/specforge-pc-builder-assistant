from datetime import UTC, datetime
from uuid import uuid4

from sqlalchemy import Column, ForeignKey, Text
from sqlmodel import Field, SQLModel


def utc_now() -> datetime:
    """Return timezone-aware current UTC datetime."""
    return datetime.now(UTC)


def new_uuid() -> str:
    """Generate a string UUID4 identifier."""
    return str(uuid4())


class BuildRecord(SQLModel, table=True):
    """Persisted build snapshot table."""

    __tablename__ = "build"

    id: str = Field(default_factory=new_uuid, primary_key=True)
    title: str = Field(index=True, max_length=120)
    created_at: datetime = Field(default_factory=utc_now, index=True)
    updated_at: datetime = Field(default_factory=utc_now)
    risk_tier: str = Field(index=True, max_length=32)
    price_band: str = Field(index=True, max_length=32)
    intake_json: str = Field(sa_column=Column(Text, nullable=False))
    recommendation_json: str = Field(sa_column=Column(Text, nullable=False))
    contract_version: str = Field(max_length=32)


class BuildPartRecord(SQLModel, table=True):
    """Denormalized build parts table for fast listing and search."""

    __tablename__ = "build_part"

    id: int | None = Field(default=None, primary_key=True)
    build_id: str = Field(
        sa_column=Column(ForeignKey("build.id", ondelete="CASCADE"), nullable=False, index=True)
    )
    slot: str = Field(index=True, max_length=32)
    part_id: str = Field(index=True, max_length=120)
    name: str = Field(max_length=200)
    brand: str = Field(max_length=80)


class SessionRecord(SQLModel, table=True):
    """Assistant wizard session state."""

    __tablename__ = "session"

    id: str = Field(default_factory=new_uuid, primary_key=True)
    created_at: datetime = Field(default_factory=utc_now, index=True)
    intake_json: str | None = Field(default=None, sa_column=Column(Text, nullable=True))


class SessionMessageRecord(SQLModel, table=True):
    """Individual message within an assistant session."""

    __tablename__ = "session_message"

    id: str = Field(default_factory=new_uuid, primary_key=True)
    session_id: str = Field(
        sa_column=Column(ForeignKey("session.id", ondelete="CASCADE"), nullable=False, index=True)
    )
    role: str = Field(max_length=16)
    content: str = Field(sa_column=Column(Text, nullable=False))
    mascot_state: str | None = Field(default=None, max_length=32)
    created_at: datetime = Field(default_factory=utc_now, index=True)


class LlmUsageRecord(SQLModel, table=True):
    """Recorded token usage and estimated USD cost per real LLM call."""

    __tablename__ = "llm_usage"

    id: str = Field(default_factory=new_uuid, primary_key=True)
    created_at: datetime = Field(default_factory=utc_now, index=True)
    year_month: str = Field(index=True, max_length=7)
    operation: str = Field(max_length=64)
    model: str = Field(max_length=80)
    input_tokens: int = Field(default=0)
    output_tokens: int = Field(default=0)
    cache_write_tokens: int = Field(default=0)
    cache_read_tokens: int = Field(default=0)
    estimated_cost_usd: float = Field(default=0.0)
    latency_ms: int = Field(default=0)
