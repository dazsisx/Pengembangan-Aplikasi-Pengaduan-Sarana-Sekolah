import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { sessionName, profile } from "../auth/session";
import { logout } from "../auth/actions";
import Portal from "./Portal";
import "@/styles/student.css";

export default async function StudentPage() {
  const token = (await cookies()).get(sessionName("siswa"))?.value;
  if (!token) redirect("/login");
  const user = await profile(token, "siswa").catch(() => undefined);
  if (user === undefined)
    return <p role="alert">Server belum bisa dihubungi. Muat ulang halaman.</p>;
  if (!user) redirect("/login");
  return <Portal user={user} logout={logout.bind(null, "siswa")} />;
}
