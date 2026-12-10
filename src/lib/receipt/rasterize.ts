/**
 * HTML chekni termoprinter rasmiga aylantiradi: SVG <foreignObject> → kanvas → qora-oq.
 * Ko‘rinish (muharrirdagi namuna) va chop etilgan chek bir xil rasmdan chiqadi.
 * Eslatma: tashqi rasm/shriftlar yuklanmaydi — rasmlar data: URL bo‘lishi kerak (muharrir buni o‘zi qiladi).
 */

function toXhtml(html: string) {
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, "text/html")
  const s = new XMLSerializer()
  return [...doc.body.childNodes].map((n) => s.serializeToString(n)).join("")
}

async function drawHtml(html: string, width: number, height: number) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><foreignObject x="0" y="0" width="${width}" height="${height}"><div xmlns="http://www.w3.org/1999/xhtml" style="margin:0;background:#fff">${toXhtml(html)}</div></foreignObject></svg>`
  const img = new Image()
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
  await img.decode()
  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!
  ctx.fillStyle = "#fff"
  ctx.fillRect(0, 0, width, height)
  ctx.drawImage(img, 0, 0)
  return { canvas, ctx }
}

/** Oxirgi qora qator (kontent balandligi) */
function contentBottom(ctx: CanvasRenderingContext2D, width: number, height: number) {
  const d = ctx.getImageData(0, 0, width, height).data
  for (let y = height - 1; y >= 0; y--) {
    const row = y * width * 4
    for (let x = 0; x < width; x++) if (d[row + x * 4] < 250) return y + 1
  }
  return 0
}

/** Kulrangni qora-oqqa: oddiy chegara yoki Floyd–Steinberg (rasmlar uchun). */
function binarize(ctx: CanvasRenderingContext2D, width: number, height: number, threshold: number, dither: boolean) {
  const img = ctx.getImageData(0, 0, width, height)
  const d = img.data
  const g = new Float32Array(width * height)
  for (let i = 0; i < g.length; i++) g[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const i = y * width + x
      const old = g[i]
      const v = old < threshold ? 0 : 255
      if (dither) {
        const err = old - v
        if (x + 1 < width) g[i + 1] += (err * 7) / 16
        if (y + 1 < height) {
          if (x > 0) g[i + width - 1] += (err * 3) / 16
          g[i + width] += (err * 5) / 16
          if (x + 1 < width) g[i + width + 1] += err / 16
        }
      }
      d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v
      d[i * 4 + 3] = 255
    }
  ctx.putImageData(img, 0, 0)
}

const HIDE_IMAGES = "<style>.rc img{visibility:hidden!important}</style>"
const ONLY_IMAGES = "<style>.rc *{visibility:hidden!important}.rc img{visibility:visible!important}</style>"

/**
 * Matn va chiziqlar — aniq chegara bilan, rasmlar (logo, foto) — nuqtali usulda (Floyd–Steinberg):
 * rangli yoki kulrang logo qora to‘rtburchak bo‘lib qolmaydi. Ikkalasi alohida chiziladi va birlashtiriladi.
 * `dither: true` — butun chek nuqtali usulda.
 */
export async function rasterizeHtml(html: string, width: number, opts: { threshold: number; dither: boolean; bottomPad?: number }) {
  let height = 3000
  let r = await drawHtml(html, width, height)
  let bottom = contentBottom(r.ctx, width, height)
  // Uzun chek — balandlikni oshirib qayta chizamiz
  while (bottom >= height - 2 && height < 30000) {
    height *= 2
    r = await drawHtml(html, width, height)
    bottom = contentBottom(r.ctx, width, height)
  }
  const out = document.createElement("canvas")
  out.width = width
  out.height = Math.max(1, bottom + (opts.bottomPad ?? 8))
  const octx = out.getContext("2d", { willReadFrequently: true })!
  octx.fillStyle = "#fff"
  octx.fillRect(0, 0, out.width, out.height)
  if (opts.dither || !/<img[\s>]/i.test(html)) {
    octx.drawImage(r.canvas, 0, 0)
    binarize(octx, out.width, out.height, opts.threshold, opts.dither)
    return out
  }
  const text = await drawHtml(HIDE_IMAGES + html, width, out.height)
  binarize(text.ctx, width, out.height, opts.threshold, false)
  const imgs = await drawHtml(ONLY_IMAGES + html, width, out.height)
  binarize(imgs.ctx, width, out.height, 128, true)
  // Birlashtirish: qaysi birida qora bo‘lsa — qora
  octx.drawImage(text.canvas, 0, 0)
  octx.globalCompositeOperation = "darken"
  octx.drawImage(imgs.canvas, 0, 0)
  octx.globalCompositeOperation = "source-over"
  return out
}
