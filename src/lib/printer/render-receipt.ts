/**
 * Chekni kanvasga chizadi (termoprinter uchun qora-oq). Eni — printer nuqtalarida (58 mm → 384, 80 mm → 576).
 * Dizayn shu faylda: Figma’dagi maket shu yerga ko‘chiriladi.
 */
import { formatDateTime, formatMoney, formatQty, PAYMENT_LABELS } from "@/lib/format"
import { CARD_TYPE_LABELS } from "@/components/pos/card-brands"
import type { Receipt } from "@/components/pos/types"
import { PRINT_DOTS } from "./escpos"
import type { PrinterSettings } from "./settings"

type Weight = 400 | 700
interface Font {
  size: number
  weight?: Weight
}

const FAMILY = `"Arial", "Helvetica", sans-serif`

class Painter {
  y = 0
  readonly ctx: CanvasRenderingContext2D
  constructor(
    readonly canvas: HTMLCanvasElement,
    readonly width: number,
    readonly pad: number,
  ) {
    this.ctx = canvas.getContext("2d")!
  }
  private font(f: Font) {
    this.ctx.font = `${f.weight ?? 400} ${f.size}px ${FAMILY}`
  }
  private wrap(text: string, max: number, f: Font) {
    this.font(f)
    const words = text.split(/\s+/)
    const lines: string[] = []
    let cur = ""
    for (const w of words) {
      const next = cur ? `${cur} ${w}` : w
      if (this.ctx.measureText(next).width <= max || !cur) cur = next
      else {
        lines.push(cur)
        cur = w
      }
    }
    if (cur) lines.push(cur)
    return lines
  }
  gap(h: number) {
    this.y += h
  }
  text(text: string, f: Font, align: "left" | "center" | "right" = "left") {
    const inner = this.width - this.pad * 2
    for (const line of this.wrap(text, inner, f)) {
      this.font(f)
      this.ctx.textAlign = align
      const x = align === "left" ? this.pad : align === "right" ? this.width - this.pad : this.width / 2
      this.ctx.fillText(line, x, this.y + f.size)
      this.y += Math.round(f.size * 1.3)
    }
  }
  /** Chapda matn, o‘ngda summa. Chap matn uzun bo‘lsa — keyingi qatorga o‘raladi. */
  row(left: string, right: string, f: Font) {
    this.font(f)
    const rw = this.ctx.measureText(right).width
    const inner = this.width - this.pad * 2
    const lines = this.wrap(left, inner - rw - 12, f)
    lines.forEach((line, i) => {
      this.font(f)
      this.ctx.textAlign = "left"
      this.ctx.fillText(line, this.pad, this.y + f.size)
      if (i === lines.length - 1) {
        this.ctx.textAlign = "right"
        this.ctx.fillText(right, this.width - this.pad, this.y + f.size)
      }
      this.y += Math.round(f.size * 1.3)
    })
  }
  dashed() {
    const c = this.ctx
    c.save()
    c.strokeStyle = "#000"
    c.lineWidth = 2
    c.setLineDash([8, 6])
    c.beginPath()
    c.moveTo(this.pad, this.y + 8)
    c.lineTo(this.width - this.pad, this.y + 8)
    c.stroke()
    c.restore()
    this.y += 18
  }
}

/** Ikki marta chizamiz: avval balandlikni o‘lchash, keyin haqiqiy kanvasga. */
export function renderReceipt(r: Receipt, s: Pick<PrinterSettings, "paperWidth" | "headerText" | "footerText">) {
  const width = PRINT_DOTS[s.paperWidth]
  const draw = (p: Painter) => {
    const narrow = s.paperWidth === 58
    const base = narrow ? 20 : 24
    const small = narrow ? 18 : 21
    const ctx = p.ctx
    ctx.fillStyle = "#000"

    p.text(r.storeName ?? "VAFLO.UZ", { size: narrow ? 30 : 36, weight: 700 }, "center")
    for (const line of s.headerText.split("\n").map((l) => l.trim()).filter(Boolean)) p.text(line, { size: small }, "center")
    p.gap(6)
    p.text(`Chek № ${r.receiptNo}`, { size: small }, "center")
    p.text(formatDateTime(r.createdAt), { size: small }, "center")
    p.text(`Kassir: ${r.cashierName ?? "—"}`, { size: small }, "center")
    if (r.register) p.text(`Kassa: ${r.register.name}`, { size: small }, "center")
    if (r.customerName) p.text(`Xaridor: ${r.customerName}`, { size: small }, "center")
    p.dashed()

    for (const i of r.items) {
      p.text(i.nameSnapshot, { size: base, weight: 700 })
      const disc = Number(i.discount) > 0 ? ` (−${formatMoney(i.discount, false)})` : ""
      p.row(`${formatQty(i.qty)} × ${formatMoney(i.unitPrice, false)}${disc}`, formatMoney(i.lineTotal, false), { size: base })
      p.gap(4)
    }
    p.dashed()

    p.row("Oraliq summa", formatMoney(r.subtotal), { size: base })
    if (Number(r.discountTotal) > 0) p.row("Chegirma", `−${formatMoney(r.discountTotal)}`, { size: base })
    p.gap(4)
    p.row("JAMI", formatMoney(r.total), { size: narrow ? 28 : 34, weight: 700 })
    p.gap(4)
    for (const pay of r.payments) {
      const label = `${PAYMENT_LABELS[pay.method]}${pay.cardType ? ` (${CARD_TYPE_LABELS[pay.cardType] ?? pay.cardType})` : ""}`
      p.row(label, formatMoney(pay.method === "CASH" && pay.tendered ? pay.tendered : pay.amount), { size: base })
    }
    const change = r.payments.reduce((sum, x) => sum + Number(x.change ?? 0), 0)
    if (change > 0) p.row("Qaytim", formatMoney(change), { size: base, weight: 700 })

    if (s.footerText.trim()) {
      p.dashed()
      for (const line of s.footerText.split("\n").map((l) => l.trim()).filter(Boolean)) p.text(line, { size: small }, "center")
    }
    p.gap(8)
  }

  const pad = 4
  const measure = new Painter(document.createElement("canvas"), width, pad)
  measure.canvas.width = width
  measure.canvas.height = 1
  draw(measure)

  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = Math.ceil(measure.y)
  const p = new Painter(canvas, width, pad)
  p.ctx.fillStyle = "#fff"
  p.ctx.fillRect(0, 0, width, canvas.height)
  draw(p)
  return canvas
}
