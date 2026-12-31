import { useEffect, useState } from "react";

// WIB is UTC+7 year-round. The database decides the current day for stored records.
const dayMs = 86400000;
const wibNow = () => Date.now() + 7 * 3600000;
const today = () => Math.floor(wibNow() / dayMs);

export function useWibRefresh(enabled = true, pollMs = 0) {
  const [day, setDay] = useState(today);
  const [refresh, reload] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    let timer;
    function schedule() {
      clearTimeout(timer);
      const midnight = dayMs - (wibNow() % dayMs);
      timer = setTimeout(update, Math.min(pollMs || dayMs, midnight));
    }
    function update() {
      if (document.hidden) return;
      setDay(today());
      reload((n) => n + 1);
      schedule();
    }
    schedule();
    window.addEventListener("focus", update);
    document.addEventListener("visibilitychange", update);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("focus", update);
      document.removeEventListener("visibilitychange", update);
    };
  }, [enabled, pollMs]);
  return { day, refresh };
}
