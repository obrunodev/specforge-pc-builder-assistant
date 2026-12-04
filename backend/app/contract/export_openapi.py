"""Export OpenAPI specification from FastAPI app to contract/openapi.json."""

import json
from pathlib import Path

from pydantic.json_schema import models_json_schema

from app.contract.models import (
    CONTRACT_VERSION,
    BuildIntake,
    BuildListResponse,
    BuildRecommendation,
    BuildSummary,
    ErrorResponse,
    IntakeInterpretation,
    IntakeOptions,
    InterpretIntakeRequest,
    LlmUsageStatus,
    SaveBuildRequest,
    SavedBuild,
    SessionHistory,
)
from app.main import app

REPO_ROOT = Path(__file__).resolve().parents[3]
OPENAPI_PATH = REPO_ROOT / "contract" / "openapi.json"

CONTRACT_SCHEMA_MODELS = [
    (BuildIntake, "validation"),
    (BuildRecommendation, "serialization"),
    (IntakeOptions, "serialization"),
    (InterpretIntakeRequest, "validation"),
    (IntakeInterpretation, "serialization"),
    (SaveBuildRequest, "validation"),
    (SavedBuild, "serialization"),
    (BuildSummary, "serialization"),
    (BuildListResponse, "serialization"),
    (SessionHistory, "serialization"),
    (LlmUsageStatus, "serialization"),
    (ErrorResponse, "serialization"),
]


def export_openapi(output_path: Path = OPENAPI_PATH) -> Path:
    """Export FastAPI OpenAPI document augmented with all canonical contract schemas."""
    openapi_doc = app.openapi()
    openapi_doc["info"]["x-contract-version"] = CONTRACT_VERSION

    components = openapi_doc.setdefault("components", {})
    schemas = components.setdefault("schemas", {})

    _, top_level = models_json_schema(
        CONTRACT_SCHEMA_MODELS,  # type: ignore[arg-type]
        ref_template="#/components/schemas/{model}",
    )
    for def_name, def_schema in sorted(top_level.get("$defs", {}).items()):
        schemas.setdefault(def_name, def_schema)

    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(
        json.dumps(openapi_doc, indent=2, ensure_ascii=False, sort_keys=True) + "\n",
        encoding="utf-8",
    )
    return output_path


def main() -> None:
    path = export_openapi()
    print(f"Exported OpenAPI specification to {path}")


if __name__ == "__main__":
    main()
