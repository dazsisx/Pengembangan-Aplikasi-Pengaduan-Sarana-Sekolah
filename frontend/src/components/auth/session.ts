import "server-only";
export type Role = "admin" | "siswa";
export const api = process.env.API_URL || "http://127.0.0.1:4000";
export function sessionName(role: Role) {
  if (role !== "admin" && role !== "siswa")
    throw new Error("Peran tidak valid");
  return "facilink_" + role;
}
export async function profile(token: string, role: Role) {
  const res = await fetch(api + "/api/me", {
    headers: { Authorization: "Bearer " + token },
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  });
  if (res.status === 401 || res.status === 403) return null;
  if (!res.ok) throw new Error("Profil tidak tersedia");
  const user = await res.json();
  return user.role === role ? user : null;
}
