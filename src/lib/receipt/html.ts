import { barcodeSvg } from "./barcode"
import type { ReceiptContext } from "./context"
import { renderTemplateString } from "./engine"
import { escapeHtml } from "./escape"
import { qrSvg } from "./qr"
import { META_LABELS, type Block, type BlockStyle, type MetaField, type ReceiptTemplate } from "./template"

/** Printer eni nuqtalarda (203 dpi) */
export const DOTS: Record<58 | 80, number> = { 58: 384, 80: 576 }

/** Foydalanuvchi HTML’idan xavfli narsalarni olib tashlaydi (skript, hodisalar, iframe…). */
export function sanitizeHtml(html: string) {
  // on…= hodisalarini tahlildan oldin ham olib tashlaymiz (aks holda brauzer CSP ogohlantirishini chiqaradi)
  const pre = html.replace(/<script[\s\S]*?<\/script\s*>/gi, "").replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
  const doc = new DOMParser().parseFromString(`<body>${pre}</body>`, "text/html")
  doc.querySelectorAll("script,iframe,object,embed,link,meta,base,form,input,button,textarea,select,frame,frameset,audio,video").forEach((n) => n.remove())
  doc.querySelectorAll("*").forEach((el) => {
    for (const a of [...el.attributes]) {
      const v = a.value.trim().toLowerCase()
      if (a.name.startsWith("on") || ((a.name === "href" || a.name === "src" || a.name === "xlink:href") && v.startsWith("javascript:"))) el.removeAttribute(a.name)
    }
  })
  return doc.body.innerHTML
}

/** Matn ichidagi {{o‘zgaruvchi}}larni qo‘yadi, qolgan matnni HTML’dan tozalaydi, yangi qator → <br>. */
function textWithVars(text: string, ctx: ReceiptContext) {
  const src = text
    .split(/(\{\{[\s\S]*?\}\}\}?)/g)
    .map((part, i) => (i % 2 ? part : escapeHtml(part)))
    .join("")
  return renderTemplateString(src, ctx).replace(/\n/g, "<br>")
}

function visible(b: BlockStyle, ctx: ReceiptContext) {
  if (b.hidden) return false
  switch (b.showIf ?? "always") {
    case "always":
      return true
    case "cash":
      return ctx.flags.cash
    case "card":
      return ctx.flags.card
    case "customer":
      return ctx.flags.customer
    case "noCustomer":
      return !ctx.flags.customer
    case "discount":
      return ctx.flags.discount
    case "change":
      return ctx.flags.change
  }
}

const row = (l: string, r: string, cls = "") => `<div class="r-row ${cls}"><span class="r-l">${l}</span><span class="r-r">${r}</span></div>`

function metaValue(f: MetaField, ctx: ReceiptContext) {
  switch (f) {
    case "receiptNo":
      return ctx.receipt.no
    case "date":
      return ctx.receipt.date
    case "time":
      return ctx.receipt.time
    case "datetime":
      return ctx.receipt.datetime
    case "cashier":
      return ctx.cashier.name
    case "register":
      return ctx.register.name
    case "customer":
      return ctx.customer?.name ?? ""
    case "customerPhone":
      return ctx.customer?.phone ?? ""
    case "shift":
      return ctx.shift.no
    case "saleId":
      return ctx.receipt.id
  }
}

