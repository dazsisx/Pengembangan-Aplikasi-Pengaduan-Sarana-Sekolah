import { admin, siswa, fail, text, id } from '../middleware/checks.js';
import { upload, withPhotos } from '../services/upload.js';

export function compare(app, { one, images }) {
  app.post(
    '/api/laporan/:id/minta-bukti',
    admin,
    async ({ params, user, body }, res) => {
      const request = await one('request_evidence', [
        params.id,
        user.id,
        'Permintaan bukti: ' + text(body.pesan, 2000),
      ]);
      if (!request) fail(409, 'Bukti belum dapat diminta');
      res.status(201).json(request);
    },
  );
  app.post('/api/laporan/:id/bukti', siswa, upload, async (req, res) => {
    if (!req.files?.length) fail(400, 'Foto diperlukan');
    const args = [req.params.id, req.user.id];
    if (!(await one('pending_evidence', args)))
      fail(404, 'Permintaan tidak ditemukan');
    const result = await withPhotos(images, req.files, async (photos) => {
      const row = await one('send_evidence', [...args, photos]);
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
      const row = await one('review', [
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
