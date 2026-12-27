import { Suspense } from "react";
import AdminPage from "@/components/admin/AdminPage";
export const metadata = { title: "Admin | FaciLink" };
export default function Page() {
  return (
    <Suspense fallback={<p>Memeriksa sesi…</p>}>
      <AdminPage />
    </Suspense>
  );
}
