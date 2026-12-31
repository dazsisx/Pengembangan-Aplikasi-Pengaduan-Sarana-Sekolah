import test from "node:test";
import assert from "node:assert/strict";
import { categoryFor } from "../src/components/student/category.mjs";
const categories = [
  "Lainnya",
  "Bangunan",
  "Elektronik",
  "Furnitur",
  "Sanitasi",
].map((nama, i) => ({ id: i + 7, nama }));
test("Kategori mengikuti objek dalam deskripsi", () => {
  for (const [text, name] of [
    ["kursi patah", "Furnitur"],
    ["di lantai 2 ada bangku rusak", "Furnitur"],
    ["AC ga mau nyala", "Elektronik"],
    ["AC-nya bocor air", "Elektronik"],
    ["keran toilet bocor", "Sanitasi"],
    ["pintu toilet macet", "Bangunan"],
    ["lampunya mati", "Elektronik"],
    ["mohon diperiksa", "Lainnya"],
  ])
    assert.equal(categoryFor(text, categories).nama, name);
  assert.equal(
    categoryFor(
      "AC mati",
      categories.filter((c) => c.nama !== "Elektronik"),
    ).id,
    7,
  );
});
