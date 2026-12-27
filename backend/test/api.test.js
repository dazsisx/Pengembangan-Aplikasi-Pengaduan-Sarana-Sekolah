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
      const last = await finish();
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
});