function blockBody(b: Block, ctx: ReceiptContext, k: number): string {
  const px = (n: number) => `${Math.round(n * k)}px`
  switch (b.type) {
    case "text":
      return textWithVars(b.text, ctx)
    case "logo":
      return b.src ? `<img src="${escapeHtml(b.src)}" alt="" style="width:${b.width}%;height:auto;display:inline-block">` : ""
    case "storeInfo": {
      const s = ctx.store
      const lines: string[] = []
      if (b.showName && s.name) lines.push(`<div class="r-store-name" style="font-size:${px(36)};font-weight:700">${escapeHtml(s.name)}</div>`)
      if (b.showAddress && s.address) lines.push(`<div>${escapeHtml(s.address)}</div>`)
      if (b.showPhone && s.phone) lines.push(`<div>Tel: ${escapeHtml(s.phone)}</div>`)
      if (b.showInn && s.inn) lines.push(`<div>STIR: ${escapeHtml(s.inn)}</div>`)
      if (b.showWebsite && s.website) lines.push(`<div>${escapeHtml(s.website)}</div>`)
      if (b.showSocial) {
        if (s.instagram) lines.push(`<div>Instagram: ${escapeHtml(s.instagram)}</div>`)
        if (s.telegram) lines.push(`<div>Telegram: ${escapeHtml(s.telegram)}</div>`)
      }
      return lines.join("")
    }
    case "meta":
      return b.fields
        .map((f) => [f, metaValue(f, ctx)] as const)
        .filter(([, v]) => v)
        .map(([f, v]) =>
          b.layout === "rows" ? row(escapeHtml(META_LABELS[f]), escapeHtml(String(v))) : `<div>${escapeHtml(META_LABELS[f])}: ${escapeHtml(String(v))}</div>`,
        )
        .join("")
    case "items": {
      const name = (i: ReceiptContext["items"][number]) =>
        `${b.numbered ? `${i.index}. ` : ""}${escapeHtml(i.name)}${b.showSku && i.sku ? ` <span class="r-sku">(${escapeHtml(i.sku)})</span>` : ""}`
      const qtyLine = (i: ReceiptContext["items"][number]) =>
        `${i.qty}${b.showUnit && i.unit ? ` ${escapeHtml(i.unit)}` : ""}${b.showUnitPrice ? ` × ${i.price}` : ""}${b.showDiscount && i.discount ? ` (−${i.discount})` : ""}`
      if (b.layout === "table") {
        const head = `<tr><th style="text-align:left">Nomi</th><th>Soni</th>${b.showUnitPrice ? "<th>Narx</th>" : ""}<th style="text-align:right">Summa</th></tr>`
        const rows = ctx.items
          .map(
            (i) =>
              `<tr><td style="text-align:left">${name(i)}</td><td>${i.qty}${b.showUnit && i.unit ? ` ${escapeHtml(i.unit)}` : ""}</td>${b.showUnitPrice ? `<td>${i.price}</td>` : ""}<td style="text-align:right">${i.total}${b.showDiscount && i.discount ? `<br><small>−${i.discount}</small>` : ""}</td></tr>`,
          )
          .join("")
        return `<table class="r-table">${head}${rows}</table>`
      }
      return ctx.items
        .map((i) =>
          b.layout === "oneLine"
            ? `<div class="r-item">${row(`${name(i)} <span class="r-muted">${qtyLine(i)}</span>`, i.total)}</div>`
            : `<div class="r-item"><div class="r-item-name" style="font-weight:700">${name(i)}</div>${row(qtyLine(i), i.total)}</div>`,
        )
        .join("")
    }
    case "totals": {
      const t = ctx.totals
      let s = ""
      if (b.showItemCount) s += row("Mahsulotlar soni", `${t.itemCount}`)
      if (b.showSubtotal) s += row("Oraliq summa", `${t.subtotal} so‘m`)
      if (b.showDiscount && t.discount) s += row("Chegirma", `−${t.discount} so‘m`)
      s += row(escapeHtml(b.totalLabel || "JAMI"), `${t.total} so‘m`, "r-total")
      return s.replace('class="r-row r-total"', `class="r-row r-total" style="font-size:${px(b.totalSize)};font-weight:700;margin-top:4px"`)
    }
    case "payments":
      return (
        ctx.payments
          .map((p) => {
            const label = `${p.method}${b.showCardType && p.cardType ? ` (${escapeHtml(p.cardType)})` : ""}`
            const amount = b.showTendered && p.isCash && p.tendered ? p.tendered : p.amount
            return row(label, `${amount} so‘m`) + (b.showReference && p.reference ? row("Terminal cheki", escapeHtml(p.reference)) : "")
          })
          .join("") + (b.showChange && ctx.totals.change ? row("Qaytim", `${ctx.totals.change} so‘m`, "r-change") : "")
      )
    case "divider": {
      const w = Math.max(1, b.thickness)
      if (b.style === "stars" || b.style === "equals")
        return `<div style="white-space:nowrap;overflow:hidden;letter-spacing:2px">${(b.style === "stars" ? "*" : "=").repeat(120)}</div>`
      if (b.style === "double") return `<div style="border-top:${w}px solid #000;border-bottom:${w}px solid #000;height:${w * 2}px;margin:6px 0"></div>`
      return `<div style="border-top:${w}px ${b.style} #000;margin:8px 0"></div>`
    }
    case "spacer":
      return `<div style="height:${Math.round(b.height * k)}px"></div>`
    case "qr": {
      const data = renderTemplateString(b.data, ctx).replace(/&amp;/g, "&")
      return qrSvg(data, b.percent) + (b.caption ? `<div class="r-caption">${textWithVars(b.caption, ctx)}</div>` : "")
    }
    case "barcode": {
      const data = renderTemplateString(b.data, ctx).replace(/&amp;/g, "&")
      return barcodeSvg(data, Math.round(b.height * k), b.showText)
    }
    case "html":
      return sanitizeHtml(renderTemplateString(b.html, ctx))
  }
}

