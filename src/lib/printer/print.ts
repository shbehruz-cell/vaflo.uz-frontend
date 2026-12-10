import type { Receipt } from "@/components/pos/types"
import { agentPrintRaw } from "./agent"
import { buildJob, canvasToRaster } from "./escpos"
import { renderReceipt } from "./render-receipt"
import type { PrinterSettings } from "./settings"

/**
 * Chekni chop etadi. "agent" rejimida — yordamchi orqali oynasiz; "browser" rejimida — brauzer oynasi.
 * Xatoni chaqiruvchiga qaytaradi (toast ko‘rsatish uchun).
 */
export async function printReceipt(r: Receipt, s: PrinterSettings) {
  if (s.mode === "browser") {
    window.print()
    return
  }
  const canvas = renderReceipt(r, s)
  const hasCash = r.payments.some((p) => p.method === "CASH")
  const job = buildJob(canvasToRaster(canvas), { cut: s.cut, openDrawer: s.openDrawer && hasCash, copies: s.copies })
  await agentPrintRaw(job, s.printerName, `Chek ${r.receiptNo}`)
}

/** Sozlamalarni tekshirish uchun namuna chek */
export const SAMPLE_RECEIPT: Receipt = {
  id: "test",
  receiptNo: "TEST-0001",
  createdAt: new Date().toISOString(),
  storeName: "VAFLO.UZ",
  cashierName: "Sinov kassir",
  customerName: null,
  register: { name: "Kassa 1", code: "K1" },
  subtotal: "37000",
  discountTotal: "2000",
  total: "35000",
  items: [
    { id: "1", nameSnapshot: "Non (o‘zbek, tandir)", qty: "2", unitPrice: "4000", discount: "0", lineTotal: "8000" },
    { id: "2", nameSnapshot: "Sut 1 l", qty: "1", unitPrice: "14000", discount: "2000", lineTotal: "12000" },
    { id: "3", nameSnapshot: "Shakar", qty: "1.5", unitPrice: "10000", discount: "0", lineTotal: "15000" },
  ],
  payments: [{ id: "p", method: "CASH", amount: "35000", tendered: "50000", change: "15000" }],
}
