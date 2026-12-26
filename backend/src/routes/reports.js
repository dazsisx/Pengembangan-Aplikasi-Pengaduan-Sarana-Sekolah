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
      one(
        `insert into saranaku.laporan(judul,deskripsi,kategori_id,lokasi_id,siswa_id,foto)
        values($1,$2,$3,$4,$5,array(select jsonb_array_elements_text($6::jsonb))) returning id,nomor,status`,
        [...data, req.user.id, photos],
      ),
    );
    res.status(201).json(row);
  });

  const owner = (req) => (req.user.role === 'siswa' ? req.user.id : null);
  const base = `select (select count(*)::int from saranaku.dukungan_laporan d where d.laporan_id=l.id) as dukungan,l.minta_bukti,l.id,l.nomor,l.judul,l.status,l.dibuat,l.siswa_id,l.kategori_id,l.lokasi_id,
    u.nama as siswa,u.login as nis,k.nama as kategori,r.nama as lokasi
    from saranaku.laporan l join saranaku.users u on u.id=l.siswa_id
    join saranaku.kategori k on k.id=l.kategori_id join saranaku.lokasi r on r.id=l.lokasi_id`;
  app.get('/api/laporan', async (req, res) => {
    const q = req.query;
    const params = [owner(req)];
    const where = ['($1::uuid is null or l.siswa_id=$1)'];
    for (const [key, column] of Object.entries({
      kategori_id: 'l.kategori_id',
      lokasi_id: 'l.lokasi_id',
      nis: 'u.login',
      status: 'l.status',
    })) {
      if (q[key] !== undefined)
        where.push(column + '=$' + params.push(text(q[key]).toLowerCase()));
    }
    if (q.siswa)
      where.push(
        'strpos(lower(u.nama),lower($' + params.push(text(q.siswa)) + '))>0',
      );
    if (q.tanggal || q.bulan) {
      const date = q.tanggal ? text(q.tanggal) : text(q.bulan) + '-01';
      if (!/^\d{4}-\d\d-\d\d$/.test(date) || (q.tanggal && q.bulan))
        fail(400, 'Periksa tanggal atau bulan');
      const start = '$' + params.push(date) + '::date';
      const interval = q.tanggal ? '1 day' : '1 month';
      where.push(`l.dibuat >= (${start}::timestamp at time zone 'Asia/Jakarta')
        and l.dibuat < ((${start} + interval '${interval}') at time zone 'Asia/Jakarta')`);
    }
    res.json(
      await query(
        base +
          ' where ' +
          where.join(' and ') +
          ' order by l.dibuat desc,l.nomor desc limit 30 offset $' +
          params.push((id(q.page ?? 1) - 1) * 30),
        params,
      ),
    );
  });
  app.get('/api/laporan/:id', async (req, res) => {
    const report = found(
      await one(
        base.replace('select ', 'select l.deskripsi,l.foto, ') +
          ' where l.id=$1 and ($2::uuid is null or l.siswa_id=$2)',
        [req.params.id, owner(req)],
      ),
    );
    report.foto = report.foto.map(images.url);
    report.histori = await query(
      `select h.id,h.status,h.pesan,h.dibuat,h.dibaca,h.foto,v.rating,v.komentar,v.beres,u.nama,u.role
      from saranaku.histori h join saranaku.users u on u.id=h.aktor_id left join saranaku.ulasan_perbaikan v on v.penyelesaian_id=h.id where h.laporan_id=$1 order by h.id`,
      [report.id],
    );
    for (const event of report.histori) event.foto = event.foto.map(images.url);
    report.sesudah =
      report.histori.findLast((event) => event.status === 'selesai')?.foto ??
      [];
    res.json(report);
  });
  app.put('/api/laporan/:id', siswa, async (req, res) => {
    res.json(
      found(
        await one(
          `update saranaku.laporan set judul=$1,deskripsi=$2,kategori_id=$3,lokasi_id=$4
      where id=$5 and siswa_id=$6 and status='menunggu' returning id,nomor,status`,
          [...fields(req.body), req.params.id, req.user.id],
        ),
      ),
    );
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
      const event = await one(
        `with changed as (
  update saranaku.laporan set status=$1::saranaku.tahap,minta_bukti=case when $1::saranaku.tahap='diproses' then minta_bukti else false end where id=$2 and status=$3 returning id,status
) insert into saranaku.histori(laporan_id,aktor_id,status,pesan,foto)
select id,$4,status,$5,array(select jsonb_array_elements_text($6::jsonb)) from changed
returning id,laporan_id,status,pesan,dibuat`,
        [
          status,
          req.params.id,
          transitions[status],
          req.user.id,
          pesan,
          photos,
        ],
      );
      if (!event) fail(409, 'Laporan tidak tersedia atau urutan status salah');
      return event;
    });
    res.json(row);
  });
  app.post('/api/laporan/:id/umpan-balik', admin, async (req, res) => {
    res
      .status(201)
      .json(
        await one(
          'insert into saranaku.histori(laporan_id,aktor_id,pesan) values($1,$2,$3) returning *',
          [req.params.id, req.user.id, text(req.body.pesan, 2000)],
        ),
      );
  });
}
