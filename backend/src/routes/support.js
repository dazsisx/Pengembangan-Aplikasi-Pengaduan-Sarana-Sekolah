import { siswa, id, fail, found } from '../middleware/checks.js';

export function support(app, { query, one }) {
  app.get('/api/laporan/serupa', siswa, async ({ query: q, user }, res) => {
    // Hanya metadata terstruktur agar teks pelapor tidak membocorkan identitas.
    res.json(
      await query('similar', [user.id, id(q.lokasi_id), id(q.kategori_id)]),
    );
  });
  app.post(
    '/api/laporan/:id/dukungan',
    siswa,
    async ({ params, user }, res) => {
      const row = await one('support', [params.id, user.id]);
      if (!row) fail(409, 'Laporan tidak dapat didukung');
      res.status(201).json(row);
    },
  );
  app.delete(
    '/api/laporan/:id/dukungan',
    siswa,
    async ({ params, user }, res) => {
      res.json(found(await one('unsupport', [params.id, user.id])));
    },
  );
  app.get('/api/notifikasi', siswa, async ({ user }, res) => {
    res.json(await query('notices', [user.id]));
  });
  app.patch('/api/notifikasi/:id', siswa, async ({ params, user }, res) => {
    res.json(found(await one('read_notice', [id(params.id), user.id])));
  });
}
