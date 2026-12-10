"use client"

import { Copy } from "lucide-react"
import { toast } from "sonner"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { VARIABLE_GROUPS } from "./variables"

function copy(text: string) {
  void navigator.clipboard?.writeText(text).then(() => toast.success("Nusxa olindi"))
}

function Code({ children }: { children: string }) {
  return <pre className="overflow-x-auto rounded-lg bg-muted p-3 font-mono text-xs leading-relaxed whitespace-pre">{children}</pre>
}

/** Chek muharriri qo‘llanmasi (to‘liq varianti: docs/receipt-editor.md). */
export function HelpSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-xl">
        <SheetHeader>
          <SheetTitle>Chek muharriri qo‘llanmasi</SheetTitle>
          <SheetDescription>O‘zgaruvchilar, shartlar, HTML/CSS va misollar.</SheetDescription>
        </SheetHeader>
        <div className="space-y-6 px-4 pb-8 text-sm">
          <section className="space-y-2">
            <h3 className="text-base font-semibold">Qanday ishlaydi</h3>
            <p>
              Chek bloklardan yig‘iladi (yoki “Kod” rejimida to‘liq HTML’dan). Natija qora-oq rasmga aylanadi va printerga yuboriladi: o‘rtadagi namuna — aynan
              printerdan chiqadigan chek. Shablon do‘kon uchun bitta, saqlangach barcha kassalarda ishlaydi.
            </p>
            <p className="text-muted-foreground">
              80 mm chek eni — 576 nuqta, 58 mm — 384 nuqta. O‘lchamlar 80 mm uchun yoziladi, 58 mm da avtomatik 75% ga kichrayadi.
            </p>
          </section>

          <section className="space-y-2">
            <h3 className="text-base font-semibold">O‘zgaruvchilar</h3>
            <p>Matn, QR, shtrix-kod, HTML bloklari va kod rejimida ishlaydi. Bosing — nusxa olinadi.</p>
            {VARIABLE_GROUPS.map((g) => (
              <div key={g.title} className="space-y-1">
                <div className="pt-2 text-xs font-medium text-muted-foreground">{g.title}</div>
                {g.items.map((v) => (
                  <button
                    key={v.code}
                    type="button"
                    onClick={() => copy(v.code)}
                    className="flex w-full items-center justify-between gap-3 rounded-lg px-2 py-1.5 text-left hover:bg-muted"
                  >
                    <code className="min-w-0 truncate font-mono text-xs text-primary">{v.code}</code>
                    <span className="flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground">
                      {v.label} <Copy className="size-3" />
                    </span>
                  </button>
                ))}
              </div>
            ))}
          </section>

          <section className="space-y-2">
            <h3 className="text-base font-semibold">Ro‘yxat ichidagi maydonlar</h3>
            <p>
              <code className="font-mono text-xs">{"{{#each items}}"}</code> ichida: index, name, sku, qty, unit, price, discount, total.{" "}
              <code className="font-mono text-xs">{"{{#each payments}}"}</code> ichida: method, cardType, amount, tendered, change, reference, isCash, isCard.
              Tashqaridagi qiymat: <code className="font-mono text-xs">{"{{../store.name}}"}</code>. Shuningdek @index, @first, @last.
            </p>
          </section>

          <section className="space-y-2">
            <h3 className="text-base font-semibold">Shartlar</h3>
            <Code>{`{{#if customer}}Xaridor: {{customer.name}}{{/if}}
{{#unless totals.discount}}Chegirma yo‘q{{/unless}}
{{#if flags.card}}Karta orqali{{else}}Naqd{{/if}}`}</Code>
            <p className="text-muted-foreground">flags: cash, card, customer, discount, change.</p>
          </section>

          <section className="space-y-2">
            <h3 className="text-base font-semibold">Yordamchilar</h3>
            <Code>{`{{qr store.website}}         QR-kod (chek enining 45%)
{{qr "https://t.me/dokon" 30}}  QR-kod, 30%
{{barcode receipt.no}}        Code 128 shtrix-kod
{{date "D MMMM YYYY, dddd"}}  10 dekabr 2026, Payshanba
{{upper store.name}}          KATTA HARFLAR
{{{raw}}}                     uch qavs — HTML sifatida qo‘yish`}</Code>
          </section>

          <section className="space-y-2">
            <h3 className="text-base font-semibold">HTML blok va CSS misoli</h3>
            <Code>{`<div class="promo">
  <b>AKSIYA!</b> Har 5-non bepul
</div>`}</Code>
            <Code>{`.promo { border: 3px solid #000; border-radius: 12px;
  padding: 8px; text-align: center; font-size: 26px; }
.rb-items .r-item-name { text-transform: uppercase; }
.r-total { border-top: 3px double #000; padding-top: 4px; }`}</Code>
            <p className="text-muted-foreground">
              Tayyor klasslar: .rc (butun chek), .rb va .rb-&lt;turi&gt; (har blok), .r-row, .r-l, .r-r, .r-item, .r-item-name, .r-total, .r-change, .r-table, .r-qr,
              .r-barcode, .r-caption.
            </p>
          </section>

          <section className="space-y-2">
            <h3 className="text-base font-semibold">Cheklovlar</h3>
            <ul className="list-disc space-y-1 pl-5">
              <li>Skriptlar (JavaScript) ishlamaydi va olib tashlanadi — xavfsizlik uchun.</li>
              <li>Internetdagi rasm va shriftlar yuklanmaydi. Rasmlarni “Logo / rasm” bloki orqali yuklang; shriftlar — kompyuterda bor bo‘lganlari.</li>
              <li>Rang yo‘q: hammasi qora yoki oq bo‘ladi. Matn va fonlar “Qoralik chegarasi”ga qarab qora yoki oq chiqadi; rasmlar doim nuqtali usulda chiqadi.</li>
              <li>Vaflo fiskal kassa emas. Soliq uchun fiskal chek fiskal modul (onlayn-NKM) orqali beriladi; “Fiskal ma’lumotlar” bo‘lagi faqat ularni ko‘rsatish uchun joy.</li>
            </ul>
          </section>
        </div>
      </SheetContent>
    </Sheet>
  )
}
