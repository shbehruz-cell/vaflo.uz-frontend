/**
 * Kanvasni ESC/POS rastr buyrug‘iga (GS v 0) aylantiradi. Matn rasm sifatida bosiladi —
 * shuning uchun printerdagi kodlash jadvali (o‘zbek harflari, ‘ belgisi) muammo bo‘lmaydi
 * va chek Figma’dagi dizayn bilan bir xil chiqadi.
 */

const ESC = 0x1b
const GS = 0x1d

/** 203 dpi printerlarda bosiladigan eni (nuqtada) */
export const PRINT_DOTS: Record<58 | 80, number> = { 58: 384, 80: 576 }

export function canvasToRaster(canvas: HTMLCanvasElement, threshold = 160): Uint8Array {
  const ctx = canvas.getContext("2d")!
  const { width, height } = canvas
  const px = ctx.getImageData(0, 0, width, height).data
  const bytesPerRow = Math.ceil(width / 8)
  // Katta rasmni bo‘laklab yuboramiz: ba’zi printerlarning buferi kichik
  const BAND = 255
  const chunks: number[] = []
  for (let y0 = 0; y0 < height; y0 += BAND) {
    const h = Math.min(BAND, height - y0)
    chunks.push(GS, 0x76, 0x30, 0x00, bytesPerRow & 0xff, bytesPerRow >> 8, h & 0xff, h >> 8)
    for (let y = y0; y < y0 + h; y++) {
      for (let bx = 0; bx < bytesPerRow; bx++) {
        let b = 0
        for (let bit = 0; bit < 8; bit++) {
          const x = bx * 8 + bit
          if (x >= width) continue
          const i = (y * width + x) * 4
          const a = px[i + 3] / 255
          // Shaffof fon — oq
          const lum = (0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]) * a + 255 * (1 - a)
          if (lum < threshold) b |= 0x80 >> bit
        }
        chunks.push(b)
      }
    }
  }
  return Uint8Array.from(chunks)
}

export function buildJob(raster: Uint8Array, opts: { cut: boolean; openDrawer: boolean; copies: number }): Uint8Array {
  const init = [ESC, 0x40] // ESC @ — printerni boshlang‘ich holatga
  const drawer = opts.openDrawer ? [ESC, 0x70, 0x00, 0x19, 0xfa] : [] // ESC p 0 — pul qutisi
  const feedCut = opts.cut ? [GS, 0x56, 0x42, 0x00] : [ESC, 0x64, 0x04] // GS V B 0 — surib kesish / 4 qator surish
  const one = [...feedCut]
  const parts: number[] = [...init, ...drawer]
  const out: Uint8Array[] = [Uint8Array.from(parts)]
  for (let c = 0; c < Math.max(1, opts.copies); c++) {
    out.push(raster, Uint8Array.from(one))
  }
  const len = out.reduce((s, a) => s + a.length, 0)
  const res = new Uint8Array(len)
  let o = 0
  for (const a of out) {
    res.set(a, o)
    o += a.length
  }
  return res
}
