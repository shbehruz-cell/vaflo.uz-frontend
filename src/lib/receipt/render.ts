import { buildContext, type ReceiptData } from "./context"
import { templateToHtml } from "./html"
import { rasterizeHtml } from "./rasterize"
import type { ReceiptTemplate } from "./template"

/** Chek → qora-oq kanvas (printer eni nuqtalarda). */
export async function renderReceiptCanvas(r: ReceiptData, t: ReceiptTemplate, paperWidth: 58 | 80) {
  const { html, width } = templateToHtml(t, buildContext(r, t), paperWidth)
  return rasterizeHtml(html, width, { threshold: t.threshold, dither: t.dither })
}
