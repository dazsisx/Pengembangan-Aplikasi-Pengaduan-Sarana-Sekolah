import { redirect } from "next/navigation";
import Link from "next/link";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { school } from "../landing/examples";
import { LoginForm } from "./LoginForm";
import { School } from "./School";
import { profile, sessionName, type Role } from "./session";
import { logout } from "./actions";
import "@/styles/auth.css";

async function Account({ role }: { role: Role }) {
  const token = (await cookies()).get(sessionName(role))?.value;
  if (token) {
    const user = await profile(token, role).catch(() => undefined);
    if (user && role === "siswa") redirect("/siswa");
    if (user !== null)
      return (
        <form className="authCard" action={logout.bind(null, role)}>
          {user ? (
            <>
              <h2>Halo, {user.nama}!</h2>
              <p>Kamu masuk sebagai {role}.</p>
            </>
          ) : (
            <p role="alert">
              Sesi belum bisa diperiksa. Muat ulang halaman atau keluar.
            </p>
          )}
          <button type="submit">Keluar</button>
        </form>
      );
  }
  return <LoginForm role={role} />;
}
export function LoginPage({ role }: { role: Role }) {
  const admin = role === "admin";
  return (
    <main className="auth" data-role={role}>
      <div className="authIntro">
        <div className="authBrand">
          <svg
            width="40"
            height="40"
            viewBox="0 0 40 40"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M20 4 C12 4 10 11 10 18 C10 26 6 28 6 30 H34 C34 28 30 26 30 18 C30 11 28 4 20 4 Z" />
            <circle cx="20" cy="34" r="4" />
          </svg>
          FaciLink
        </div>
        <div>
          <h1>
            {admin ? "Sekolah terurus," : "Lihat rusak?"}
            <br />
            <span>{admin ? "laporan beres." : "Laporkan di sini."}</span>
          </h1>
          <p>
            {admin
              ? "Ruang kerja admin untuk memeriksa laporan, mengatur perbaikan, dan mengelola sarana"
              : "Kirim laporan kerusakan dan pantau perbaikannya di"}{" "}
            {school}.
          </p>
        </div>
        <School />
      </div>
      <div className="authPanel">
        <Suspense fallback={<p>Memeriksa sesi…</p>}>
          <Account role={role} />
        </Suspense>
        <Link href="/">Kembali ke beranda</Link>
      </div>
    </main>
  );
}