function blockHtml(b: Block, ctx: ReceiptContext, k: number) {
  if (!visible(b, ctx)) return ""
  const st: string[] = []
  if (b.align) st.push(`text-align:${b.align}`)
  if (b.size) st.push(`font-size:${Math.round(b.size * k)}px`)
  if (b.bold) st.push("font-weight:700")
  if (b.italic) st.push("font-style:italic")
  if (b.underline) st.push("text-decoration:underline")
  if (b.uppercase) st.push("text-transform:uppercase")
  if (b.invert) st.push("background:#000;color:#fff;padding:4px 6px")
  if (b.marginTop) st.push(`margin-top:${b.marginTop}px`)
  if (b.marginBottom) st.push(`margin-bottom:${b.marginBottom}px`)
  const body = blockBody(b, ctx, k)
  if (!body) return ""
  return `<div class="rb rb-${b.type}" data-block="${b.id}" style="${st.join(";")}">${body}</div>`
}

const BASE_CSS = `
* { box-sizing: border-box; }
.rc { color: #000; background: #fff; overflow-wrap: anywhere; }
.rc img, .rc svg { max-width: 100%; }
.r-row { display: flex; justify-content: space-between; gap: 12px; align-items: baseline; }
.r-row .r-l { min-width: 0; text-align: left; }
.r-row .r-r { flex-shrink: 0; text-align: right; white-space: nowrap; }
.r-item + .r-item { margin-top: 4px; }
.r-table { width: 100%; border-collapse: collapse; }
.r-table th { border-bottom: 2px solid #000; font-weight: 700; padding: 2px 0; }
.r-table td { padding: 2px 0; vertical-align: top; text-align: center; }
.r-caption { font-size: 0.85em; }
.r-change { font-weight: 700; }
.r-barcode { display: inline-block; text-align: center; }
p { margin: 0; }
hr { border: 0; border-top: 2px dashed #000; margin: 8px 0; }
`

/** Shablon + chek → to‘liq HTML (bitta <div class="rc">). */
export function templateToHtml(t: ReceiptTemplate, ctx: ReceiptContext, paperWidth: 58 | 80) {
  const width = DOTS[paperWidth]
  const k = paperWidth === 58 ? 0.75 : 1
  const root = `width:${width}px;padding:0 ${t.padding}px;font-family:${t.fontFamily};font-size:${Math.round(t.fontSize * k)}px;line-height:${t.lineHeight}`
  let body: string
  let css: string
  if (t.mode === "code") {
    body = sanitizeHtml(renderTemplateString(t.code.html, ctx))
    css = t.code.css
  } else {
    body = t.blocks.map((b) => blockHtml(b, ctx, k)).join("")
    css = t.css
  }
  return { html: `<div class="rc" style="${root}"><style>${BASE_CSS}${css.replace(/<\/style/gi, "")}</style>${body}</div>`, width }
}
