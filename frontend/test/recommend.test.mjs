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
    hadir: true, tanggal_hadir: "2026-12-31",
    aktif: id !== 4,
    nama: "Test",
    hadir: true, tanggal_hadir: "2026-12-31",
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
    { id: 1, aktif: true, tanggal_hadir: "2026-12-31", hadir: false, keahlian: "Elektronik" },
    { id: 2, aktif: true, tanggal_hadir: "2026-12-31", hadir: true, keahlian: "Furnitur" },
    { id: 3, aktif: true, tanggal_hadir: null, hadir: null, keahlian: "Elektronik" },
  ];
  assert.deepEqual(staffOptions(staff, "Elektronik"), {
    options: [staff[1]],
    recommended: [],
  });
  assert.deepEqual(staffOptions(staff, "Furnitur").options, [staff[1]]);
  staff[0].hadir = true;
  assert.equal(staffOptions(staff, "Elektronik").recommended[0].id, 1);
});

test("Teknisi CCTV didahulukan, lalu kategori dan beban kerja dalam tiap kelompok", () => {
  const staff = ["Elektronik", "Lainnya: Teknisi CCTV", "Furnitur",
    "Sanitasi, Lainnya: Wi-Fi, instalasi CCTV", "Elektronik dan AC",
    "Lainnya: CCTV"].map((keahlian, id) => ({
      id, keahlian, tugas_aktif: [1, 5, 0, 3, 0, 0][id],
      aktif: true, hadir: id !== 5, tanggal_hadir: "2026-12-31",
    }));
  for (const report of [{ judul: "CCTV rusak" }, { deskripsi: "cctvnya mati" },
    { lokasi: "CCTV RPL 2" }, { kode_objek: "CCTV_RPL_2" }]) {
    const { recommended, options } = staffOptions(staff, "Elektronik", report);
    assert.deepEqual(recommended.map(p => p.id), [3, 1, 4, 0]);
    assert.deepEqual(options.map(p => p.id), [3, 1, 4, 0, 2]);
  }
  assert.deepEqual(staffOptions(staff, "Lainnya", { judul: "Teknisi diperlukan" }).recommended, []);
});

test("AC tidak cocok dengan kaca dan frasa manual perlu semua kata inti", () => {
  const staff = [{ aktif: true, hadir: true, tanggal_hadir: "2026-12-31",
    keahlian: "Lainnya: Servis AC, pintu geser" }];
  const match = judul => staffOptions(staff, "Bangunan", { judul }).recommended.length;
  assert.equal(match("Pintu kaca pecah"), 0);
  assert.equal(match("AC mati"), 1);
  assert.equal(match("Pintu geser macet"), 1);
});
