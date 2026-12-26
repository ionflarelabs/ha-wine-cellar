"""Exact peak dates survive storage, including explicit removal."""
import pytest

from custom_components.wine_cellar.wine_storage import WineCellarStorage


async def test_legacy_estimates_and_clearing(hass):
    storage = WineCellarStorage(hass)
    await storage.async_load()
    notes = "Personal note\n★ Beste Trinkzeit: 2026–2028 (estimated)."
    wine = storage.add_wine({"name": "Test", "notes": notes, "drink_by": "2032"})
    assert wine["optimal_from"] == "2026-01-01"
    assert wine["optimal_until"] == "2028-12-31"
    storage.update_wine(wine["id"], {"optimal_from": "2026-05-16", "optimal_until": "2027-02-10"})
    storage._migrate()
    assert wine["optimal_from"] == "2026-05-16"
    assert wine["optimal_until"] == "2027-02-10"
    storage.update_wine(wine["id"], {"optimal_from": None, "optimal_until": None})
    storage._migrate()
    assert wine["optimal_from"] is None and wine["optimal_until"] is None
    assert wine["notes"] == notes and wine["drink_by"] == "2032"
    copied = storage.add_wine(wine)
    assert copied["optimal_from"] is None


async def test_migrate_existing_bottles(hass):
    storage = WineCellarStorage(hass)
    await storage.async_load()
    wine = storage.add_wine({"name": "Test"})
    wine["notes"] = "★ Best drinking period: 2024-2024"
    storage._migrate()
    assert wine["optimal_until"] == "2024-12-31"
    for note in ("★ Beste Trinkzeit: 2030–2020", "Drink 2020-2025", "★ Beste Trinkzeit: 2022–20234"):
        assert "optimal_from" not in storage.add_wine({"notes": note})
    spirit = storage.add_wine({"type": "spirit", "notes": wine["notes"]})
    assert "optimal_from" not in spirit


async def test_validate_before_applying_any_changes(hass):
    storage = WineCellarStorage(hass)
    await storage.async_load()
    wine = storage.add_wine({"name": "Original"})
    for start, end in [("2025-02-29", "2025-03-01"), ("2026-02-01", "2026-01-31"),
                       ("2026-02-01", None), ("20260101", "2026-01-02")]:
        patch = {"name": "Changed", "optimal_from": start, "optimal_until": end}
        with pytest.raises(ValueError):
            storage.add_wine(patch)
        with pytest.raises(ValueError):
            storage.update_wine(wine["id"], patch)
    assert wine["name"] == "Original"
    assert len(storage.wines) == 1
    storage.update_wine(wine["id"], {"optimal_from": "2028-02-29", "optimal_until": "2028-02-29"})
    storage.update_wine(wine["id"], {"type": "spirit"})
    assert wine["optimal_from"] is None and wine["optimal_until"] is None
