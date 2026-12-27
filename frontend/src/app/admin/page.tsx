import { LoginPage } from "@/components/auth/LoginPage";
export const metadata = { title: "Masuk admin | FaciLink" };
export default function Page() {
  return <LoginPage role="admin" />;
}
