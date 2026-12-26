import { test } from "node:test";
import assert from "node:assert/strict";
import { groupRackWines, localDay, peakPeriod, untilTomorrow, validPeak } from "../src/utils/search.ts";

const wine = { optimal_from: "2026-05-04", optimal_until: "2026-09-12", depth: 3 };

test("peak status follows exact dates and matches a bottle behind the front row", () => {
  for (const day of ["2026-05-04", "2026-06-15", "2026-09-12"]) {
    assert.deepEqual(groupRackWines([{ depth: 0 }, wine], day).peak, [wine]);
  }
  for (const day of ["2026-05-03", "2026-09-13"]) {
    assert.equal(peakPeriod(wine, day).active, false);
    assert.deepEqual(groupRackWines([wine], day).peak, []);
  }
  assert.equal(peakPeriod({ ...wine, type: "spirit" }, wine.optimal_from), null);
});

test("allow a single leap day or removal, reject missing, reversed and impossible dates", () => {
  assert(validPeak({ optimal_from: "2028-02-29", optimal_until: "2028-02-29" }));
  assert(validPeak({ optimal_from: null, optimal_until: null }));
  for (const end of [null, "2026-05-03", "2026-09-31", "2027-02-29", "invalid"]) {
    assert.equal(validPeak({ ...wine, optimal_until: end }), false);
  }
});

test("wake at the next local midnight across year and daylight saving changes", () => {
  for (const now of [new Date(2026, 11, 31, 23, 59, 59), new Date(2026, 2, 29), new Date(2026, 9, 25)]) {
    const next = new Date(now.getTime() + untilTomorrow(now));
    assert.equal(next.getHours(), 0);
    assert.notEqual(localDay(next), localDay(now));
    assert.equal(localDay(new Date(next.getTime() - 1)), localDay(now));
  }
});
