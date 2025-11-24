export function formatTime24(t?: string): string {
  if (!t) return "";
  const m = t.trim();
  if (/^\d{2}:\d{2}$/.test(m)) return m;
  const r = /^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)$/i.exec(m);
  if (r) {
    let h = parseInt(r[1], 10);
    const mm = r[2] || "00";
    const ap = r[3].toUpperCase();
    if (ap === "PM" && h !== 12) h += 12;
    if (ap === "AM" && h === 12) h = 0;
    return `${String(h).padStart(2, "0")}:${mm}`;
  }
  return m;
}
