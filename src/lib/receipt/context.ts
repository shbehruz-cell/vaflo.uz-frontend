import { formatMoney, formatQty, PAYMENT_LABELS, UNIT_LABELS } from "@/lib/format"
import { CARD_TYPE_LABELS } from "@/components/pos/card-brands"
import type { Receipt } from "@/components/pos/types"
import { formatDate } from "./format-date"
import type { ReceiptTemplate } from "./template"

/** Chek ma’lumotlari kengaytirilgan (shablon uchun ixtiyoriy maydonlar). */
export type ReceiptData = Omit<Receipt, "items"> & {
  customerPhone?: string | null
  shiftNo?: string | null
  items: (Receipt["items"][number] & { sku?: string | null; unit?: string | null })[]
}

const m = (v: string | number | null | undefined) => formatMoney(v, false)

/** Shablondagi barcha {{o‘zgaruvchilar}} manbai. Ro‘yxat: docs/receipt-editor.md */
export function buildContext(r: ReceiptData, t: ReceiptTemplate) {
  const change = r.payments.reduce((s, p) => s + Number(p.change ?? 0), 0)
  const paid = r.payments.reduce((s, p) => s + Number(p.method === "CASH" && p.tendered ? p.tendered : p.amount), 0)
  const qtyTotal = r.items.reduce((s, i) => s + Number(i.qty), 0)
  const hasCash = r.payments.some((p) => p.method === "CASH")
  const hasCard = r.payments.some((p) => p.method === "CARD")
  return {
    store: { ...t.store, name: t.store.name || r.storeName || "VAFLO.UZ" },
    receipt: {
      id: r.id,
      no: r.receiptNo,
      createdAt: r.createdAt,
      date: formatDate(r.createdAt, "DD.MM.YYYY"),
      time: formatDate(r.createdAt, "HH:mm"),
      datetime: formatDate(r.createdAt, t.dateFormat || "DD.MM.YYYY HH:mm"),
      weekday: formatDate(r.createdAt, "dddd"),
    },
    cashier: { name: r.cashierName ?? "" },
    register: { name: r.register?.name ?? "", code: r.register?.code ?? "" },
    customer: r.customerName ? { name: r.customerName, phone: r.customerPhone ?? "" } : null,
    shift: { no: r.shiftNo ?? "" },
    items: r.items.map((i, idx) => ({
      index: idx + 1,
      name: i.nameSnapshot,
      sku: i.sku ?? "",
      qty: formatQty(i.qty),
      unit: i.unit ? (UNIT_LABELS[i.unit] ?? i.unit) : "",
      price: m(i.unitPrice),
      discount: Number(i.discount) > 0 ? m(i.discount) : "",
      total: m(i.lineTotal),
    })),
    payments: r.payments.map((p) => ({
      method: PAYMENT_LABELS[p.method] ?? p.method,
      isCash: p.method === "CASH",
      isCard: p.method === "CARD",
      cardType: p.cardType ? (CARD_TYPE_LABELS[p.cardType] ?? p.cardType) : "",
      amount: m(p.amount),
      tendered: p.tendered ? m(p.tendered) : "",
      change: Number(p.change ?? 0) > 0 ? m(p.change) : "",
      reference: p.externalReference ?? "",
    })),
    totals: {
      subtotal: m(r.subtotal),
      discount: Number(r.discountTotal) > 0 ? m(r.discountTotal) : "",
      total: m(r.total),
      paid: m(paid),
      change: change > 0 ? m(change) : "",
      itemCount: r.items.length,
      qtyTotal: formatQty(qtyTotal),
    },
    flags: { cash: hasCash, card: hasCard, customer: !!r.customerName, discount: Number(r.discountTotal) > 0, change: change > 0 },
    now: { date: formatDate(new Date(), "DD.MM.YYYY"), time: formatDate(new Date(), "HH:mm") },
  }
}

export type ReceiptContext = ReturnType<typeof buildContext>
