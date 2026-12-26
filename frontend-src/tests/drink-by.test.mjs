import { test } from "node:test";
import assert from "node:assert/strict";
import { rackDisposition, groupRackWines, matchesQuery } from "../src/utils/search.ts";

test("drink-by year takes precedence over the window and rolls over in January", () => {
  const wine = { drink_by: "2026-12-31", drink_window: "2025–2030" };
  assert.deepEqual(groupRackWines([wine], "2025-01-01").current, []);
  assert.deepEqual(groupRackWines([wine], "2026-01-01").current, [wine]);
  assert.deepEqual(groupRackWines([wine], "2027-01-01").current, []);
});

test("use the last window year and skip bottles without a usable year", () => {
  const current = { drink_by: "unknown", drink_window: "2020–2026" };
  const past = { drink_window: "2019 - 2024" };
  const future = { drink_window: "2020 - 2032" };
  const wines = [current, past, future, {}, { drink_window: "unknown", vintage: 2001 }];
  assert.deepEqual(groupRackWines(wines, "2026-01-01").current, [current]);
});

test("search and date filters preserve the original bottles and depths", () => {
  const slot = { cabinet_id: "rack", row: 0, col: 0, drink_by: "2026" };
  const wines = ["Other", "Rosé A", "Rosé B"].map((name, depth) =>
    Object.freeze({ ...slot, name, depth })
  );
  const results = groupRackWines(wines.filter((w) => matchesQuery(w, "rose", [])), "2026-01-01");
  assert.equal(results.current.length, 2);
  assert.equal(results.current[0], wines[1]);
  assert.equal(results.current[1], wines[2]);
});

test("status and year filters are independent, even without a drink-by year", () => {
  const drink = { disposition: "D", drink_by: "2029" };
  const hold = { disposition: "H", drink_by: "2026" };
  const past = { disposition: "P" };
  const unknown = { drink_by: "2024" };
  assert.deepEqual(groupRackWines([drink, hold, past, unknown], "2026-01-01"), {
    drink: [drink], hold: [hold], overdue: [past], current: [hold], peak: [],
  });
});

test("slot priority is P, D, H regardless of depth, limited to visible bottles", () => {
  const wines = Object.freeze(["H", "D", "P"].map((disposition) => ({ disposition })));
  assert.equal(rackDisposition(wines), "P");
  assert.equal(rackDisposition([...wines].reverse()), "P");
  assert.equal(rackDisposition(wines.slice(0, 2)), "D");
  assert.equal(rackDisposition(groupRackWines(wines, "2026-01-01").hold), "H");
  assert.equal(rackDisposition([{}, { disposition: "?" }]), "");
  assert.equal(rackDisposition([]), "");
});
