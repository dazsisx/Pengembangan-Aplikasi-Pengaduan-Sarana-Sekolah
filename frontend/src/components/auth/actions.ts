"use server";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { api, sessionName, type Role } from "./session";

export async function login(role: Role, _previous: string, data: FormData) {
  const name = sessionName(role);
  const login = String(data.get("login") ?? "").trim();
  const password = data.get("password");
  if (!login || typeof password !== "string" || !password)
    return "Lengkapi semua kolom.";
  const unavailable =
    "Tidak dapat menghubungi layanan sekolah. Coba lagi nanti.";
  try {
    const res = await fetch(api + "/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ login, password }),
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    if (res.status === 401) return "Akun atau kata sandi salah.";
    if (!res.ok) return unavailable;
    const result = await res.json();
    if (result.role !== role)
      return "Akun ini tidak dapat digunakan di halaman ini.";
    if (typeof result.token !== "string" || !result.token) return unavailable;
    const secure = (await headers()).get("x-forwarded-proto") === "https";
    (await cookies()).set(name, result.token, {
      httpOnly: true,
      sameSite: "lax",
      secure,
      maxAge: 28800,
      path: "/",
    });
  } catch {
    return unavailable;
  }
  redirect(role === "admin" ? "/admin" : "/siswa");
}
export async function logout(role: Role) {
  (await cookies()).delete(sessionName(role));
  redirect(role === "admin" ? "/admin" : "/login");
}
