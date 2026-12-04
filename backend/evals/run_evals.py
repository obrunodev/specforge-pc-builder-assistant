"""Manual evaluation script for LLM intake interpretation (`make eval-llm`)."""

from pathlib import Path

import yaml

from app.ai import get_llm_provider
from app.catalog import get_catalog, get_requirements_catalog
from app.contract import (
    IntakeOptions,
    PriceBandRange,
    Resolution,
    TargetOption,
    UseCase,
    UseCaseOption,
)
from app.engine import get_risk_tier_options


def _build_options() -> IntakeOptions:
    cat = get_catalog()
    req = get_requirements_catalog()
    return IntakeOptions(
        risk_tiers=get_risk_tier_options(),
        price_bands=[
            PriceBandRange(
                id=b.id,
                label=b.label,
                min_brl=b.min_brl,
                max_brl=b.max_brl,
                description=b.description,
            )
            for b in cat.price_bands.bands
        ],
        use_cases=[UseCaseOption(id=u, label=u.value, description=u.value) for u in UseCase],
        resolutions=list(Resolution),
        targets=[TargetOption(id=i.id, name=i.name, category=i.category) for i in req.all_items()],
    )


def main() -> None:
    eval_file = Path(__file__).resolve().parent / "intake_evals.yaml"
    cases = yaml.safe_load(eval_file.read_text(encoding="utf-8"))["cases"]
    provider = get_llm_provider()
    options = _build_options()

    passed = 0
    for idx, case in enumerate(cases, start=1):
        res = provider.interpret_intake(case["text"], options)
        ok_targets = set(case["expected_targets"]).issubset(set(res.matched_targets))
        ok_tier = res.suggested_intake.risk_tier.value == case["expected_risk_tier"]
        ok_budget = (
            case["expected_budget"] is None
            or res.suggested_intake.budget_brl == case["expected_budget"]
        )
        ok = ok_targets and ok_tier and ok_budget
        passed += int(ok)
        status = "PASS" if ok else "FAIL"
        tier_val = res.suggested_intake.risk_tier.value
        budget_val = res.suggested_intake.budget_brl
        print(
            f"[{status}] #{idx}: targets={res.matched_targets} tier={tier_val} budget={budget_val}"
        )

    print(f"\nEval score: {passed}/{len(cases)}")


if __name__ == "__main__":
    main()
