import DelayInfo from "../DelayInfo";

export function VendorInfo({ plan }) {
  if (!plan) return null;
  if (plan.jenis === "tunda") return (
    <div className="stack">
      <strong>Penugasan ditunda</strong>
      <DelayInfo delay={plan} />
      {plan.perubahan && <p>Alasan perubahan tanggal · {plan.perubahan}</p>}
    </div>
  );
  return (
    <div className="stack" style={{ overflowWrap: "anywhere" }}>
      <strong>Teknisi eksternal · {plan.nama}</strong>
      <span>Kontak · {plan.kontak}</span>
      <span>Estimasi perbaikan · {plan.tanggal.split("-").reverse().join("/")}</span>
      {plan.biaya != null && <span>Estimasi biaya · Rp{plan.biaya.toLocaleString("id-ID")}</span>}
      {plan.catatan && <span>Catatan internal · {plan.catatan}</span>}
    </div>
  );
}

export function VendorForm({ formRef, plan = {} }) {
  return (
    <form ref={formRef} className="stack" onSubmit={(e) => e.preventDefault()}>
      <small>Rincian vendor hanya terlihat oleh admin.</small>
      <label>Nama teknisi atau vendor
        <input name="nama" required maxLength={120} defaultValue={plan.nama} />
      </label>
      <label>Nomor kontak
        <input name="kontak" type="tel" required maxLength={32} defaultValue={plan.kontak} />
      </label>
      <label>Estimasi tanggal perbaikan
        <input name="tanggal" type="date" required defaultValue={plan.tanggal} />
      </label>
      <label>Estimasi biaya dalam rupiah (opsional)
        <input name="biaya" type="number" min="0" max={Number.MAX_SAFE_INTEGER} defaultValue={plan.biaya ?? ""} />
      </label>
      <label>Catatan vendor (opsional)
        <textarea name="catatan" maxLength={1000} defaultValue={plan.catatan} />
      </label>
    </form>
  );
}

export function readVendor(form) {
  const data = Object.fromEntries(new FormData(form));
  if (!data.nama.trim()) throw Error("Isi nama teknisi atau vendor.");
  if (!/^\+?[0-9 ()-]+$/.test(data.kontak.trim()) || data.kontak.replace(/\D/g, "").length < 6)
    throw Error("Periksa nomor kontak teknisi.");
  return { ...data, jenis: "eksternal", biaya: data.biaya ? Number(data.biaya) : null, catatan: data.catatan.trim() };
}
