import test from "node:test";
import assert from "node:assert/strict";
import catalog from "../src/components/denah/catalog.json" with { type: "json" };
import { routeTo } from "../src/components/denah/route.mjs";

test("every mapped facility has a finite path from the FaciLink door", () => {
  for (const [code, item] of Object.entries(catalog.items)) {
    const route = routeTo(item.room || code);
    assert.ok(route && Number.isFinite(route.distance), code);
    assert.deepEqual(route.points[0], [-12.05, 0.3, -10]);
    if (item.room) {
      assert.equal(route.points.at(-1)[1], (item.floor - 1) * 4 + 0.3, code);
    }
  }
});

test("choose stairs near the west end and lift for central rooms", () => {
  const ac = routeTo(catalog.items.RPL_1_AC_1.room);
  assert.equal(ac.via, "Tangga kiri");
  assert.equal(Math.round(ac.distance), 42);
  assert.equal(routeTo("PSPT_1").via, "Lift");
  assert.equal(routeTo("PERPUSTAKAAN").distance, 10.5);
});

test("same room and unmapped locations never invent a destination", () => {
  assert.equal(routeTo("FACILINK").distance, 0);
  assert.equal(routeTo("UNMAPPED"), null);
});
