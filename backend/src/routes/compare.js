import { admin, siswa, fail, text, id } from '../middleware/checks.js';
import { upload, withPhotos } from '../services/upload.js';

export function compare(app, { one, images }) {
  app.post(
    '/api/laporan/:id/minta-bukti',
    admin,
    async ({ params, user, body }, res) => {
      const request = await one(
        `with changed as (
 update facilink.laporan set minta_bukti=true where id=$1 and status in ('diverifikasi','diproses')
 and not minta_bukti returning id)
 insert into facilink.histori(laporan_id,aktor_id,pesan) select id,$2,$3 from changed returning id`,
        [params.id, user.id, 'Permintaan bukti: ' + text(body.pesan, 2000)],
      );
      if (!request) fail(409, 'Bukti belum dapat diminta');
      res.status(201).json(request);
    },
  );
  app.post('/api/laporan/:id/bukti', siswa, upload, async (req, res) => {
    if (!req.files?.length) fail(400, 'Foto diperlukan');
    const args = [req.params.id, req.user.id];
    if (
      !(await one(
        'select id from facilink.laporan where id=$1 and siswa_id=$2 and minta_bukti',
        args,
      ))
    )
      fail(404, 'Permintaan tidak ditemukan');
    const result = await withPhotos(images, req.files, async (photos) => {
      const row = await one(
        `with changed as (
 update facilink.laporan set minta_bukti=false where id=$1 and siswa_id=$2 and minta_bukti returning id
 ), reward as (insert into facilink.riwayat_poin(siswa_id,laporan_id,aktivitas)
 select $2,id,'bukti' from changed on conflict do nothing)
 insert into facilink.histori(laporan_id,aktor_id,pesan,dibaca,foto)
 select id,$2,'Bukti tambahan',true,array(select jsonb_array_elements_text($3::jsonb)) from changed returning id`,
        [...args, photos],
      );
      if (!row) fail(409, 'Permintaan sudah ditutup');
      return row;
    });
    res.status(201).json(result);
  });
  app.post(
    '/api/laporan/:id/ulasan',
    siswa,
    async ({ params, user, body }, res) => {
      if (
        !Number.isInteger(body.rating) ||
        body.rating < 1 ||
        body.rating > 5 ||
        typeof body.beres !== 'boolean'
      )
        fail(400, 'Isi rating 1–5 dan beres true/false');
      const row = await one('select facilink.ulas($1,$2,$3,$4,$5,$6) as ok', [
        params.id,
        user.id,
        id(body.penyelesaian_id),
        body.rating,
        text(body.komentar, 1000),
        body.beres,
      ]);
      if (!row.ok) fail(409, 'Penyelesaian tidak tersedia atau sudah diulas');
      res.status(201).json({ status: body.beres ? 'selesai' : 'diproses' });
    },
  );
}
