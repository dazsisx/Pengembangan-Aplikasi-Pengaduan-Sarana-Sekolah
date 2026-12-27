import { cookies } from "next/headers";
import { profile, sessionName } from "../auth/session";
import { LoginPage } from "../auth/LoginPage";
import { logout } from "../auth/actions";
import Workspace from "./Workspace";
import "@/styles/admin.css";

export default async function AdminPage() {
  const token = (await cookies()).get(sessionName("admin"))?.value;
  const user = token && (await profile(token, "admin").catch(() => null));
  if (!user) return <LoginPage role="admin" />;
  return <Workspace name={user.nama} logout={logout.bind(null, "admin")} />;
}
