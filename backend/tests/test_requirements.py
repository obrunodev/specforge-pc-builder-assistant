from app.catalog import get_requirements_catalog, normalize_query


def test_requirements_catalog_coverage_and_metadata() -> None:
    req = get_requirements_catalog()
    games = req.games()
    software = req.software()

    assert len(games) >= 30
    assert len(software) >= 15

    for item in req.all_items():
        assert item.source.strip()
        assert item.notes.strip()
        assert item.minimum.cpu_single <= item.recommended.cpu_single
        assert item.minimum.gpu <= item.recommended.gpu
        assert item.minimum.ram_gb <= item.recommended.ram_gb


def test_alias_matching_handles_accents_casing_and_abbreviations() -> None:
    req = get_requirements_catalog()

    assert req.match_target("cs 2") is not None
    assert req.match_target("cs 2").id == "cs2"  # type: ignore[union-attr]
    assert req.match_target("Counter Strike") is not None
    assert req.match_target("Counter Strike").id == "cs2"  # type: ignore[union-attr]
    assert req.match_target("GTA 5") is not None
    assert req.match_target("GTA 5").id == "gta_v"  # type: ignore[union-attr]
    assert req.match_target("DaVinci") is not None
    assert req.match_target("DaVinci").id == "davinci_resolve"  # type: ignore[union-attr]
    assert req.match_target("Edição Premiere") is not None
    assert req.match_target("Edição Premiere").id == "premiere_pro"  # type: ignore[union-attr]
    assert normalize_query("Edição 4K — Vídeo!") == "edicao 4k video"


def test_extract_targets_from_free_text() -> None:
    req = get_requirements_catalog()
    matches = req.extract_targets_from_text(
        "Quero rodar CS2, Cyberpunk 2077 e editar vídeo no DaVinci Resolve"
    )
    ids = {m.id for m in matches}
    assert {"cs2", "cyberpunk_2077", "davinci_resolve"} <= ids
