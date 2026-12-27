import { fail, id, text } from '../middleware/checks.js';

export function page(q) {
  const n = id(q.page ?? 1);
  if (n > 1000000) fail(400, 'Halaman tidak valid');
  return { offset: (n - 1) * 30 };
}

function date(value) {
  if (
    typeof value !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    value < '1000-01-01' ||
    !Number.isFinite(Date.parse(value)) ||
    new Date(value).toISOString().slice(0, 10) !== value
  )
    fail(400, 'Tanggal tidak valid');
  return value;
}

export function priority(value) {
  if (!['rendah', 'sedang', 'tinggi', 'darurat'].includes(value))
    fail(400, 'Prioritas tidak valid');
  return value;
}

export function filters(q) {
  const f = {};
  for (const key of [
    'gedung_id',
    'lantai_id',
    'lokasi_id',
    'kategori_id',
    'petugas_id',
  ])
    if (q[key] !== undefined) f[key] = id(q[key]);
  for (const key of ['siswa', 'nis', 'status'])
    if (q[key] !== undefined) f[key] = text(q[key]).toLowerCase();
  if (q.prioritas !== undefined) f.prioritas = priority(q.prioritas);
  if (
    [q.tanggal, q.bulan, q.tahun, q.dari ?? q.sampai].filter(
      (x) => x !== undefined,
    ).length > 1
  )
    fail(400, 'Pilih satu periode');
  if (q.tanggal !== undefined) f.dari = f.sampai = date(q.tanggal);
  if (q.bulan !== undefined) {
    const m = text(q.bulan);
    f.dari = date(m + '-01');
    const d = new Date(f.dari);
    d.setUTCMonth(d.getUTCMonth() + 1, 0);
    f.sampai = d.toISOString().slice(0, 10);
  }
  if (q.tahun !== undefined) {
    const y = text(q.tahun);
    f.dari = date(y + '-01-01');
    f.sampai = date(y + '-12-31');
  }
  if (q.dari !== undefined || q.sampai !== undefined) {
    f.dari = date(q.dari);
    f.sampai = date(q.sampai);
    if (f.dari > f.sampai) fail(400, 'Rentang tanggal terbalik');
  }
  return f;
}
