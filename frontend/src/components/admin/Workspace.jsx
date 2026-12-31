"use client";
import { Wordmark } from "../ui/Brand";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import { icon, groups, Bell } from "./Artwork";
import { useWibRefresh } from "../useWibRefresh";
import { code, useData, request, Loading, Pager } from "./ui";
import Dashboard from "./Dashboard";
import Reports, { Detail } from "./Reports";
import Manage from "./Manage";

const reminderLabels = {
  penanganan_besok: ["Jadwal penanganan besok", "#805400"],
  penanganan_hari_ini: ["Jadwal penanganan hari ini", "#ae4600"],
  melewati_estimasi: ["Penanganan melewati estimasi", "#b42318"],
};

function NoticeText({ notice: n }) {
  const reminder = reminderLabels[n.jenis];
  if (!reminder) return <>{n.jenis.replaceAll("_", " ")} · {n.judul}</>;
  const date = new Date(n.estimasi).toLocaleDateString("id-ID", {
    dateStyle: "long", timeZone: "Asia/Jakarta",
  });
  return (
    <>
      <strong style={{ color: reminder[1] }}>{reminder[0]}</strong>
      <br />
      {code(n)} · {n.judul} · Estimasi {date}
      <br />
      <small>{n.penanganan === "eksternal"
        ? "Teknisi eksternal · Konfirmasi progres perbaikan atau perbarui estimasi."
        : "Laporan masih ditunda. Tentukan petugas atau perbarui estimasi."}</small>
    </>
  );
}

function Notifications({ go, run, version }) {
  const [only, setOnly] = useState(false),
    [page, setPage] = useState(1);
  const { data, error } = useData(
    "admin/notifikasi?belum=" + only + "&page=" + page,
    version,
  );
  if (!data) return <Loading error={error} />;
  return (
    <div className="k">
      <div className="row">
        <button
          onClick={() => {
            setOnly(!only);
            setPage(1);
          }}
        >
          {only ? "Tampilkan semua" : "Hanya belum dibaca"}
        </button>
        <button
          disabled={!data.some((n) => !n.dibaca)}
          onClick={() =>
            run(async () => {
              for (const n of data)
                if (!n.dibaca)
                  await request("admin/notifikasi/" + n.id, "PATCH");
            })
          }
        >
          Tandai halaman ini dibaca
        </button>
      </div>
      {data.map((n) => (
        <button
          key={n.id}
          className="line"
          onClick={() =>
            n.dibaca
              ? go("Detail", n.laporan_id)
              : run(
                  () => request("admin/notifikasi/" + n.id, "PATCH"),
                  () => go("Detail", n.laporan_id),
                )
          }
        >
          <span style={{ fontWeight: n.dibaca ? 400 : 700 }}>
            <NoticeText notice={n} />
          </span>
          {n.estimasi && <strong>Lihat laporan</strong>}
        </button>
      ))}
      {!data.length && <p>Tidak ada notifikasi.</p>}
      <Pager rows={data} page={page} set={setPage} />
    </div>
  );
}
export default function Workspace({ name, logout }) {
  const [{ view, arg, key }, navigate] = useState({
    view: "Dashboard",
    key: 0,
  });
  const [menu, toggle] = useState(false),
    [notif, show] = useState(false),
    [message, tell] = useState(""),
    [busy, lock] = useState(false),
    [version, refresh] = useState(0),
    [admin, rename] = useState(name);
  const { refresh: tick } = useWibRefresh(true, 60000);
  const noticeVersion = [version, tick, notif].join("-");
  const unread = useData("admin/notifikasi?belum=true", noticeVersion).data;
  function go(view, arg) {
    navigate({ view, arg, key: key + 1 });
    toggle(false);
    show(false);
    tell("");
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  async function run(task, done) {
    if (busy) return;
    lock(true);
    tell("");
    try {
      await task();
      refresh((v) => v + 1);
      tell("Perubahan tersimpan.");
      done?.();
    } catch (e) {
      tell(e.message);
    } finally {
      lock(false);
    }
  }
  const props = { view, arg, go, run, version, admin, rename, logout };
  return (
    <div
      className="desk"
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          toggle(false);
          show(false);
        }
      }}
    >
      <aside className={menu ? "open" : ""}>
        <div className="brand">
          <Wordmark />
          <button
            className="mobileMenu"
            aria-label="Tutup menu"
            onClick={() => toggle(false)}
          >
            <X />
          </button>
        </div>
        {groups.map(([title, items]) => (
          <div key={title}>
            <small>{title}</small>
            {items.map((item) => (
              <button
                key={item}
                aria-pressed={(view === "Detail" ? "Laporan" : view) === item}
                onClick={() => go(item)}
              >
                <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden>
                  <path d={icon[item][0]} fill="var(--fill)" />
                  <path
                    d={icon[item][1]}
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill="none"
                  />
                </svg>
                {item}
              </button>
            ))}
          </div>
        ))}
        <form action={logout}>
          <button>Keluar</button>
        </form>
      </aside>
      {menu && (
        <button
          className="shade"
          aria-label="Tutup"
          onClick={() => toggle(false)}
        />
      )}
      <div className="body">
        <header>
          <div className="row">
            <button
              aria-label="Menu"
              className="mobileMenu"
              onClick={() => toggle(true)}
            >
              <Menu />
            </button>
            <h1>{view === "Detail" ? "Detail Laporan" : view}</h1>
          </div>
          <div className="row">
            <button
              className="notice"
              aria-label="Notifikasi"
              aria-expanded={notif}
              onClick={() => show(!notif)}
            >
              <Bell />
              <span>Notifikasi</span> (
              {unread ? unread.length + (unread.length === 30 ? "+" : "") : "…"}
              )
            </button>
            <button
              className="user"
              aria-label="Akun admin"
              onClick={() => go("Pengaturan", "Akun dan keamanan")}
            >
              <b>{admin[0]}</b>
              <span>{admin}</span>
            </button>
          </div>
        </header>
        {message && (
          <button className="toast" role="status" onClick={() => tell("")}>
            {message}
            <X size={16} />
          </button>
        )}
        <main inert={busy} aria-busy={busy}>
          {notif && <Notifications {...props} version={noticeVersion} />}
          {view === "Dashboard" ? (
            <Dashboard key={key} {...props} version={version + "-" + tick} />
          ) : view === "Detail" ? (
            <Detail key={key} {...props} />
          ) : ["Laporan", "Rekap Laporan", "Penugasan"].includes(view) ? (
            <Reports key={key} {...props} />
          ) : (
            <Manage key={key} {...props} />
          )}
        </main>
      </div>
    </div>
  );
}
