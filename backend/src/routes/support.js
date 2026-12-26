import { siswa, id, fail, found } from '../middleware/checks.js';

export function support(app, { query, one }) {
  app.get('/api/laporan/serupa', siswa, async ({ query: q, user }, res) => {
    // Hanya metadata terstruktur agar teks pelapor tidak membocorkan identitas.
    res.json(
      await query(
        `select l.id,l.nomor,l.status,l.dibuat,k.nama as kategori,r.nama as lokasi,
count(d.siswa_id)::int as dukungan,coalesce(bool_or(d.siswa_id=$1),false) as didukung
from facilink.laporan l join facilink.kategori k on k.id=l.kategori_id
join facilink.lokasi r on r.id=l.lokasi_id
left join facilink.dukungan_laporan d on d.laporan_id=l.id
where l.siswa_id<>$1 and l.lokasi_id=$2 and l.kategori_id=$3 and l.status not in ('selesai','ditolak')
group by l.id,k.nama,r.nama order by l.dibuat desc limit 30`,
        [user.id, id(q.lokasi_id), id(q.kategori_id)],
      ),
    );
  });
  app.post(
    '/api/laporan/:id/dukungan',
    siswa,
    async ({ params, user }, res) => {
      const row = await one(
        `insert into facilink.dukungan_laporan(laporan_id,siswa_id)
 select id,$2 from facilink.laporan where id=$1 and siswa_id<>$2
 and status not in ('selesai','ditolak') for update returning laporan_id`,
        [params.id, user.id],
      );
      if (!row) fail(409, 'Laporan tidak dapat didukung');
      res.status(201).json(row);
    },
  );
  app.delete(
    '/api/laporan/:id/dukungan',
    siswa,
    async ({ params, user }, res) => {
      res.json(
        found(
          await one(
            'delete from facilink.dukungan_laporan where laporan_id=$1 and siswa_id=$2 returning laporan_id',
            [params.id, user.id],
          ),
        ),
      );
    },
  );
  app.get('/api/notifikasi', siswa, async ({ user }, res) => {
    res.json(
      await query(
        'select * from facilink.notifikasi where siswa_id=$1 and not dibaca order by id desc limit 50',
        [user.id],
      ),
    );
  });
  app.patch('/api/notifikasi/:id', siswa, async ({ params, user }, res) => {
    res.json(
      found(
        await one(
          `with marked as (
 update facilink.notifikasi set dibaca=true where id=$1 and siswa_id=$2 returning id,histori_id
 ), sync_history as (
 update facilink.histori set dibaca=true where id in (select histori_id from marked)
 ) select id from marked`,
          [id(params.id), user.id],
        ),
      ),
    );
  });
}
