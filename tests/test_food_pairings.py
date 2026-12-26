"""Optional pairing metadata on label scans and AI refresh."""
from unittest.mock import AsyncMock

from custom_components.wine_cellar.gemini import BaseAIClient, _pairing_fields
from custom_components.wine_cellar.websocket import _build_ai_updates
from custom_components.wine_cellar.wine_storage import WineCellarStorage


async def test_label_and_refresh_use_one_request_each(hass):
    ai = BaseAIClient(hass)
    result = {
        "name": "Test",
        "food_pairings": ["Fish", "fish", "Seafood"],
        "suggested_dishes": ["Baked trout", "Grilled salmon", "Crab cakes", "Prawn risotto"],
        "drink_window": "2024–2030",
        "peak_years": [2026, 2027],
    }
    ai._call_ai = AsyncMock(return_value=result)
    scan = await ai.recognize_label("image")
    ai._call_ai.assert_awaited_once()
    assert "suggested_dishes" in ai._call_ai.call_args.args[0]
    storage = WineCellarStorage(hass)
    await storage.async_load()
    wine = storage.add_wine(scan)
    assert wine["food_pairings"] == "fish, Seafood"
    assert wine["suggested_dishes"] == result["suggested_dishes"]
    assert wine["optimal_from"] == "2026-01-01"
    assert wine["optimal_until"] == "2027-12-31"

    analysis = await ai.analyze_single_wine({"name": "Test"})
    assert ai._call_ai.await_count == 2
    assert "peak_years" in ai._call_ai.call_args.args[0]
    fresh = _build_ai_updates({}, analysis)
    saved = _build_ai_updates(wine, analysis)
    for key in ("food_pairings", "suggested_dishes", "optimal_from", "optimal_until"):
        assert fresh[key] == wine[key]
        assert key not in saved
    cleared = _build_ai_updates({"optimal_from": None, "optimal_until": None}, analysis)
    assert "optimal_from" not in cleared


def test_ignore_malformed_or_unusable_extras():
    assert not _pairing_fields({}, "red")
    assert not _pairing_fields({
        "food_pairings": [None, " "],
        "suggested_dishes": ["A", "a", "B", "C"],
    }, "white")
    for peak in ([2028, 2025], [2025, 2040], ["2025", None], "2026"):
        assert not _pairing_fields({"peak_years": peak, "drink_window": "2024-2030"}, "red")
    assert not _pairing_fields({"peak_years": [2026, 2027], "drink_window": "2024-2030"}, "spirit")
