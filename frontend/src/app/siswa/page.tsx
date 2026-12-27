import { Suspense } from "react";
import StudentPage from "@/components/student/StudentPage";
export const metadata = { title: "Siswa | FaciLink" };
export default function Page() {
  return (
    <Suspense fallback={<p>Memeriksa sesi…</p>}>
      <StudentPage />
    </Suspense>
  );
}
