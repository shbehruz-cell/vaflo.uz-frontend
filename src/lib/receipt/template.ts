/**
 * Chek shabloni (chek muharriri). Shablon do‘kon sozlamalarida saqlanadi va barcha kassalarda bir xil ishlaydi.
 * Ikki rejim: "blocks" — vizual bloklar; "code" — to‘liq HTML/CSS shablon (docs/receipt-editor.md).
 */

export type Align = "left" | "center" | "right"
export type ShowIf = "always" | "cash" | "card" | "customer" | "discount" | "change" | "noCustomer"

export interface BlockStyle {
  align?: Align
  /** Shrift o‘lchami, px (80 mm chekda; 58 mm da avtomatik kichrayadi) */
  size?: number
  bold?: boolean
  italic?: boolean
  underline?: boolean
  uppercase?: boolean
  /** Oq matn qora fonda */
  invert?: boolean
  marginTop?: number
  marginBottom?: number
  showIf?: ShowIf
  hidden?: boolean
}

interface Base<T extends string> extends BlockStyle {
  id: string
  type: T
}

export type Block =
  | (Base<"text"> & { text: string })
  | (Base<"logo"> & { src: string; width: number })
  | (Base<"storeInfo"> & { showName: boolean; showAddress: boolean; showPhone: boolean; showInn: boolean; showWebsite: boolean; showSocial: boolean })
  | (Base<"meta"> & { layout: "rows" | "center"; fields: MetaField[] })
  | (Base<"items"> & {
      layout: "twoLine" | "oneLine" | "table"
      numbered: boolean
      showUnit: boolean
      showSku: boolean
      showDiscount: boolean
      showUnitPrice: boolean
    })
  | (Base<"totals"> & { showSubtotal: boolean; showDiscount: boolean; showItemCount: boolean; totalLabel: string; totalSize: number })
  | (Base<"payments"> & { showCardType: boolean; showTendered: boolean; showChange: boolean; showReference: boolean })
  | (Base<"divider"> & { style: "dashed" | "solid" | "double" | "dotted" | "stars" | "equals"; thickness: number })
  | (Base<"spacer"> & { height: number })
  | (Base<"qr"> & { data: string; percent: number; caption: string })
  | (Base<"barcode"> & { data: string; height: number; showText: boolean })
  | (Base<"html"> & { html: string })

export type BlockType = Block["type"]
export type MetaField = "receiptNo" | "date" | "time" | "datetime" | "cashier" | "register" | "customer" | "customerPhone" | "shift" | "saleId"

export interface StoreInfo {
  name: string
  address: string
  phone: string
  inn: string
  website: string
  instagram: string
  telegram: string
}

export interface ReceiptTemplate {
  version: 1
  mode: "blocks" | "code"
  fontFamily: string
  /** Asosiy shrift o‘lchami, px (80 mm chekda) */
  fontSize: number
  lineHeight: number
  /** Chek chetlaridan bo‘shliq, px */
  padding: number
  /** Butun chekni nuqtali (dither) usulda chiqarish. O‘chiq bo‘lsa ham rasmlar baribir nuqtali chiqadi. */
  dither: boolean
  /** Qora-oq chegarasi (0–255). Kattaroq — qoraroq. */
  threshold: number
  dateFormat: string
  store: StoreInfo
  blocks: Block[]
  /** "blocks" rejimida qo‘shimcha CSS (bloklarga `.rb-<turi>` klasslari orqali) */
  css: string
  /** "code" rejimi */
  code: { html: string; css: string }
}

export const FONT_OPTIONS = [
  { value: "Arial, Helvetica, sans-serif", label: "Arial" },
  { value: "Verdana, Geneva, sans-serif", label: "Verdana" },
  { value: "Tahoma, Geneva, sans-serif", label: "Tahoma" },
  { value: "'Segoe UI', Roboto, sans-serif", label: "Segoe UI" },
  { value: "'Times New Roman', Times, serif", label: "Times New Roman" },
  { value: "'Courier New', Courier, monospace", label: "Courier New" },
  { value: "Consolas, 'Lucida Console', monospace", label: "Consolas" },
]

export const META_LABELS: Record<MetaField, string> = {
  receiptNo: "Chek №",
  date: "Sana",
  time: "Vaqt",
  datetime: "Sana va vaqt",
  cashier: "Kassir",
  register: "Kassa",
  customer: "Xaridor",
  customerPhone: "Xaridor telefoni",
  shift: "Smena",
  saleId: "Sotuv ID",
}

export const SHOW_IF_LABELS: Record<ShowIf, string> = {
  always: "Doim",
  cash: "Naqd to‘lovda",
  card: "Karta to‘lovida",
  customer: "Xaridor tanlanganda",
  noCustomer: "Xaridor tanlanmaganda",
  discount: "Chegirma bo‘lsa",
  change: "Qaytim bo‘lsa",
}

export const BLOCK_LABELS: Record<BlockType, string> = {
  text: "Matn",
  logo: "Logo / rasm",
  storeInfo: "Do‘kon ma’lumotlari",
  meta: "Chek ma’lumotlari",
  items: "Mahsulotlar",
  totals: "Jami",
  payments: "To‘lovlar",
  divider: "Ajratgich chiziq",
  spacer: "Bo‘sh joy",
  qr: "QR-kod",
  barcode: "Shtrix-kod",
  html: "HTML blok",
}

