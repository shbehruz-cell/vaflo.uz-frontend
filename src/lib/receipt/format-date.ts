const WEEKDAYS = ["Yakshanba", "Dushanba", "Seshanba", "Chorshanba", "Payshanba", "Juma", "Shanba"]
const MONTHS = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"]

const parts = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Tashkent",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  weekday: "short",
  hourCycle: "h23",
})
const WD: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }

/**
 * Toshkent vaqtida formatlaydi. Belgilar: YYYY YY MMMM MM DD HH mm ss dddd.
 * Masalan "DD.MM.YYYY HH:mm" → 10.12.2026 16:21; "D MMMM, dddd" → 10 dekabr, Payshanba
 */
export function formatDate(iso: string | Date, fmt: string) {
  const p = Object.fromEntries(parts.formatToParts(new Date(iso)).map((x) => [x.type, x.value]))
  const map: Record<string, string> = {
    YYYY: p.year,
    YY: p.year.slice(2),
    MMMM: MONTHS[Number(p.month) - 1],
    MM: p.month,
    DD: p.day,
    D: String(Number(p.day)),
    HH: p.hour,
    mm: p.minute,
    ss: p.second,
    dddd: WEEKDAYS[WD[p.weekday] ?? 0],
  }
  return fmt.replace(/YYYY|YY|MMMM|MM|DD|D|HH|mm|ss|dddd/g, (t) => map[t] ?? t)
}
