import { Router } from 'express';
import multer from 'multer';
import bcrypt from 'bcryptjs';
import { checkPassword } from '../db.js';
import { admin, id, found, text, fail } from '../middleware/checks.js';
import { filters, page, priority } from './filters.js';
import { importStudents, sendReport } from './files.js';

function bool(v) {
  if (typeof v !== 'boolean') fail(400, 'Gunakan true atau false');
  return v;
}
function plan(v) {
  if (!['tunda', 'eksternal'].includes(v?.jenis)) fail(400, 'Jenis penanganan tidak valid');
  const tanggal = text(v.tanggal, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal) || !Number.isFinite(Date.parse(tanggal)) ||
      new Date(tanggal).toISOString().slice(0, 10) !== tanggal)
    fail(400, 'Periksa estimasi tanggal penanganan');
  const perubahan = v.perubahan == null ? undefined : text(v.perubahan, 500);
  if (v.jenis === 'tunda') {
    const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jakarta' }).format(new Date());
    if (tanggal < today) fail(400, 'Estimasi penanganan tidak boleh sebelum hari ini (WIB)');
    return { jenis: 'tunda', alasan: text(v.alasan, 500), tanggal, perubahan };
  }
  const kontak = text(v.kontak, 32);
  if (!/^\+?[0-9 ()-]+$/.test(kontak) || kontak.replace(/\D/g, '').length < 6)
    fail(400, 'Periksa nomor kontak teknisi');
  const biaya = v.biaya ?? null;
  if (biaya !== null && (!Number.isSafeInteger(biaya) || biaya < 0))
    fail(400, 'Biaya harus berupa rupiah bulat positif atau nol');
  return { jenis: v.jenis, nama: text(v.nama), kontak, tanggal, biaya, perubahan,
    catatan: v.catatan ? text(v.catatan, 1000) : '' };
}
function flag(v) {
  if (!['true', 'false'].includes(v)) fail(400, 'Gunakan true atau false');
  return v === 'true';
}
function url(v) {
  if (v === null) return null;
  const value = text(v, 2048);
  if (!URL.canParse(value)) fail(400, 'URL tidak valid');
  const u = new URL(value);
  if (u.protocol !== 'https:' || u.username || u.password)
    fail(400, 'Gunakan URL HTTPS tanpa kredensial');
  return u.href;
}
const str = (v) => text(v);
const nis = (v) => text(v).toLowerCase();
const optionalId = (v) => (v === null ? null : id(v));
function patch(body, rules) {
  const fields = Object.keys(body);
  if (!fields.length || fields.some((k) => !Object.hasOwn(rules, k)))
    fail(400, 'Kolom tidak sesuai');
  return Object.fromEntries(fields.map((k) => [k, rules[k](body[k])]));
}

