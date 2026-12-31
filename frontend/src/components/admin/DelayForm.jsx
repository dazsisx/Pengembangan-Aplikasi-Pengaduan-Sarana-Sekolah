export function DelayForm({ formRef, plan }) {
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
        <input type="date" name="tanggal" required min={today} defaultValue={plan?.tanggal ?? ""} />
      </label>
    </form>
  );
}

export function readDelay(form) {
  const fields = new FormData(form);
  const alasan = fields.get("alasan").trim();
  if (!alasan) throw Error("Isi alasan penundaan.");
  return { jenis: "tunda", alasan, tanggal: fields.get("tanggal") };
}