export const uid = () => Math.random().toString(36).slice(2, 10)

export function newBlock(type: BlockType): Block {
  const id = uid()
  switch (type) {
    case "text":
      return { id, type, text: "Matn", align: "center" }
    case "logo":
      return { id, type, src: "", width: 60, align: "center" }
    case "storeInfo":
      return { id, type, align: "center", showName: true, showAddress: true, showPhone: true, showInn: true, showWebsite: false, showSocial: false }
    case "meta":
      return { id, type, layout: "rows", fields: ["receiptNo", "datetime", "cashier", "register", "customer"] }
    case "items":
      return { id, type, layout: "twoLine", numbered: false, showUnit: false, showSku: false, showDiscount: true, showUnitPrice: true }
    case "totals":
      return { id, type, showSubtotal: true, showDiscount: true, showItemCount: false, totalLabel: "JAMI", totalSize: 30 }
    case "payments":
      return { id, type, showCardType: true, showTendered: true, showChange: true, showReference: false }
    case "divider":
      return { id, type, style: "dashed", thickness: 2 }
    case "spacer":
      return { id, type, height: 16 }
    case "qr":
      return { id, type, data: "{{store.website}}", percent: 45, caption: "Bizni kuzating", align: "center" }
    case "barcode":
      return { id, type, data: "{{receipt.no}}", height: 60, showText: true, align: "center" }
    case "html":
      return { id, type, html: '<div class="promo">Keyingi xaridda <b>5%</b> chegirma!</div>' }
  }
}

export const DEFAULT_TEMPLATE: ReceiptTemplate = {
  version: 1,
  mode: "blocks",
  fontFamily: FONT_OPTIONS[0].value,
  fontSize: 24,
  lineHeight: 1.3,
  padding: 4,
  dither: false,
  threshold: 160,
  dateFormat: "DD.MM.YYYY HH:mm",
  store: { name: "", address: "", phone: "", inn: "", website: "", instagram: "", telegram: "" },
  blocks: [
    { id: "b1", type: "storeInfo", align: "center", showName: true, showAddress: true, showPhone: true, showInn: true, showWebsite: false, showSocial: false },
    { id: "b2", type: "divider", style: "dashed", thickness: 2 },
    { id: "b3", type: "meta", layout: "rows", fields: ["receiptNo", "datetime", "cashier", "register", "customer"], size: 21 },
    { id: "b4", type: "divider", style: "dashed", thickness: 2 },
    { id: "b5", type: "items", layout: "twoLine", numbered: false, showUnit: false, showSku: false, showDiscount: true, showUnitPrice: true },
    { id: "b6", type: "divider", style: "dashed", thickness: 2 },
    { id: "b7", type: "totals", showSubtotal: true, showDiscount: true, showItemCount: false, totalLabel: "JAMI", totalSize: 32 },
    { id: "b8", type: "payments", showCardType: true, showTendered: true, showChange: true, showReference: false },
    { id: "b9", type: "divider", style: "dashed", thickness: 2 },
    { id: "b10", type: "text", text: "Xaridingiz uchun rahmat!", align: "center", size: 21, marginBottom: 8 },
  ],
  css: "",
  code: {
    html: `<div class="center big bold">{{store.name}}</div>
{{#if store.address}}<div class="center">{{store.address}}</div>{{/if}}
<hr>
<div class="row"><span>Chek №</span><span>{{receipt.no}}</span></div>
<div class="row"><span>Sana</span><span>{{receipt.datetime}}</span></div>
<div class="row"><span>Kassir</span><span>{{cashier.name}}</span></div>
<hr>
{{#each items}}
<div class="bold">{{index}}. {{name}}</div>
<div class="row"><span>{{qty}} × {{price}}</span><span>{{total}}</span></div>
{{/each}}
<hr>
<div class="row big bold"><span>JAMI</span><span>{{totals.total}} so‘m</span></div>
{{#each payments}}<div class="row"><span>{{method}}</span><span>{{amount}}</span></div>{{/each}}
{{#if totals.change}}<div class="row"><span>Qaytim</span><span>{{totals.change}}</span></div>{{/if}}
<hr>
<div class="center">Xaridingiz uchun rahmat!</div>
{{qr store.website}}`,
    css: `.center { text-align: center; }
.big { font-size: 32px; }
.bold { font-weight: 700; }
.row { display: flex; justify-content: space-between; gap: 12px; }
hr { border: 0; border-top: 2px dashed #000; margin: 8px 0; }`,
  },
}

/** Saqlangan (eski yoki qisman) shablonni joriy ko‘rinishga keltiradi. */
export function normalizeTemplate(raw: unknown): ReceiptTemplate {
  if (!raw || typeof raw !== "object") return structuredClone(DEFAULT_TEMPLATE)
  const t = raw as Partial<ReceiptTemplate>
  return {
    ...structuredClone(DEFAULT_TEMPLATE),
    ...t,
    store: { ...DEFAULT_TEMPLATE.store, ...(t.store ?? {}) },
    code: { ...DEFAULT_TEMPLATE.code, ...(t.code ?? {}) },
    blocks: Array.isArray(t.blocks) ? t.blocks : structuredClone(DEFAULT_TEMPLATE.blocks),
    version: 1,
  }
}