export function administration(app, { query, one }) {
  const router = Router();
  app.get('/api/sekolah', async (req, res) => res.json(await one('school')));
  app.get('/api/peta/model', async (req, res) => res.json(await one('model')));
  app.use('/api/admin', admin, router);
  const args = (req, values) => [req.user.id, values];
  const get = (req, op, values = {}) =>
    one('admin.' + op, args(req, values)).then(found);
  const list = (req, op, values = {}) =>
    query('admin.' + op, args(req, { ...page(req.query), ...values }));
  const update = (path, op, rules, key = id) =>
    router.patch(path, async (req, res) => {
      const values = patch(req.body, rules);
      if (req.params.id) values.id = key(req.params.id);
      res.json(await get(req, op, values));
    });

  update('/profil', 'profile', { nama: str });
  router.patch('/password', async (req, res) => {
    const current = req.body.password_lama;
    const account = await one('login', [req.user.login]);
    if (
      typeof current !== 'string' ||
      Buffer.byteLength(current) > 72 ||
      account?.id !== req.user.id ||
      !(await bcrypt.compare(current, account.password_hash))
    )
      fail(403, 'Password lama tidak sesuai');
    checkPassword(req.body.password);
    res.json(
      await get(req, 'password', {
        versi: account.versi,
        password_hash: await bcrypt.hash(req.body.password, 12),
      }),
    );
  });
  router.delete('/sesi', async (req, res) =>
    res.json(await get(req, 'revoke')),
  );
  router.get('/dashboard', async (req, res) => {
    const values = filters(req.query);
    const [stats, activity] = await Promise.all([
      get(req, 'dashboard', values),
      query('admin.logs', args(req, {})),
    ]);
    res.json({ ...stats, aktivitas_terbaru: activity.slice(0, 5) });
  });
  router.get('/rekap', async (req, res) => {
    const format = req.query.format;
    if (!['xlsx', 'pdf'].includes(format))
      fail(400, 'Pilih format xlsx atau pdf');
    const values = { ...filters(req.query), format };
    const [rows, school] = await Promise.all([
      get(req, 'export', values),
      get(req, 'settings'),
    ]);
    await sendReport(res, rows, format, school);
  });
  router.get('/siswa', async (req, res) => {
    const q = req.query;
    const values = {};
    if (q.cari) values.cari = text(q.cari);
    if (q.kelas) values.kelas = text(q.kelas);
    if (q.aktif !== undefined) values.aktif = flag(q.aktif);
    res.json(await list(req, 'students', values));
  });
  router.get('/siswa/:id', async (req, res) =>
    res.json(await get(req, 'students', { id: req.params.id })),
  );
  update(
    '/siswa/:id',
    'student',
    { login: nis, nama: str, kelas: str, aktif: bool },
    str,
  );
  router.patch('/siswa/:id/password', async (req, res) => {
    checkPassword(req.body.password);
    res.json(
      await get(req, 'reset', {
        id: req.params.id,
        password_hash: await bcrypt.hash(req.body.password, 12),
      }),
    );
  });
  const excel = multer({
    limits: { fileSize: 1024 * 1024, files: 1, fields: 0 },
  }).single('file');
  router.post('/siswa/impor', excel, async (req, res) => {
    const input = await importStudents(req.file);
    res.status(201).json(await get(req, 'import', input));
  });
  const base = { nama: str, aktif: bool };
  const master = {
    kategori: base,
    gedung: { ...base, kode_objek: str },
    lantai: { ...base, kode_objek: str, gedung_id: id },
    lokasi: {
      ...base,
      kode_objek: (v) => (v === null ? null : str(v)),
      lantai_id: optionalId,
    },
  };
  for (const [table, rules] of Object.entries(master)) {
    router.get('/' + table, async (req, res) =>
      res.json(await list(req, 'master', { table })),
    );
    update('/' + table + '/:id', table, rules);
  }
  router.get('/ruang-kelas', async (req, res) =>
    res.json(await list(req, 'classes')),
  );
  router.delete('/ruang-kelas/:kelas', async (req, res) =>
    res.json(await get(req, 'unmap', { id: text(req.params.kelas) })),
  );
  router.get('/petugas', async (req, res) =>
    res.json(await list(req, 'staff')),
  );
  router.post('/petugas', async (req, res) => {
    const { nama, keahlian, kontak } = req.body;
    res
      .status(201)
      .json(
        await get(req, 'new_staff', {
          nama: text(nama),
          keahlian: text(keahlian),
          kontak: kontak == null ? null : text(kontak),
        }),
      );
  });
  update('/petugas/:id', 'edit_staff', { ...base, hadir: bool, keahlian: str, kontak: str });
  router.patch('/laporan/:id', async (req, res) => {
    const v = patch(req.body, {
      prioritas: priority,
      petugas_id: optionalId,
      rencana: plan,
      catatan: (v) => text(v, 1000),
    });
    if (v.rencana) {
      if (v.petugas_id != null) fail(400, 'Pilih satu jenis penanganan');
      const report = found(await one('detail', [req.params.id, null]));
      if (!Object.hasOwn(report, 'penanganan'))
        fail(409, 'Jalankan migrasi SQL 011 sebelum mengubah penanganan');
      if (v.rencana.jenis === 'tunda' && !Object.hasOwn(report, 'penundaan'))
        fail(409, 'Jalankan SQL 012 agar siswa bisa melihat detail penundaan');
      if (v.rencana.jenis === 'tunda' && report.status !== 'diverifikasi')
        fail(409, 'Penundaan hanya tersedia setelah verifikasi dan sebelum proses dimulai');
      if (report.penanganan === v.rencana.jenis && report.rencana?.tanggal &&
          report.rencana.tanggal !== v.rencana.tanggal && !v.rencana.perubahan)
        fail(400, 'Isi alasan perubahan tanggal estimasi');
      v.petugas_id = null;
    }
    if (!v.prioritas && !Object.hasOwn(v, 'petugas_id'))
      fail(400, 'Isi prioritas atau petugas_id');
    res.json(await get(req, 'assign', { ...v, id: req.params.id }));
  });
  router.get('/penugasan', async (req, res) => {
    const q = req.query;
    res.json(
      await list(req, 'assignments', {
        id: q.laporan_id ? text(q.laporan_id) : null,
        petugas_id: q.petugas_id ? id(q.petugas_id) : null,
      }),
    );
  });
  router.get('/ulasan', async (req, res) =>
    res.json(await list(req, 'reviews')),
  );
  router.get('/notifikasi', async (req, res) =>
    res.json(
      await list(req, 'notifications', {
        belum: flag(req.query.belum ?? 'false'),
      }),
    ),
  );
  router.patch('/notifikasi/:id', async (req, res) =>
    res.json(await get(req, 'read', { id: id(req.params.id) })),
  );
  router.get('/aktivitas', async (req, res) =>
    res.json(await list(req, 'logs')),
  );
  router.get('/pengaturan', async (req, res) =>
    res.json(await get(req, 'settings')),
  );
  update('/pengaturan', 'configure', {
    nama: str,
    alamat: (v) => text(v, 500),
    telepon: str,
    email: (v) => {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text(v)))
        fail(400, 'Email tidak valid');
      return v.trim();
    },
    logo_url: url,
    mobile_url: url,
    model_versi: str,
    model_url: (v) => {
      const address = url(v);
      if (address && !new URL(address).pathname.toLowerCase().endsWith('.glb'))
        fail(400, 'Model harus GLB');
      return address;
    },
  });
}
