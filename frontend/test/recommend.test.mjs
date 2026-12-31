import { test } from "node:test";
import assert from "node:assert/strict";
import { staffOptions } from "../src/components/admin/recommend.mjs";
import { categoryFor } from "../src/components/student/category.mjs";

test("Staff recommendations respect activity, specialities and workload", () => {
  const people = [
    "Umum",
    "Furnitur dan bangunan",
    "Elektronik dan AC",
    "Elektronik",
    "Elektronik",
  ].map((keahlian, id) => ({
    id,
    keahlian,
    aktif: id !== 4,
    nama: "Test",
    tugas_aktif: id === 2 ? 3 : 0,
  }));
  const { recommended, options } = staffOptions(people, "Elektronik");
  assert.deepEqual(
    recommended.map((p) => p.id),
    [3, 2],
  );
  assert.deepEqual(
    options.map((p) => p.id),
    [3, 2, 0, 1],
  );
  assert.equal(staffOptions(people, "Bangunan").recommended[0].id, 1);
  assert.equal(staffOptions(people, "Lainnya").recommended.length, 0);
});
test("Use equipment when description doesn't identify the object", () => {
  const categories = [{ nama: "Elektronik" }, { nama: "Lainnya" }];
  assert.equal(
    categoryFor("ga mau nyala", categories, "TE 1 Lampu Dinding").nama,
    "Elektronik",
  );
});

test("Absent staff are hidden from recommendations and alternatives until present again", () => {
  const staff = [
    { id: 1, aktif: true, hadir: false, keahlian: "Elektronik" },
    { id: 2, aktif: true, hadir: true, keahlian: "Furnitur" },
  ];
  assert.deepEqual(staffOptions(staff, "Elektronik"), {
    options: [staff[1]],
    recommended: [],
  });
  assert.deepEqual(staffOptions(staff, "Furnitur").options, [staff[1]]);
  staff[0].hadir = true;
  assert.equal(staffOptions(staff, "Elektronik").recommended[0].id, 1);
});
