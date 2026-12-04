"""Deterministic store search URL generator (zero network requests, zero scraping)."""

import re
from datetime import date
from functools import lru_cache
from pathlib import Path
from typing import Literal
from urllib.parse import quote, quote_plus

import yaml

from app.catalog import DEFAULT_DATA_DIR, CatalogPart
from app.contract import RiskTier, SearchLink, Store, StrictModel
from app.engine.risk_profiles import allowed_stores_for_tier


class StoreTemplate(StrictModel):
    """Configuration for a retailer search URL template."""

    id: Store
    label: str
    priority: int
    url_template: str
    encoding: Literal["path", "query"]
    affiliate_enabled: bool = False
    affiliate_param: str = ""
    last_verified: date


class StoresConfig(StrictModel):
    """Root schema for backend/data/stores.yaml."""

    last_verified: date
    notes: str = ""
    stores: list[StoreTemplate]


@lru_cache(maxsize=1)
def get_stores_config(data_dir: Path = DEFAULT_DATA_DIR) -> StoresConfig:
    """Load and cache retailer search templates."""
    raw = yaml.safe_load((data_dir / "stores.yaml").read_text(encoding="utf-8"))
    return StoresConfig.model_validate(raw)


def normalize_search_query(query: str) -> str:
    """Clean redundant punctuation/spaces while preserving model tokens and '+' signs."""
    collapsed = re.sub(r"\s+", " ", query).strip()
    return collapsed


def format_store_url(template: StoreTemplate, query: str) -> str:
    """Deterministically build an encoded search URL from a store template."""
    cleaned = normalize_search_query(query)
    query_plus = quote_plus(cleaned)
    query_path = quote(cleaned.replace(" ", "-"), safe="-")
    url = template.url_template.format(query_plus=query_plus, query_path=query_path)
    if template.affiliate_enabled and template.affiliate_param:
        sep = "&" if "?" in url else "?"
        url = f"{url}{sep}{template.affiliate_param}"
    return url


def build_search_links(part: CatalogPart, risk_tier: RiskTier) -> list[SearchLink]:
    """Generate ordered search links filtered by both risk_tier and part.sold_at."""
    allowed = set(allowed_stores_for_tier(risk_tier))
    part_stores = set(part.sold_at)
    eligible = allowed & part_stores

    templates = sorted(get_stores_config().stores, key=lambda s: s.priority)
    links: list[SearchLink] = []
    for tmpl in templates:
        if tmpl.id not in eligible:
            continue
        links.append(
            SearchLink(
                store=tmpl.id,
                url=format_store_url(tmpl, part.search_query),
                label=tmpl.label,
            )
        )
    return links
