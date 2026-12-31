import ExcelJS from 'exceljs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { createApp } from '../src/app.js';
import { createClient } from '@supabase/supabase-js';
import { rpcQuery, createUser } from '../src/db.js';
import { randomUUID } from 'node:crypto';

test('Alur Facilink', async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec(
    'create role anon; create role authenticated; create role service_role;',
  );
  for (const f of (await readdir('migrations/supabase')).sort())
    if (f.endsWith('.sql'))
      await db.exec(await readFile('migrations/supabase/' + f, 'utf8'));
  await db.exec(await readFile("migrations/supabase/008_completion_photos.sql", "utf8"));
  await db.exec(await readFile('migrations/supabase/010_daily_attendance.sql', 'utf8'));
  await db.exec(await readFile('migrations/supabase/011_assignment.sql', 'utf8'));
  await db.exec(await readFile('migrations/supabase/012_delay.sql', 'utf8'));
  await db.exec(await readFile('migrations/supabase/013_reminders.sql', 'utf8'));
  await db.exec(await readFile('migrations/supabase/014_student_notices.sql', 'utf8'));
  await db.exec(await readFile('migrations/supabase/015_vendor.sql', 'utf8'));
  const delay = { jenis: 'tunda', alasan: 'Menunggu suku cadang', tanggal: '2099-01-02' };
  function photo(fields = {}) {
    const form = new FormData();
    for (const [key, value] of Object.entries(fields)) form.set(key, value);
    form.set('foto', new Blob([Buffer.from('ffd8ff', 'hex')]), 'uji.jpg');
    return form;
  }
  for (const role of ['anon', 'authenticated']) {
    await db.exec('set role ' + role);
    await assert.rejects(
      db.query("select * from public.facilink_api('health','[]')"),
      { code: '42501' },
    );
    await db.exec('reset role');
  }
  await db.exec('set role service_role');
  const client = createClient(
    'https://example.invalid',
    'sb_secret_' + randomUUID(),
    {
      auth: { persistSession: false, autoRefreshToken: false },
      global: {
        fetch: async (url, opts) => {
          assert.equal(new URL(url).pathname, '/rest/v1/rpc/facilink_api');
          const { operation, params } = JSON.parse(opts.body);
          try {
            const { rows } = await db.query(
              'select * from public.facilink_api($1,$2::jsonb)',
              [operation, JSON.stringify(params)],
            );
            return Response.json(rows.map((row) => row.facilink_api));
          } catch (err) {
            return Response.json(
              { code: err.code, message: err.message },
              { status: 400 },
            );
          }
        },
      },
    },
  );
  const query = rpcQuery(client);
  assert.deepEqual(await query('health'), [{ ready: 1 }]);
  const removed = [];
  const images = {
    upload: async () => randomUUID(),
    url: (key) => 'signed/' + key,
    remove: (key) => removed.push(key),
  };
  const server = createApp(query, images, randomUUID()).listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  t.after(() => server.close());
  async function api(token, path, method = 'GET', body, status = 200) {
    const headers = { Authorization: 'Bearer ' + token };
    if (body && !(body instanceof FormData)) {
      headers['Content-Type'] = 'application/json';
      body = JSON.stringify(body);
    }
    const response = await fetch(
      'http://127.0.0.1:' + server.address().port + '/api/' + path,
      { method, headers, body },
    );
    const result = await response.json();
    assert.equal(response.status, status, path + ' ' + result.error);
    return result;
  }
  const password = randomUUID();
  await createUser(query, { login: 'admin', nama: 'Admin', password }, 'admin');
  const login = async (login) =>
    (await api('', 'login', 'POST', { login, password })).token;
  const admin = await login('admin');
  assert.equal((await api(admin, 'admin/petugas')).length, 3);
  for (const nis of ['001', '002'])
    await api(
      admin,
      'siswa',
      'POST',
      { login: nis, nama: 'Raka ' + nis, kelas: 'XII', password },
      201,
    );
  const a = await login('001'),
    b = await login('002');
  await api(admin, 'lokasi', 'POST', { nama: 'A101' }, 201);
  const body = {
    judul: 'Kipas rusak',
    deskripsi: 'Tidak menyala',
    kategori_id: 1,
    lokasi_id: 1,
  };
  const report = await api(a, 'laporan', 'POST', body, 201);
  const path = 'laporan/' + report.id;
  const update = (status, code = 200) =>
    api(
      admin,
      path + '/status',
      'PATCH',
      status === 'selesai'
        ? photo({ status, pesan: 'Selesai' })
        : { status, pesan: 'Catatan ' + status },
      code,
    );
  await t.test('Isolasi akun dan role', async () => {
    await api('', path, 'GET', undefined, 401);
    await api(b, path, 'GET', undefined, 404);
    await api(b, path, 'PUT', body, 404);
    await api(a, path + '/status', 'PATCH', {}, 403);
    assert.deepEqual(await api(b, 'laporan?nis=001'), []);
    await api(a, path, 'PUT', body);
  });
  await t.test('Filter WIB, siswa, kategori', async () => {
    const date = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
    assert.equal(
      (
        await api(
          admin,
          'laporan?nis=001&siswa=raka&kategori_id=1&tanggal=' + date,
        )
      ).length,
      1,
    );
    assert.equal(
      (await api(admin, 'laporan?bulan=' + date.slice(0, 7))).length,
      1,
    );
    assert.equal((await api(admin, 'laporan?kategori_id=2')).length, 0);
  });
  await t.test('Urutan, histori dan notifikasi', async () => {
    await update('selesai', 409);
    await update('diverifikasi');
    await api(a, path, 'PUT', body, 404);
    await update('diproses');
    await api(
      admin,
      path + '/umpan-balik',
      'POST',
      { pesan: 'Teknisi datang' },
      201,
    );
    await update('selesai');
    await update('ditolak', 409);
    assert.deepEqual(
      (await api(a, path)).histori.map((h) => h.status),
      ['menunggu', 'diverifikasi', 'diproses', null, 'selesai'],
    );
    const list = await api(a, 'notifikasi');
    assert.equal(list.filter((n) => n.jenis === 'laporan').length, 4);
    assert.equal(list.filter((n) => n.jenis === 'badge').length, 1);
    await api(b, 'notifikasi/' + list[0].id, 'PATCH', {}, 404);
    await api(a, 'notifikasi/' + list[0].id, 'PATCH', {});
    assert.equal(
      (await api(a, 'notifikasi')).filter((n) => n.jenis === 'laporan').length,
      3,
    );
  });
  await t.test('Foto, kompensasi dan alasan penolakan', async () => {
    const form = new FormData();
    for (const [k, v] of Object.entries(body)) form.set(k, v);
    form.set('foto', new Blob([Buffer.from('ffd8ff', 'hex')]), 'uji.jpg');
    form.set('lokasi_id', '99');
    await api(a, 'laporan', 'POST', form, 400);
    assert.equal(new Set(removed).size, 2);
    form.set('lokasi_id', '1');
    const item = await api(a, 'laporan', 'POST', form, 201);
    const url = 'laporan/' + item.id;
    assert.match((await api(a, url)).foto[0], /^signed\//);
    await api(admin, url + '/status', 'PATCH', { status: 'ditolak' }, 400);
    await api(admin, url + '/status', 'PATCH', {
      status: 'ditolak',
      pesan: 'Duplikat',
    });
    assert.equal((await api(a, url)).status, 'ditolak');
  });
  await t.test('Explore: gedung, lantai, lokasi lama dan kelas', async () => {
    const building = await api(
      admin,
      'gedung',
      'POST',
      { nama: 'Gedung A', kode_objek: 'GA' },
      201,
    );
    const floor = await api(
      admin,
      'lantai',
      'POST',
      { nama: 'Lantai 1', gedung_id: building.id, kode_objek: 'L1' },
      201,
    );
    await api(admin, 'lokasi/1/peta', 'PUT', {
      kode_objek: 'R101',
      lantai_id: floor.id,
    });
    await api(admin, 'ruang-kelas', 'PUT', { kelas: 'XII', lokasi_id: 1 });
    await api(a, 'ruang-kelas', 'PUT', { kelas: 'XII', lokasi_id: 1 }, 403);
    const [room] = await api(a, 'peta?gedung_id=1&lantai_id=1&cari=r101');
    assert.equal(room.kelas_saya, true);
    assert.equal(room.indikator, 'netral');
    assert.equal(room.gedung, 'Gedung A');
  });
  const item = await api(a, 'laporan', 'POST', photo(body), 201);
  const url = 'laporan/' + item.id;
  const support = url + '/dukungan';
  const similar = 'laporan/serupa?lokasi_id=1&kategori_id=1';
  const status = (status) =>
    api(admin, url + '/status', 'PATCH', { status, pesan: 'Privat' });
  await t.test(
    'Support: cegah dukungan ganda, batalkan, lindungi identitas',
    async () => {
      const [match] = await api(b, similar);
      assert.equal(match.id, item.id);
      for (const key of ['judul', 'deskripsi', 'siswa_id', 'nis', 'foto'])
        assert.ok(!(key in match));
      await api(a, support, 'POST', {}, 409);
      await api(b, support, 'POST', {}, 201);
      await api(b, support, 'POST', {}, 409);
      assert.equal((await api(admin, url)).dukungan, 1);
      await api(b, support, 'DELETE');
      await status('diverifikasi');
      assert.deepEqual(await api(b, 'notifikasi'), []);
      await api(b, support, 'POST', {}, 201);
      await status('diproses');
      assert.equal((await api(b, 'peta'))[0].indikator, 'diproses');
      const [notice] = await api(b, 'notifikasi');
      assert.equal(notice.jenis, 'dukungan');
      assert.ok(!notice.pesan.includes('Privat'));
      await api(b, url, 'GET', undefined, 404);
    },
  );
  await t.test(
    'Impact: hanya pemilik, satu bonus bukti per laporan',
    async () => {
      for (let i = 0; i < 2; i++) {
        await api(
          admin,
          url + '/minta-bukti',
          'POST',
          { pesan: 'Foto dekat' },
          201,
        );
        await api(b, url + '/bukti', 'POST', photo(), 404);
        await api(a, url + '/bukti', 'POST', photo(), 201);
        await api(a, url + '/bukti', 'POST', photo(), 404);
      }
      const impact = await api(a, 'impact');
      assert.equal(impact.poin, 25);
      assert.equal(impact.level, 'Observer');
      assert.ok(
        impact.badge.some((x) => x.nama === 'Sharp Eye' && x.diperoleh),
      );
      assert.equal((await api(b, 'impact')).poin, 0);
    },
  );
  await t.test(
    'Compare: foto, pemeriksaan ulang, ulasan tidak dapat diputar ulang',
    async () => {
      const finish = () =>
        api(
          admin,
          url + '/status',
          'PATCH',
          photo({ status: 'selesai', pesan: 'Sudah diperbaiki' }),
        );
      await api(
        admin,
        url + '/status',
        'PATCH',
        { status: 'selesai', pesan: 'Tanpa foto' },
        400,
      );
      const first = await finish();
      await api(b, support, 'DELETE');
      await api(b, support, 'POST', {}, 409);
      assert.deepEqual(await api(b, similar), []);
      const detail = await api(a, url);
      assert.match(detail.sesudah[0], /^signed\//);
      assert.match(detail.foto[0], /^signed\//);
      assert.notDeepEqual(detail.foto, detail.sesudah);
      const append = url + '/foto-sesudah';
      const proof = () => photo({ penyelesaian_id: first.id });
      await api(a, append, 'POST', proof(), 403);
      await api(admin, append, 'POST', proof());
      await api(admin, append, 'POST', proof());
      await api(admin, append, 'POST', proof(), 409);
      const after = await api(a, url);
      assert.equal(after.sesudah.length, 3);
      assert.equal(after.sesudah[0], detail.sesudah[0]);
      const review = {
        penyelesaian_id: first.id,
        beres: false,
        rating: 2,
        komentar: 'Masih rusak',
      };
      await api(b, url + '/ulasan', 'POST', review, 409);
      await api(a, url + '/ulasan', 'POST', { ...review, rating: 6 }, 400);
      await api(a, url + '/ulasan', 'POST', review, 201);
      assert.equal((await api(admin, url)).status, 'diproses');
      await api(admin, append, 'POST', proof(), 409);
      const last = await finish();
      await api(admin, append, 'POST', proof(), 409);
      await api(a, url + '/ulasan', 'POST', review, 409);
      const ok = {
        penyelesaian_id: last.id,
        beres: true,
        rating: 5,
        komentar: 'Sudah baik',
      };
      await api(a, url + '/ulasan', 'POST', ok, 201);
      await api(a, url + '/ulasan', 'POST', ok, 409);
      assert.equal((await api(a, 'impact')).poin, 35);
      assert.equal(
        (await api(a, 'impact/poin')).filter((x) => x.aktivitas === 'ulasan')
          .length,
        1,
      );
      assert.equal(
        (await api(admin, url)).histori.find((h) => h.id === first.id).beres,
        false,
      );
    },
  );
  await t.test(
    'Admin: akses, statistik, penugasan, filter, ulasan dan notifikasi',
    async () => {
      await api(a, 'admin/dashboard', 'GET', null, 403);
      await api('', 'admin/siswa', 'GET', null, 401);
      const staff = await api(
        admin,
        'admin/petugas',
        'POST',
        { nama: 'Adi', keahlian: 'Listrik' },
        201,
      );
      const attendance = 'admin/petugas/' + staff.id;
      assert.equal(staff.hadir, null);
      await api(a, attendance, 'PATCH', { hadir: false }, 403);
      await api(admin, attendance, 'PATCH', { hadir: 'false' }, 400);
      const job = await api(a, 'laporan', 'POST', body, 201);
      const edit = 'admin/laporan/' + job.id;
      await api(admin, edit, 'PATCH', { petugas_id: staff.id }, 409);
      await api(admin, edit, 'PATCH', { prioritas: 'darurat' });
      await api(admin, edit, 'PATCH', { prioritas: 'x' }, 400);
      await api(admin, 'laporan/' + job.id + '/status', 'PATCH', {
        status: 'diverifikasi',
        pesan: 'Diterima',
      });
      await api(admin, edit, 'PATCH', { petugas_id: staff.id }, 409);
      for (const hadir of [true, false]) {
        await api(admin, attendance, 'PATCH', { hadir });
        await db.exec("reset role");
        await db.query("update facilink.petugas set tanggal_hadir=(now() at time zone 'Asia/Jakarta')::date-1 where id=$1", [staff.id]);
        await db.exec("set role service_role");
        assert.equal((await api(admin, 'admin/petugas'))[0].hadir, null);
        assert.equal((await api(admin, attendance, 'PATCH', { nama: 'Adi' })).hadir, null);
        await api(admin, edit, 'PATCH', { petugas_id: staff.id }, 409);
      }
      assert.equal((await api(admin, attendance, 'PATCH', { hadir: false })).hadir, false);
      await api(admin, edit, 'PATCH', { petugas_id: staff.id }, 409);
      await api(admin, attendance, 'PATCH', { hadir: true });
      await api(admin, edit, 'PATCH', {
        petugas_id: staff.id,
        catatan: 'Periksa kipas',
      });
      await api(admin, attendance, 'PATCH', { hadir: false });
      const absent = (await api(admin, 'admin/petugas'))[0];
      assert.equal(absent.hadir, false);
      assert.equal(absent.aktif, true);
      assert.equal(absent.tugas_aktif, 1);
      await api(admin, attendance, 'PATCH', { hadir: true });
      await api(
        admin,
        'admin/petugas/' + staff.id,
        'PATCH',
        { aktif: false },
        409,
      );
      const criteria =
        '?prioritas=darurat&petugas_id=' +
        staff.id +
        '&gedung_id=1&lantai_id=1';
      const stats = await api(admin, 'admin/dashboard' + criteria);
      assert.equal(stats.total, 1);
      assert.equal(stats.tren.length, 2);
      assert.equal(stats.mendesak[0].id, job.id);
      assert.equal(stats.status.diverifikasi, 1);
      assert.equal((await api(admin, 'laporan' + criteria))[0].petugas, 'Adi');
      assert.equal(
        (await api(admin, 'laporan/' + job.id)).prioritas,
        'darurat',
      );
      assert.equal(
        (await api(admin, 'admin/penugasan?laporan_id=' + job.id)).length,
        2,
      );
      assert.equal((await api(admin, 'peta?lantai_id=1'))[0].darurat, true);
      await api(
        admin,
        'admin/dashboard?dari=2026-02-30&sampai=2026-03-12',
        'GET',
        null,
        400,
      );
      assert((await api(admin, 'admin/ulasan')).length >= 2);
      const notices = await api(admin, 'admin/notifikasi?belum=true');
      for (const kind of [
        'laporan_baru',
        'dukungan',
        'bukti',
        'ulasan',
        'pemeriksaan_ulang',
      ])
        assert(
          notices.some((n) => n.jenis === kind),
          kind,
        );
      assert(
        (await api(admin, 'admin/notifikasi/' + notices[0].id, 'PATCH', {}))
          .dibaca,
      );
      const rencana = { jenis: 'eksternal', nama: 'Vendor CCTV', kontak: '08123456789',
        tanggal: '2030-01-01', biaya: 123456, catatan: 'Rahasia vendor' };
      await api(a, edit, 'PATCH', { rencana }, 403);
      await api(admin, edit, 'PATCH', { rencana: { ...rencana, biaya: -1 } }, 400);
      await api(admin, edit, 'PATCH', { rencana });
      await api(admin, edit, 'PATCH', { prioritas: 'darurat', catatan: 'Tetap darurat' });
      const detail = 'laporan/' + job.id;
      assert.deepEqual((await api(admin, detail)).rencana, rencana);
      assert.equal((await api(admin, detail)).petugas_id, null);
      assert.equal((await api(admin, 'laporan')).find(r => r.id === job.id).penanganan, 'eksternal');
      for (const row of [await api(a, detail), (await api(a, 'laporan')).find(r => r.id === job.id)]) {
        assert.equal(row.penanganan, 'eksternal');
        assert.equal(row.rencana, undefined);
        assert(!JSON.stringify(row).includes(rencana.kontak));
      }
      await api(admin, edit, 'PATCH', { rencana: delay });
      assert.equal((await api(a, detail)).penanganan, 'tunda');
      await api(admin, detail + '/status', 'PATCH', { status: 'diproses', pesan: 'Mulai' }, 400);
      await api(admin, edit, 'PATCH', { petugas_id: staff.id });
      assert.equal((await api(admin, detail)).rencana, null);
      await api(admin, edit, 'PATCH', { petugas_id: null });
      await api(admin, 'admin/petugas/' + staff.id, 'PATCH', { aktif: false });
      await api(admin, edit, 'PATCH', { petugas_id: staff.id }, 409);
    },
  );
  await t.test('Tunda, alihkan ke vendor dan selesaikan perbaikan', async () => {
    const job = await api(a, 'laporan', 'POST', body, 201);
    const detail = 'laporan/' + job.id;
    const assign = (rencana, code = 200) =>
      api(admin, 'admin/' + detail, 'PATCH', { rencana }, code);
    await api(admin, detail + '/status', 'PATCH', { status: 'diverifikasi', pesan: 'Diterima' });
    await assign({ ...delay, alasan: '  ' }, 400);
    await assign({ ...delay, tanggal: '2000-01-01' }, 400);
    await assign({ ...delay, tanggal: '2099-02-30' }, 400);
    await assign(delay);
    await assign({ ...delay, alasan: 'Menunggu teknisi', kontak: 'Rahasia' });
    for (const row of [await api(a, detail), (await api(a, 'laporan')).find(r => r.id === job.id)]) {
      assert.deepEqual(row.penundaan, { alasan: 'Menunggu teknisi', tanggal: delay.tanggal });
      assert.equal(row.rencana, undefined);
    }
    const reminders = async () => (await api(admin, 'admin/notifikasi'))
      .filter(n => n.hari && n.laporan_id === job.id);
    const countLate = async () => (await api(admin, 'admin/dashboard')).terlambat;
    assert.deepEqual(await reminders(), []);
    const day = offset => new Date(Date.now() + 7 * 3600000 + offset * 86400000).toISOString().slice(0, 10);
    const noticesFor = async (kind, token = a) => (await api(token, 'notifikasi'))
      .filter(n => n.laporan_id === job.id && n.jenis === kind);
    assert.equal((await noticesFor('ditunda')).length, 1);
    assert.equal((await noticesFor('ditunda', b)).length, 0);
    await assign({ ...delay, tanggal: day(1) }, 400);
    await assign({ ...delay, tanggal: day(1), perubahan: '   ' }, 400);
    await assign({ ...delay, tanggal: day(1), perubahan: 'Teknisi tersedia lebih awal' });
    assert.match((await noticesFor('jadwal_diubah'))[0].pesan, /Teknisi tersedia lebih awal/);
    const [notice] = await reminders();
    assert.equal(notice.jenis, 'penanganan_besok');
    await api(admin, 'admin/notifikasi/' + notice.id, 'PATCH', {});
    assert.equal((await reminders())[0].dibaca, true);
    await assign({ ...delay, tanggal: day(0), perubahan: 'Bisa hari ini' });
    assert.equal((await reminders())[0].jenis, 'penanganan_hari_ini');
    assert.equal(await countLate(), 0);
    await assign({ ...delay, perubahan: 'Menunggu komponen' });
    assert.deepEqual(await reminders(), []);
    await db.exec('reset role');
    await db.query("update facilink.penugasan set rencana=jsonb_set(rencana,'{tanggal}',to_jsonb($1::text)) where laporan_id=$2 and rencana->>'jenis'='tunda'", [day(-1), job.id]);
    await db.exec('set role service_role');
    const missed = await noticesFor('terlambat');
    assert.equal(missed.length, 1);
    await api(a, 'notifikasi/' + missed[0].id, 'PATCH', {});
    assert.equal((await noticesFor('terlambat')).length, 0);
    const late = await reminders();
    assert.equal(late.length, 1);
    assert.equal(late[0].jenis, 'melewati_estimasi');
    assert.equal(await countLate(), 1);
    await api(admin, 'admin/notifikasi/' + late[0].id, 'PATCH', {});
    assert.equal((await reminders())[0].dibaca, true);
    await db.exec('reset role');
    await db.query('update facilink.notifikasi_admin set hari=hari-1 where id=$1', [late[0].id]);
    await db.exec('set role service_role');
    assert.equal((await reminders())[0].dibaca, false);
    assert.equal((await reminders()).length, 1);
    await assign({ jenis: 'eksternal', nama: 'Vendor', kontak: '0812345678', tanggal: '2030-02-12' });
    assert.deepEqual(await reminders(), []);
    assert.equal(await countLate(), 0);
    await api(admin, detail + '/status', 'PATCH', { status: 'diproses', pesan: 'Mulai' });
    const vendor = { jenis: 'eksternal', nama: 'Vendor', kontak: '0812345678', catatan: 'Rahasia', tanggal: day(1) };
    await assign(vendor, 400);
    await assign({ ...vendor, perubahan: '  ' }, 400);
    await assign({ ...vendor, perubahan: 'Suku cadang tersedia' });
    assert.equal((await reminders())[0].jenis, 'penanganan_besok');
    assert.equal((await reminders())[0].penanganan, 'eksternal');
    assert.equal((await noticesFor('vendor_ditugaskan')).length, 1);
    assert.equal((await noticesFor('vendor_ditugaskan', b)).length, 0);
    const changes = await noticesFor('jadwal_diubah');
    assert.match(changes[0].pesan, /Suku cadang tersedia/);
    assert(!JSON.stringify(changes).includes(vendor.kontak));
    assert(!JSON.stringify(changes).includes(vendor.catatan));
    await assign(vendor);
    assert.equal((await noticesFor('jadwal_diubah')).length, changes.length);
    await assign({ ...vendor, tanggal: day(0), perubahan: 'Jadwal maju' });
    assert.equal((await reminders())[0].jenis, 'penanganan_hari_ini');
    await db.exec('reset role');
    await db.query("update facilink.penugasan set rencana=jsonb_set(rencana,'{tanggal}',to_jsonb($1::text)) where laporan_id=$2 and rencana->>'jenis'='eksternal'", [day(-2), job.id]);
    await db.exec('set role service_role');
    assert.equal(await countLate(), 1);
    assert.equal((await reminders())[0].jenis, 'melewati_estimasi');
    const vendorLate = await noticesFor('terlambat');
    assert.equal(vendorLate.length, 1);
    await api(a, 'notifikasi/' + vendorLate[0].id, 'PATCH', {});
    await assign(delay, 409);
    assert.equal((await noticesFor('dilanjutkan')).length, 1);
    assert.equal((await noticesFor('terlambat')).length, 0);
    assert.equal((await api(a, detail)).penundaan, null);
    await api(admin, detail + '/status', 'PATCH', photo({ status: 'selesai', pesan: 'Selesai' }));
    const result = await api(a, detail);
    assert.equal(result.status, 'selesai');
    assert.equal(result.rencana, undefined);
    assert.equal((await api(admin, detail)).rencana.nama, 'Vendor');
    assert.deepEqual(await reminders(), []);
    assert.equal(await countLate(), 0);
    assert.equal((await noticesFor('terlambat')).length, 0);
  });
  await t.test(
    'Admin: master, visibilitas lokasi, histori, pengaturan',
    async () => {
      for (const table of ['kategori', 'lokasi', 'gedung', 'lantai']) {
        const path = 'admin/' + table;
        assert((await api(admin, path)).length > 0);
        await api(admin, path + '/1', 'PATCH', { aktif: false });
        assert(!(await api(a, table)).some((r) => r.id === 1));
        await api(a, 'laporan', 'POST', body, 400);
        assert.equal((await api(admin, 'laporan/' + report.id)).id, report.id);
        await api(admin, path + '/1', 'PATCH', { aktif: true });
      }
      const mapping = (await api(admin, 'admin/ruang-kelas'))[0];
      await api(
        admin,
        'admin/ruang-kelas/' + encodeURIComponent(mapping.kelas),
        'DELETE',
      );
      await api(
        admin,
        'admin/pengaturan',
        'PATCH',
        { model_url: 'http://example.org/a.glb' },
        400,
      );
      const config = {
        nama: 'Sekolah uji',
        model_url: 'https://example.org/a.glb',
        model_versi: '1',
      };
      await api(admin, 'admin/pengaturan', 'PATCH', config);
      assert.equal((await api(admin, 'admin/pengaturan')).nama, config.nama);
      assert.equal((await api(a, 'peta/model')).model_url, config.model_url);
    },
  );
  await t.test(
    'Admin: impor atomik, reset password, pencabutan sesi',
    async () => {
      const book = new ExcelJS.Workbook();
      const sheet = book.addWorksheet('Siswa');
      sheet.addRow(['nis', 'nama', 'kelas', 'password']);
      sheet.addRow(['0003', 'Siswa Uji', 'XI', password]);
      async function excel(status) {
        const form = new FormData();
        form.set(
          'file',
          new Blob([await book.xlsx.writeBuffer()]),
          'siswa.xlsx',
        );
        return api(admin, 'admin/siswa/impor', 'POST', form, status);
      }
      assert.equal((await excel(201)).jumlah, 1);
      sheet.addRow(['0004', 'Ani', 'XI', password]);
      await excel(409);
      assert.equal((await api(admin, 'admin/siswa?cari=0004')).length, 0);
      const [student] = await api(admin, 'admin/siswa?cari=0003');
      assert(!('password_hash' in student));
      const path = 'admin/siswa/' + student.id;
      const session = await login('0003');
      await api(admin, path, 'PATCH', { role: 'admin' }, 400);
      await api(admin, path, 'PATCH', { nama: 'Ayu' });
      assert.equal((await api(admin, path)).nama, 'Ayu');
      await api(admin, path, 'PATCH', { aktif: false });
      await api(session, 'me', 'GET', null, 401);
      await api('', 'login', 'POST', { login: '0003', password }, 401);
      await api(admin, path, 'PATCH', { aktif: true });
      await api(session, 'me', 'GET', null, 401);
      const session2 = await login('0003');
      const changed = randomUUID();
      await api(admin, path + '/password', 'PATCH', { password: changed });
      await api(session2, 'me', 'GET', null, 401);
      assert.equal(
        (await api('', 'login', 'POST', { login: '0003', password: changed }))
          .role,
        'siswa',
      );
      await api(
        admin,
        'admin/siswa/' + (await api(admin, 'me')).id,
        'PATCH',
        { aktif: false },
        404,
      );
      const logs = await api(admin, 'admin/aktivitas');
      assert(logs.some((l) => l.aksi === 'admin.reset'));
      assert(!JSON.stringify(logs).includes(changed));
    },
  );
  await t.test('Rekap XLSX dan PDF terfilter', async () => {
    for (const format of ['pdf', 'xlsx']) {
      const response = await fetch(
        'http://127.0.0.1:' +
          server.address().port +
          '/api/admin/rekap?prioritas=darurat&format=' +
          format,
        { headers: { authorization: 'Bearer ' + admin } },
      );
      assert.equal(response.status, 200);
      const data = Buffer.from(await response.arrayBuffer());
      if (format === 'pdf')
        assert.equal(data.subarray(0, 5).toString(), '%PDF-');
      else {
        const book = new ExcelJS.Workbook();
        await book.xlsx.load(data);
        assert.equal(book.worksheets[0].rowCount, 2);
        assert.equal(book.worksheets[0].getCell('C2').value, '001');
      }
    }
  });

  await t.test(
    'Identitas sekolah, isolasi notifikasi dan keamanan sesi admin',
    async () => {
      assert.equal((await api(a, 'sekolah')).nama, 'Sekolah uji');
      await createUser(
        query,
        { login: 'admin2', nama: 'Kedua', password },
        'admin',
      );
      const other = await login('admin2');
      const notice = (await api(admin, 'admin/notifikasi'))[0];
      await api(other, 'admin/notifikasi/' + notice.id, 'PATCH', {}, 404);
      await api(other, 'admin/profil', 'PATCH', { nama: 'Admin Dua' });
      await api(
        other,
        'admin/password',
        'PATCH',
        { password_lama: 'xx', password },
        403,
      );
      await api(other, 'admin/password', 'PATCH', {
        password_lama: password,
        password: randomUUID(),
      });
      await api(other, 'me', 'GET', null, 401);
      await api(admin, 'admin/sesi', 'DELETE');
      await api(admin, 'me', 'GET', null, 401);
    },
  );
});
