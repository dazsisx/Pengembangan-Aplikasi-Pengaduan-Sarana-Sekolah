import test from "node:test";
import assert from "node:assert/strict";
import { suggestTitle } from "../src/components/student/title.mjs";

test("Ringkas keluhan siswa menjadi objek dan kerusakan", () => {
  for (const [description, expected] of [
    ["Pak di ruang RPL 2 ada bangku rusak patah", "Bangku Rusak"],
    ["Bu AC kelas saya tidak dingin sejak kemarin", "AC Tidak Dingin"],
    ["AC ga mau nyala", "AC Tidak Menyala"],
    ["Pak proyektornya gabisa nyala", "Proyektor Tidak Menyala"],
    ["Ada kaca jendela pecah di belakang kelas", "Kaca Jendela Pecah"],
    ["Pak keran toilet bocor terus", "Keran Toilet Bocor"],
    ["Lampu kelas kedap kedip terus pak", "Lampu Berkedip"],
    ["", ""],
    ["Permisi, tirai sobek", "Tirai Sobek"],
  ]) assert.equal(suggestTitle(description), expected);
  assert.equal(suggestTitle("x".repeat(3000)).length, 120);
});
