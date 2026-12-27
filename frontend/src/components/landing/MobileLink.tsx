import { ArrowUpRight } from "lucide-react";

export const mobileUrl = process.env.NEXT_PUBLIC_MOBILE_URL?.trim() ?? "";

export function MobileLink() {
  return mobileUrl ? (
    <a className="btn mobileLink" href={mobileUrl}>
      Buka versi mobile <ArrowUpRight />
    </a>
  ) : (
    <div className="mobileLink">
      <button className="btn" disabled>
        Buka versi mobile
      </button>
      <small>Tautan belum tersedia</small>
    </div>
  );
}
