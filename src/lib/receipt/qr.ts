import qrcode from "qrcode-generator"

/** QR-kod SVG ko‘rinishida. `sizePct` — chek enidan foiz. UTF-8 (o‘zbek harflari) qo‘llab-quvvatlanadi. */
export function qrSvg(data: string, sizePct = 45) {
  if (!data) return ""
  const q = qrcode(0, "M")
  // Kutubxona har belgining pastki baytini oladi — UTF-8 baytlarini shunday "satr" qilib beramiz
  q.addData(Array.from(new TextEncoder().encode(data), (b) => String.fromCharCode(b)).join(""), "Byte")
  q.make()
  const n = q.getModuleCount()
  const m = 2 // oq hoshiya (modul)
  let d = ""
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c + m} ${r + m}h1v1h-1z`
  const s = n + m * 2
  return `<svg class="r-qr" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${s} ${s}" shape-rendering="crispEdges" style="width:${sizePct}%;height:auto;display:inline-block"><rect width="${s}" height="${s}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`
}
