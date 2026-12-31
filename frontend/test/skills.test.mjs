import { test } from "node:test";
import assert from "node:assert/strict";
import { readSkills, writeSkills } from "../src/components/admin/skills.mjs";

const categories = ["Elektronik", "Lainnya"].map((nama) => ({ nama }));
test("Keahlian manual bisa diedit sendiri atau bersama kategori", () => {
  for (const chosen of [[], ["Elektronik"]]) {
    const custom = "CCTV, jaringan dan AC";
    assert.deepEqual(readSkills(writeSkills(chosen, custom), categories), { chosen, custom });
  }
});
test("Keahlian lama tetap terbaca", () => {
  assert.deepEqual(readSkills("Elektronik dan AC", categories), {
    chosen: ["Elektronik"], custom: "AC",
  });
  assert.equal(writeSkills(["Elektronik"], ""), "Elektronik");
});
