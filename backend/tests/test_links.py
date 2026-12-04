from app.catalog import get_catalog
from app.contract import RiskTier, Store
from app.engine import build_search_links, format_store_url, get_stores_config


def test_build_search_links_is_deterministic_and_respects_risk_tier() -> None:
    cat = get_catalog()
    ryzen = cat.get("cpu-ryzen-5-5600")
    assert ryzen is not None

    links_safe = build_search_links(ryzen, RiskTier.ZERO_HEADACHE)
    links_max = build_search_links(ryzen, RiskTier.MAX_PERFORMANCE)

    assert [link.store for link in links_safe] == [
        Store.KABUM,
        Store.PICHAU,
        Store.TERABYTE,
        Store.AMAZON,
    ]
    assert Store.ALIEXPRESS not in [link.store for link in links_safe]
    assert Store.ALIEXPRESS in [link.store for link in links_max]

    # Exact URL snapshot verification
    by_store = {link.store: link.url for link in links_safe}
    assert by_store[Store.KABUM] == "https://www.kabum.com.br/busca/AMD-Ryzen-5-5600"
    assert by_store[Store.PICHAU] == "https://www.pichau.com.br/search?q=AMD+Ryzen+5+5600"
    assert by_store[Store.TERABYTE] == "https://www.terabyteshop.com.br/busca?str=AMD+Ryzen+5+5600"
    assert by_store[Store.AMAZON] == "https://www.amazon.com.br/s?k=AMD+Ryzen+5+5600"


def test_url_encoding_handles_accents_spaces_and_plus() -> None:
    cfg = get_stores_config()
    pichau = next(s for s in cfg.stores if s.id == Store.PICHAU)
    kabum = next(s for s in cfg.stores if s.id == Store.KABUM)

    q = "  Fonte 650W 80+   Edição Especial  "
    assert format_store_url(pichau, q) == (
        "https://www.pichau.com.br/search?q=Fonte+650W+80%2B+Edi%C3%A7%C3%A3o+Especial"
    )
    assert format_store_url(kabum, q) == (
        "https://www.kabum.com.br/busca/Fonte-650W-80%2B-Edi%C3%A7%C3%A3o-Especial"
    )
