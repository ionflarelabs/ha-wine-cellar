import { test } from "node:test";
import assert from "node:assert/strict";
import { groupByDrinkYear, matchesQuery } from "../src/utils/search.ts";

test("drink-by year takes precedence over the window and rolls over in January", () => {
  const wine = { drink_by: "2026-12-31", drink_window: "2025–2030" };
  assert.deepEqual(groupByDrinkYear([wine], 2025), { current: [], overdue: [] });
  assert.deepEqual(groupByDrinkYear([wine], 2026), { current: [wine], overdue: [] });
  assert.deepEqual(groupByDrinkYear([wine], 2027), { current: [], overdue: [wine] });
});

test("use the last window year and skip bottles without a usable year", () => {
  const current = { drink_by: "unknown", drink_window: "2020–2026" };
  const past = { drink_window: "2019 - 2024" };
  const future = { drink_window: "2020 - 2032" };
  const wines = [current, past, future, {}, { drink_window: "unknown", vintage: 2001 }];
  assert.deepEqual(groupByDrinkYear(wines, 2026), { current: [current], overdue: [past] });
});

test("search and date filters preserve the original bottles and depths", () => {
  const slot = { cabinet_id: "rack", row: 0, col: 0, drink_by: "2026" };
  const wines = ["Other", "Rosé A", "Rosé B"].map((name, depth) =>
    Object.freeze({ ...slot, name, depth })
  );
  const results = groupByDrinkYear(wines.filter((w) => matchesQuery(w, "rose", [])), 2026);
  assert.equal(results.current.length, 2);
  assert.equal(results.current[0], wines[1]);
  assert.equal(results.current[1], wines[2]);
});
