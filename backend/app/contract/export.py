"""Export JSON Schema files from the Pydantic contract models to contract/schema/."""

import json
from pathlib import Path

from pydantic import BaseModel

from app.contract.models import (
    CONTRACT_VERSION,
    BuildIntake,
    BuildListResponse,
    BuildRecommendation,
    ErrorResponse,
    IntakeInterpretation,
    IntakeOptions,
    LlmUsageStatus,
    SavedBuild,
    SessionHistory,
)

REPO_ROOT = Path(__file__).resolve().parents[3]
SCHEMA_DIR = REPO_ROOT / "contract" / "schema"

EXPORTED_MODELS: dict[str, type[BaseModel]] = {
    "build_intake": BuildIntake,
    "build_recommendation": BuildRecommendation,
    "intake_options": IntakeOptions,
    "intake_interpretation": IntakeInterpretation,
    "saved_build": SavedBuild,
    "build_list_response": BuildListResponse,
    "session_history": SessionHistory,
    "llm_usage_status": LlmUsageStatus,
    "error_response": ErrorResponse,
}


def export_schemas(output_dir: Path = SCHEMA_DIR) -> list[Path]:
    """Generate deterministic JSON Schema files for all top-level contract models."""
    output_dir.mkdir(parents=True, exist_ok=True)
    written: list[Path] = []
    for name, model in EXPORTED_MODELS.items():
        schema = model.model_json_schema()
        schema["$comment"] = (
            f"AUTO-GENERATED FROM backend/app/contract/ — DO NOT EDIT MANUALLY. "
            f"contract_version={CONTRACT_VERSION}"
        )
        out_path = output_dir / f"{name}.schema.json"
        out_path.write_text(
            json.dumps(schema, indent=2, ensure_ascii=False, sort_keys=True) + "\n",
            encoding="utf-8",
        )
        written.append(out_path)
    return written


def main() -> None:
    files = export_schemas()
    print(f"Exported {len(files)} JSON Schema files to {SCHEMA_DIR}")


if __name__ == "__main__":
    main()
