import { test } from "node:test";
import assert from "node:assert/strict";
import { foodFacets, foodTags, groupRackWines, matchesQuery } from "../src/utils/search.ts";

test("quick filters count bottles once and include matching subcategories", () => {
  const wines = [
    { food_pairings: "Beef, lamb, Meat, cheese" },
    { food_pairings: "Poisson, fruits de mer" },
    { food_pairings: "Kød, Fisk, Ost" },
    { food_pairings: "Kaas, rundvlees, vis" },
    { notes: "Kategorien: Fleisch (Kalb, Rind), Hartkäse. Passt zu: Fisch" },
    { notes: "No fish", food_pairings: "" },
  ];
  const counts = foodFacets(wines);
  assert.equal(counts.get("meat").count, 4);
  assert.equal(counts.get("cheese").count, 4);
  assert.equal(counts.get("fish").count, 3);
  assert.equal(counts.get("beef").count, 3);
  assert.equal(counts.get("seafood").count, 1);
});

test("pairing, search and peak filters retain the matching bottle at depth", () => {
  const wine = { food_pairings: "Fisch", depth: 2, suggested_dishes: ["Gebratene Forelle"],
    optimal_from: "2025-01-01", optimal_until: "2027-12-31" };
  const wines = [{ ...wine, depth: 1, food_pairings: "Wine" }, wine];
  const matched = wines.filter((w) => foodTags(w).has("fish") && matchesQuery(w, "forelle", []));
  for (const year of [2025, 2027]) assert.deepEqual(groupRackWines(matched, year + "-01-01").peak, [wine]);
  assert.deepEqual(groupRackWines(matched, "2028-01-01").peak, []);
  assert.deepEqual(groupRackWines([{ ...wine, type: "spirit" }], "2026-01-01").peak, []);
});
