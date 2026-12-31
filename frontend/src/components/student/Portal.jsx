"use client";
import { useWibRefresh } from "../useWibRefresh";
import { Wordmark } from "../ui/Brand";
import { useEffect, useState } from "react";
import { Bell, UserRound } from "lucide-react";
import {
  api,
  useResource,
  Loading,
  Status,
  number,
  date,
  Pager,
  cap,
} from "./ui";
import { levels, badges, Hello, Level, Medal } from "./Artwork";
import { Reports, Detail } from "./Reports";
import Create from "./Create";

const navigation = ["Beranda", "Laporan Saya", "Pencapaian"];
export default function Portal({ user, logout }) {
  const [{ view, arg, key }, set] = useState({ view: "Beranda", key: 0 });
  const [version, refresh] = useState(0),
    [message, tell] = useState(""),
    [busy, lock] = useState(false);
  useEffect(() => {
    function update() {
      refresh((v) => v + 1);
    }
    window.addEventListener("focus", update);
    return () => window.removeEventListener("focus", update);
  }, []);
  const { refresh: tick } = useWibRefresh(true, 60000);
  const stats = useResource("impact", version),
    notices = useResource("notifikasi", [version, tick, key].join("-"));
  const rooms = useResource("peta"),
    categories = useResource("kategori");
  function go(view, arg) {
    set({ view, arg, key: key + 1 });
    tell("");
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  async function run(task, done) {
    if (busy) return;
    lock(true);
    tell("");
    try {
      const value = await task();
      refresh((v) => v + 1);
      done?.(value);
    } catch (e) {
      tell(e.message);
    } finally {
      lock(false);
    }
  }
  const props = {
    go,
    arg,
    version,
    run,
    tell,
    stats: stats.data,
    user,
    rooms: rooms.data || [],
    categories: categories.data || [],
  };
  const active = view === "Detail" ? "Laporan Saya" : view;
  const count = notices.data?.length;
  return (
    <div className="student">
      <header>
        <div className="wrap row">
          <strong>
            <Wordmark />
          </strong>
          <nav>
            {navigation.map((n) => (
              <button key={n} aria-pressed={active === n} onClick={() => go(n)}>
                {n}
              </button>
            ))}
          </nav>
          <div className="row actions">
            <button className="gold" onClick={() => go("Buat")}>
              + Buat Laporan
            </button>
            <button aria-label="Notifikasi" onClick={() => go("Notifikasi")}>
              <Bell size={22} />
              <span>{count === 50 ? "50+" : (count ?? "…")}</span>
            </button>
            <button aria-label="Profil" onClick={() => go("Profil")}>
              <UserRound size={22} />
            </button>
          </div>
        </div>
      </header>
      {message && (
        <div className="toast row" role="status">
          {message}
          <button onClick={() => tell("")}>Oke</button>
        </div>
      )}
      <main className="wrap stack" key={key} inert={busy} aria-busy={busy}>
        {(rooms.error || categories.error) && (
          <Loading error={rooms.error || categories.error} />
        )}
        {view === "Buat" ? (
          <Create {...props} />
        ) : view === "Laporan Saya" ? (
          <Reports {...props} />
        ) : view === "Detail" ? (
          <Detail {...props} />
        ) : view === "Notifikasi" ? (
          <Notifications notices={notices} {...props} />
        ) : !stats.data ? (
          <Loading error={stats.error} />
        ) : view === "Pencapaian" ? (
          <Impact {...props} />
        ) : view === "Profil" ? (
          <Profile {...props} logout={logout} />
        ) : (
          <Home {...props} />
        )}
      </main>
    </div>
  );
}
function Task({ report: r, go, version }) {
  const detail = useResource(
    r.status === "selesai" ? "laporan/" + r.id : null,
    version,
  ).data;
  if (
    !r.minta_bukti &&
    (!detail || detail.histori.findLast((h) => h.status === "selesai")?.rating)
  )
    return null;
  return (
    <div className="line">
      <div>
        <strong>{r.judul}</strong>
        <br />
        {r.minta_bukti
          ? "Admin meminta foto tambahan"
          : "Perbaikan telah selesai"}
      </div>
      <button className="gold" onClick={() => go("Detail", r.id)}>
        {r.minta_bukti ? "Kirim bukti" : "Beri ulasan"}
      </button>
    </div>
  );
}
function Meter({ percent }) {
  return (
    <span className="meter">
      <span style={{ width: Math.min(100, percent) + "%" }} />
    </span>
  );
}
function Home({ go, stats: s, user, version }) {
  const { data, error } = useResource("laporan", version);
  const next = levels.find((l) => l[1] > s.poin);
  return (
    <>
      <section className="k welcome row">
        <Hello />
        <div>
          <h1>Halo, {user.nama.split(" ")[0]}!</h1>
          <p>
            Ada fasilitas sekolah yang rusak hari ini?
            <br />
            Yuk, laporkan supaya segera diperbaiki.
          </p>
          <button className="dark" onClick={() => go("Buat")}>
            + Buat Laporan
          </button>
        </div>
      </section>
      <div className="stats">
        {[
          ["Total laporan", "laporan"],
          ["Sedang diproses", "diproses"],
          ["Selesai", "selesai"],
          ["Total poin", "poin"],
        ].map(([label, k]) => (
          <button
            key={k}
            className="k lift"
            onClick={() =>
              k === "poin"
                ? go("Pencapaian")
                : go("Laporan Saya", k === "laporan" ? "" : k)
            }
          >
            {label}
            <strong>{s[k]}</strong>
          </button>
        ))}
      </div>
      <section className="k todo">
        <h2>Butuh tindakanmu</h2>
        {data
          ?.filter((r) => r.minta_bukti || r.status === "selesai")
          .slice(0, 5)
          .map((r) => (
            <Task key={r.id} report={r} go={go} version={version} />
          ))}
      </section>
      <div className="row split">
        <section className="k">
          <h2>Laporan terbaru</h2>
          {!data ? (
            <Loading error={error} />
          ) : !data.length ? (
            <p>Belum ada laporan. Lonceng siap menemani laporan pertamamu.</p>
          ) : (
            data.slice(0, 4).map((r) => (
              <div key={r.id} className="line">
                <div>
                  <strong>{r.judul}</strong>
                  <br />
                  {number(r)} • {r.lokasi} • {date(r.dibuat)} • {r.dukungan}{" "}
                  dukungan
                </div>
                <div className="row">
                  <Status value={r.status} handling={r.penanganan} />
                  <button onClick={() => go("Detail", r.id)}>
                    Lihat detail
                  </button>
                </div>
              </div>
            ))
          )}
        </section>
        <button className="k lift score" onClick={() => go("Pencapaian")}>
          <span>{s.level}</span>
          <strong>{s.poin} poin</strong>
          <Meter percent={next ? (s.poin / next[1]) * 100 : 100} />
          {next
            ? next[1] - s.poin + " poin lagi menuju " + next[0]
            : "Level tertinggi tercapai"}
        </button>
      </div>
    </>
  );
}
function Profile({ stats: s, user, go, logout }) {
  return (
    <section className="k row profile">
      <strong>{user.nama[0]}</strong>
      <div>
        <h2>{user.nama}</h2>NIS {user.login} • {user.kelas}
        <p>
          {s.level} • {s.poin} poin
          <br />
          {s.laporan} laporan, {s.selesai} selesai
          <br />
          {s.badge.filter((b) => b.diperoleh).length} dari {s.badge.length}{" "}
          badge terbuka
        </p>
        <div className="row">
          <button className="gold" onClick={() => go("Pencapaian")}>
            Lihat achievement
          </button>
          <form action={logout}>
            <button>Logout</button>
          </form>
        </div>
      </div>
    </section>
  );
}
const scheduleLabels = {
  vendor_ditugaskan: "Teknisi eksternal ditugaskan",
  ditunda: "Penugasan ditunda",
  jadwal_diubah: "Jadwal penanganan diperbarui",
  terlambat: "Penanganan melewati estimasi",
  dilanjutkan: "Penanganan dilanjutkan",
};

function Notifications({ notices: { data, error }, go, run }) {
  const read = (n) => api("notifikasi/" + n.id, "PATCH");
  if (!data) return <Loading error={error} />;
  return (
    <>
      <div className="row between">
        <h2>Notifikasi</h2>
        <button
          disabled={!data.length}
          onClick={() =>
            run(async () => {
              for (const n of data) await read(n);
            })
          }
        >
          {data.length === 50 ? "Tandai 50 dibaca" : "Tandai semua dibaca"}
        </button>
      </div>
      {!data.length && <p>Semua notifikasi sudah dibaca.</p>}
      {data.map((n) => (
        <button
          className="k highlight"
          style={{ overflowWrap: "anywhere", whiteSpace: "normal", height: "auto" }}
          key={n.id}
          onClick={() =>
            run(
              () => read(n),
              () => {
                if (n.jenis === "laporan" || scheduleLabels[n.jenis]) go("Detail", n.laporan_id);
                if (n.jenis === "badge") go("Pencapaian");
              },
            )
          }
        >
          <strong>
            {scheduleLabels[n.jenis] || cap(n.jenis)} • {date(n.dibuat, true)}
          </strong>
          <br />
          {n.pesan}
          {scheduleLabels[n.jenis] && <><br /><strong>Lihat detail laporan →</strong></>}
        </button>
      ))}
    </>
  );
}
function Impact({ stats: s, version }) {
  const [page, set] = useState(1);
  const { data, error } = useResource("impact/poin?page=" + page, version);
  return (
    <>
      <h2>
        Level: {s.level}, {s.poin} poin
      </h2>
      <div className="stats levels">
        {levels.map(([name, min, jubah, aksesori, warna]) => (
          <div
            key={name}
            className={"k lift " + (name === s.level ? "highlight" : "")}
          >
            <Level jubah={jubah || "M0 0"} aksesori={aksesori} warna={warna} />
            <h3>{name}</h3>
            {min} poin
          </div>
        ))}
      </div>
      <h2>
        Koleksi badge {s.badge.filter((b) => b.diperoleh).length}/
        {s.badge.length}
      </h2>
      <div className="cards">
        {badges.map(([name, desc, icon]) => {
          const b = s.badge.find((x) => x.nama === name);
          return (
            b && (
              <section
                key={name}
                className={"k " + (b.diperoleh ? "highlight" : "locked")}
              >
                <Medal
                  ikon={
                    b.diperoleh ? icon : "M6 11h12v10H6zM8 11V8a4 4 0 0 1 8 0v3"
                  }
                />
                <h3>{name}</h3>
                {desc}
                <Meter percent={(100 * b.progres) / b.target} />
                {b.diperoleh ? "Terbuka" : b.progres + "/" + b.target}
              </section>
            )
          );
        })}
      </div>
      <div className="row split">
        <section className="k">
          <h2>Riwayat poin</h2>
          {!data ? (
            <Loading error={error} />
          ) : (
            <>
              {!data.length && "Belum ada riwayat."}
              {data.map((p) => (
                <div className="line" key={p.laporan_id + p.aktivitas}>
                  {date(p.dibuat)} · {cap(p.aktivitas)}{" "}
                  <strong>+{p.poin}</strong>
                </div>
              ))}
              <Pager rows={data} page={page} set={set} />
            </>
          )}
        </section>
        <section className="k">
          <h2>Cara dapat poin</h2>Laporan diverifikasi: +10
          <br />
          Mengirim bukti tambahan: +5
          <br />
          Memberikan ulasan: +5
          <br />
          Konfirmasi perbaikan berhasil: +5
          <p>Maksimal 25 poin per laporan, tiap aktivitas sekali.</p>
        </section>
      </div>
    </>
  );
}
