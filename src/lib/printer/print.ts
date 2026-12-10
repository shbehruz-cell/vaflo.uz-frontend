import type { ReceiptData } from "@/lib/receipt/context"
import { renderReceiptCanvas } from "@/lib/receipt/render"
import type { ReceiptTemplate } from "@/lib/receipt/template"
import { agentPrintRaw } from "./agent"
import { buildJob, canvasToRaster } from "./escpos"
import type { PrinterSettings } from "./settings"

/** Brauzer orqali: tayyor chek rasmini qog‘oz eniga moslab chop etish oynasini ochadi. */
function browserPrint(canvas: HTMLCanvasElement, paperWidth: 58 | 80) {
  const root = document.createElement("div")
  root.id = "receipt-print-root"
  const style = document.createElement("style")
  style.textContent = `@page { size: ${paperWidth}mm auto; margin: 0; }
@media screen { #receipt-print-root { display: none; } }
@media print { body > *:not(#receipt-print-root) { display: none !important; } html, body { margin: 0 !important; padding: 0 !important; background: #fff; }
  #receipt-print-root img { width: ${paperWidth === 58 ? 48 : 72}mm; display: block; margin: 0 auto; image-rendering: pixelated; } }`
  const img = document.createElement("img")
  img.src = canvas.toDataURL("image/png")
  root.append(style, img)
  document.body.append(root)
  const cleanup = () => {
    root.remove()
    window.removeEventListener("afterprint", cleanup)
  }
  window.addEventListener("afterprint", cleanup)
  img.decode().finally(() => window.print())
}

/**
 * Chekni chop etadi. "agent" rejimida — Vaflo Print orqali oynasiz; "browser" — brauzer oynasi.
 * Xatoni chaqiruvchiga qaytaradi (toast ko‘rsatish uchun).
 */
export async function printReceipt(r: ReceiptData, s: PrinterSettings, t: ReceiptTemplate) {
  const canvas = await renderReceiptCanvas(r, t, s.paperWidth)
  if (s.mode === "browser") return browserPrint(canvas, s.paperWidth)
  const hasCash = r.payments.some((p) => p.method === "CASH")
  const job = buildJob(canvasToRaster(canvas, 128), { cut: s.cut, openDrawer: s.openDrawer && hasCash, copies: s.copies })
  await agentPrintRaw(job, s.printerName, `Chek ${r.receiptNo}`)
}

/** Muharrir va sinov uchun namuna chek */
export const SAMPLE_RECEIPT: ReceiptData = {
  id: "a1b2c3d4-0000-4000-8000-000000000001",
  receiptNo: "000124",
  createdAt: new Date().toISOString(),
  storeName: "VAFLO.UZ",
  cashierName: "Dilnoza Karimova",
  customerName: "Aziz Rahimov",
  customerPhone: "+998 90 123 45 67",
  register: { name: "Kassa 1", code: "K1" },
  subtotal: "73000",
  discountTotal: "3000",
  total: "70000",
  items: [
    { id: "1", nameSnapshot: "Non (o‘zbek, tandir)", qty: "2", unitPrice: "4000", discount: "0", lineTotal: "8000", sku: "NON-01", unit: "PIECE" },
    { id: "2", nameSnapshot: "Sut 1 l", qty: "1", unitPrice: "14000", discount: "2000", lineTotal: "12000", sku: "SUT-1L", unit: "PIECE" },
    { id: "3", nameSnapshot: "Shakar", qty: "1.5", unitPrice: "10000", discount: "0", lineTotal: "15000", sku: "SHK", unit: "KG" },
    { id: "4", nameSnapshot: "Choy “Ahmad” 100 g", qty: "1", unitPrice: "36000", discount: "1000", lineTotal: "35000", sku: "CHY-100", unit: "PIECE" },
  ],
  payments: [{ id: "p", method: "CASH", amount: "70000", tendered: "100000", change: "30000" }],
}
