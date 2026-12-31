import { useEffect, useState } from "react";

// WIB is UTC+7 year-round. The database decides actual eligibility.
const dayMs = 86400000;
const wibNow = () => Date.now() + 7 * 3600000;
const today = () => Math.floor(wibNow() / dayMs);

export function useAttendance(enabled = true) {
  const [day, setDay] = useState(today);
  const [refresh, reload] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    let timer;
    function schedule() {
      clearTimeout(timer);
      timer = setTimeout(update, dayMs - (wibNow() % dayMs));
    }
    function update() {
      setDay(today());
      reload((n) => n + 1);
      schedule();
    }
    schedule();
    window.addEventListener("focus", update);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("focus", update);
    };
  }, [enabled]);
  return { day, refresh };
}
