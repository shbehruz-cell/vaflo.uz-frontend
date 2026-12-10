/** Muharrirdagi "O‘zgaruvchilar" ro‘yxati (docs/receipt-editor.md bilan bir xil). */
export const VARIABLE_GROUPS: { title: string; items: { code: string; label: string }[] }[] = [
  {
    title: "Do‘kon",
    items: [
      { code: "{{store.name}}", label: "Do‘kon nomi" },
      { code: "{{store.address}}", label: "Manzil" },
      { code: "{{store.phone}}", label: "Telefon" },
      { code: "{{store.inn}}", label: "STIR (INN)" },
      { code: "{{store.website}}", label: "Sayt" },
      { code: "{{store.instagram}}", label: "Instagram" },
      { code: "{{store.telegram}}", label: "Telegram" },
    ],
  },
  {
    title: "Chek",
    items: [
      { code: "{{receipt.no}}", label: "Chek raqami" },
      { code: "{{receipt.date}}", label: "Sana (10.12.2026)" },
      { code: "{{receipt.time}}", label: "Vaqt (16:21)" },
      { code: "{{receipt.datetime}}", label: "Sana va vaqt (umumiy formatda)" },
      { code: "{{receipt.weekday}}", label: "Hafta kuni" },
      { code: '{{date "D MMMM YYYY, HH:mm"}}', label: "Istalgan formatdagi sana" },
      { code: "{{receipt.id}}", label: "Sotuv ID" },
      { code: "{{cashier.name}}", label: "Kassir" },
      { code: "{{register.name}}", label: "Kassa nomi" },
      { code: "{{customer.name}}", label: "Xaridor" },
      { code: "{{customer.phone}}", label: "Xaridor telefoni" },
    ],
  },
  {
    title: "Summalar",
    items: [
      { code: "{{totals.subtotal}}", label: "Oraliq summa" },
      { code: "{{totals.discount}}", label: "Chegirma" },
      { code: "{{totals.total}}", label: "Jami" },
      { code: "{{totals.paid}}", label: "To‘langan" },
      { code: "{{totals.change}}", label: "Qaytim" },
      { code: "{{totals.itemCount}}", label: "Mahsulot turlari soni" },
      { code: "{{totals.qtyTotal}}", label: "Umumiy miqdor" },
    ],
  },
  {
    title: "Ro‘yxatlar va shartlar",
    items: [
      { code: "{{#each items}}{{index}}. {{name}} {{qty}} × {{price}} = {{total}}{{/each}}", label: "Mahsulotlar" },
      { code: "{{#each payments}}{{method}}: {{amount}}{{/each}}", label: "To‘lovlar" },
      { code: "{{#if customer}}Xaridor: {{customer.name}}{{/if}}", label: "Shart" },
      { code: "{{#if flags.cash}}Naqd{{else}}Karta{{/if}}", label: "Shart va aks holda" },
      { code: "{{qr store.website}}", label: "QR-kod" },
      { code: "{{barcode receipt.no}}", label: "Shtrix-kod" },
      { code: "{{upper store.name}}", label: "KATTA harflar" },
    ],
  },
]
