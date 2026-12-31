import { useState } from "react";

export function DelayForm({ formRef, plan }) {
  const [tanggal, setTanggal] = useState(plan?.tanggal ?? "");
  const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" }).format(new Date());
  return (
    <form ref={formRef} className="stack" onSubmit={(e) => e.preventDefault()}>
      <small>Siswa dapat melihat alasan dan tanggal ini. Hindari data pribadi atau catatan internal.</small>
      <label>
        Alasan penundaan
        <textarea
          name="alasan"
          required
          maxLength={500}
          defaultValue={plan?.alasan ?? ""}
          placeholder="Contoh: Suku cadang sedang dipesan."
        />
      </label>
      <label>
        Estimasi tanggal penanganan
        <input type="date" name="tanggal" required min={today} value={tanggal} onChange={(e) => setTanggal(e.target.value)} />
      </label>
      {plan?.tanggal && tanggal !== plan.tanggal && (
        <label>
          Alasan perubahan tanggal
          <textarea name="perubahan" required maxLength={500}
            placeholder="Contoh: Teknisi baru tersedia minggu depan." />
        </label>
      )}
    </form>
  );
}

export function readDelay(form) {
  const fields = new FormData(form);
  const alasan = fields.get("alasan").trim();
  if (!alasan) throw Error("Isi alasan penundaan.");
  const perubahan = fields.get("perubahan")?.trim();
  if (fields.has("perubahan") && !perubahan)
    throw Error("Isi alasan perubahan tanggal estimasi.");
  return { jenis: "tunda", alasan, tanggal: fields.get("tanggal"), perubahan };
}
