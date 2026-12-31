import { filters, page } from '../admin/filters.js';
import { admin, siswa, text, id, fail, found } from '../middleware/checks.js';
import { upload, withPhotos } from '../services/upload.js';
const transitions = {
  diverifikasi: 'menunggu',
  ditolak: 'menunggu',
  diproses: 'diverifikasi',
  selesai: 'diproses',
};

function fields(body) {
  return [
    text(body.judul),
    text(body.deskripsi, 3000),
    id(body.kategori_id),
    id(body.lokasi_id),
  ];
}

export function reports(app, { query, one, images }) {
  app.post('/api/laporan', siswa, upload, async (req, res) => {
    const data = fields(req.body);

    const row = await withPhotos(images, req.files || [], (photos) =>
      one('submit', [...data, req.user.id, photos]),
    );
    res.status(201).json(row);
  });

  const owner = (req) => (req.user.role === 'siswa' ? req.user.id : null);
  app.get('/api/laporan', async (req, res) => {
    const q = req.query;
    if (req.user.role === 'admin') {
      return res.json(
        await query('admin.reports', [
          req.user.id,
          { ...filters(q), ...page(q) },
        ]),
      );
    }
    const date = q.tanggal
      ? text(q.tanggal)
      : q.bulan
        ? text(q.bulan) + '-01'
        : null;
    if (date && (!/^\d{4}-\d\d-\d\d$/.test(date) || (q.tanggal && q.bulan)))
      fail(400, 'Periksa tanggal atau bulan');
    res.json(
      await query('reports', [
        owner(req),
        q.kategori_id ? id(q.kategori_id) : null,
        q.lokasi_id ? id(q.lokasi_id) : null,
        q.nis ? text(q.nis).toLowerCase() : null,
        q.siswa ? text(q.siswa) : null,
        q.status ? text(q.status).toLowerCase() : null,
        date,
        Boolean(q.tanggal),
        page(q).offset,
      ]),
    );
  });
  app.get('/api/laporan/:id', async (req, res) => {
    const report = found(await one('detail', [req.params.id, owner(req)]));
    report.foto = report.foto.map(images.url);
    report.histori = await query('history', [report.id]);
    for (const event of report.histori) event.foto = event.foto.map(images.url);
    report.sesudah =
      report.histori.findLast((event) => event.status === 'selesai')?.foto ??
      [];
    res.json(report);
  });
  app.put('/api/laporan/:id', siswa, async (req, res) => {
    res.json(
      found(
        await one('edit', [...fields(req.body), req.params.id, req.user.id]),
      ),
    );
  });

  app.post('/api/laporan/:id/foto-sesudah', admin, upload, async (req, res) => {
    const files = req.files || [];
    if (!files.length) fail(400, 'Pilih foto hasil perbaikan');
    const completion = id(req.body.penyelesaian_id);
    const row = await withPhotos(images, files, async (photos) => {
      const result = await one('admin.completion_photos', [
        req.user.id, req.params.id, completion, photos,
      ]);
      if (!result) fail(409, 'Periksa status laporan dan batas tiga foto perbaikan');
      return result;
    });
    res.json(row);
  });
  app.patch('/api/laporan/:id/status', admin, upload, async (req, res) => {
    const status = text(req.body.status);
    if (!Object.hasOwn(transitions, status)) fail(400, 'Status tidak valid');
    const pesan = text(req.body.pesan, 2000);
    const files = req.files || [];
    if (status === 'selesai' && !files.length)
      fail(400, 'Foto hasil perbaikan diperlukan');
    if (status !== 'selesai' && files.length)
      fail(400, 'Foto hanya untuk penyelesaian');
    const row = await withPhotos(images, files, async (photos) => {
      const event = await one('transition', [
        status,
        req.params.id,
        transitions[status],
        req.user.id,
        pesan,
        photos,
      ]);
      if (!event) fail(409, 'Laporan tidak tersedia atau urutan status salah');
      return event;
    });
    res.json(row);
  });
  app.post('/api/laporan/:id/umpan-balik', admin, async (req, res) => {
    res
      .status(201)
      .json(
        await one('feedback', [
          req.params.id,
          req.user.id,
          text(req.body.pesan, 2000),
        ]),
      );
  });
}
