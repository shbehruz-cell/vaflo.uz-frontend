import { newBlock, uid, type Block, type BlockType } from "@/lib/receipt/template"

/** "Blok qo‘shish" menyusidagi tayyor bo‘laklar (internetdagi chek namunalari asosida). */
export const PRESETS: { key: string; label: string; description: string; make: () => Block[] }[] = [
  {
    key: "fiscal",
    label: "Fiskal ma’lumotlar",
    description: "STIR, FM raqami, fiskal belgi va soliq QR-kodi uchun joy",
    make: () => [
      { ...newBlock("divider"), style: "dashed" } as Block,
      {
        id: uid(),
        type: "text",
        text: "STIR: {{store.inn}}\nFM №: UZ000000000000\nFiskal belgi: 000000000000",
        align: "left",
        size: 20,
      },
      { id: uid(), type: "qr", data: "https://ofd.soliq.uz/check?t=&r=&c=&s=", percent: 35, caption: "Chekni soliq.uz da tekshiring", align: "center" },
    ],
  },
  {
    key: "coupon",
    label: "Aksiya kuponi",
    description: "Qora fonda sarlavha va kupon shtrix-kodi",
    make: () => [
      { id: uid(), type: "text", text: "KEYINGI XARIDGA 10% CHEGIRMA", align: "center", bold: true, invert: true, marginTop: 8 },
      { id: uid(), type: "text", text: "Kuponni kassirga ko‘rsating. Muddati: 30 kun", align: "center", size: 20 },
      { id: uid(), type: "barcode", data: "C{{receipt.no}}", height: 60, showText: true, align: "center", marginBottom: 8 },
    ],
  },
  {
    key: "social",
    label: "Ijtimoiy tarmoqlar",
    description: "Telegram QR-kodi va Instagram manzili",
    make: () => [
      { id: uid(), type: "qr", data: "{{store.telegram}}", percent: 35, caption: "Telegram kanalimiz", align: "center", marginTop: 8 },
      { id: uid(), type: "text", text: "{{#if store.instagram}}Instagram: {{store.instagram}}{{/if}}", align: "center", size: 20 },
    ],
  },
  {
    key: "wifi",
    label: "Wi‑Fi paroli",
    description: "Kafe va do‘konlar uchun",
    make: () => [{ id: uid(), type: "text", text: "Wi‑Fi: VAFLO_GUEST\nParol: 12345678", align: "center", size: 20, marginTop: 6 }],
  },
  {
    key: "returns",
    label: "Qaytarish qoidasi",
    description: "Mahsulotni qaytarish shartlari",
    make: () => [
      {
        id: uid(),
        type: "text",
        text: "Mahsulotni 14 kun ichida chek bilan qaytarish mumkin. Oziq-ovqat mahsulotlari qaytarilmaydi.",
        align: "center",
        size: 18,
      },
    ],
  },
  {
    key: "feedback",
    label: "Fikr bildirish",
    description: "Xizmatni baholash uchun QR-kod",
    make: () => [{ id: uid(), type: "qr", data: "https://t.me/", percent: 30, caption: "Xizmatimizni baholang", align: "center" }],
  },
]

export const ADDABLE: BlockType[] = ["text", "logo", "storeInfo", "meta", "items", "totals", "payments", "divider", "spacer", "qr", "barcode", "html"]
