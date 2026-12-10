"use client"

import { AlignCenter, AlignLeft, AlignRight, Bold, Italic, Underline, Upload } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { Toggle } from "@/components/ui/toggle"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { Checkbox } from "@/components/ui/checkbox"
import { BLOCK_LABELS, META_LABELS, SHOW_IF_LABELS, type Align, type Block, type MetaField, type ShowIf } from "@/lib/receipt/template"
import { NumberField, Section, SelectField, SwitchField, TextField } from "./controls"

/** Rasmni chek eniga (576 nuqta) kichraytirib, kulrang PNG data URL qiladi — shablon yengil bo‘ladi. */
export async function imageFileToDataUrl(file: File, maxWidth = 576) {
  if (file.size > 5 * 1024 * 1024) throw new Error("Rasm 5 MB dan katta")
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const w = Math.min(maxWidth, img.naturalWidth)
    const h = Math.round((img.naturalHeight * w) / img.naturalWidth)
    const c = document.createElement("canvas")
    c.width = w
    c.height = h
    const ctx = c.getContext("2d")!
    ctx.fillStyle = "#fff"
    ctx.fillRect(0, 0, w, h)
    ctx.filter = "grayscale(1)"
    ctx.drawImage(img, 0, 0, w, h)
    return c.toDataURL("image/png")
  } finally {
    URL.revokeObjectURL(url)
  }
}

function pickImage(onPick: (dataUrl: string) => void) {
  const input = document.createElement("input")
  input.type = "file"
  input.accept = "image/png,image/jpeg,image/webp,image/svg+xml,image/gif"
  input.onchange = async () => {
    const f = input.files?.[0]
    if (!f) return
    try {
      onPick(await imageFileToDataUrl(f))
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Rasmni o‘qib bo‘lmadi")
    }
  }
  input.click()
}

const ALL_META: MetaField[] = ["receiptNo", "date", "time", "datetime", "cashier", "register", "customer", "customerPhone", "shift", "saleId"]

export function BlockProps({ block, onChange }: { block: Block; onChange: (b: Block) => void }) {
  const set = (patch: Partial<Block>) => onChange({ ...block, ...patch } as Block)
  return (
    <div className="space-y-5">
      <div>
        <div className="text-xs text-muted-foreground">Tanlangan blok</div>
        <div className="text-base font-semibold">{BLOCK_LABELS[block.type]}</div>
      </div>

      <Section title="Mazmun">
        <Content block={block} set={set} />
      </Section>

      <Section title="Ko‘rinish">
        <Field>
          <FieldLabel>Tekislash va uslub</FieldLabel>
          <div className="flex flex-wrap items-center gap-2">
            <ToggleGroup
              value={[block.align ?? "left"]}
              onValueChange={(v) => {
                const a = (v as string[])[0] as Align | undefined
                if (a) set({ align: a })
              }}
              variant="outline"
              aria-label="Tekislash"
            >
              <ToggleGroupItem value="left" aria-label="Chapga">
                <AlignLeft />
              </ToggleGroupItem>
              <ToggleGroupItem value="center" aria-label="Markazga">
                <AlignCenter />
              </ToggleGroupItem>
              <ToggleGroupItem value="right" aria-label="O‘ngga">
                <AlignRight />
              </ToggleGroupItem>
            </ToggleGroup>
            <Toggle variant="outline" pressed={!!block.bold} onPressedChange={(v) => set({ bold: v })} aria-label="Qalin">
              <Bold />
            </Toggle>
            <Toggle variant="outline" pressed={!!block.italic} onPressedChange={(v) => set({ italic: v })} aria-label="Kursiv">
              <Italic />
            </Toggle>
            <Toggle variant="outline" pressed={!!block.underline} onPressedChange={(v) => set({ underline: v })} aria-label="Tagiga chizilgan">
              <Underline />
            </Toggle>
          </div>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <NumberField label="Shrift" suffix="px" value={block.size} min={10} max={96} onChange={(v) => set({ size: v })} />
          <SelectField<ShowIf>
            label="Ko‘rsatish"
            value={block.showIf ?? "always"}
            onChange={(v) => set({ showIf: v })}
            options={(Object.keys(SHOW_IF_LABELS) as ShowIf[]).map((k) => ({ value: k, label: SHOW_IF_LABELS[k] }))}
          />
          <NumberField label="Yuqoridan" suffix="px" value={block.marginTop} min={0} max={200} onChange={(v) => set({ marginTop: v })} />
          <NumberField label="Pastdan" suffix="px" value={block.marginBottom} min={0} max={200} onChange={(v) => set({ marginBottom: v })} />
        </div>
        <SwitchField label="KATTA HARFLAR" checked={!!block.uppercase} onChange={(v) => set({ uppercase: v })} />
        <SwitchField label="Qora fonda oq matn" description="Sarlavha yoki aksiya uchun." checked={!!block.invert} onChange={(v) => set({ invert: v })} />
      </Section>
    </div>
  )
}

function Content({ block: b, set }: { block: Block; set: (p: Partial<Block>) => void }) {
  switch (b.type) {
    case "text":
      return (
        <TextField
          label="Matn"
          multiline
          rows={4}
          value={b.text}
          onChange={(text) => set({ text })}
          description="O‘zgaruvchilar ishlaydi, masalan {{store.phone}} yoki {{receipt.date}}."
        />
      )
    case "logo":
      return (
        <div className="space-y-3">
          {b.src ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={b.src} alt="Logo" className="max-h-32 rounded-lg border bg-white object-contain p-2" />
          ) : (
            <p className="text-sm text-muted-foreground">Rasm tanlanmagan. PNG yoki SVG, oq fonda qora logo eng yaxshi chiqadi.</p>
          )}
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => pickImage((src) => set({ src }))}>
              <Upload /> {b.src ? "Almashtirish" : "Rasm yuklash"}
            </Button>
            {b.src && (
              <Button variant="ghost" size="sm" onClick={() => set({ src: "" })}>
                Olib tashlash
              </Button>
            )}
          </div>
          <NumberField label="Eni" suffix="% chek enidan" value={b.width} min={5} max={100} onChange={(v) => set({ width: v ?? 60 })} />
        </div>
      )
    case "storeInfo":
      return (
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">Ma’lumotlarning o‘zi “Umumiy” bo‘limida kiritiladi.</p>
          <SwitchField label="Nomi" checked={b.showName} onChange={(v) => set({ showName: v })} />
          <SwitchField label="Manzil" checked={b.showAddress} onChange={(v) => set({ showAddress: v })} />
          <SwitchField label="Telefon" checked={b.showPhone} onChange={(v) => set({ showPhone: v })} />
          <SwitchField label="STIR" checked={b.showInn} onChange={(v) => set({ showInn: v })} />
          <SwitchField label="Sayt" checked={b.showWebsite} onChange={(v) => set({ showWebsite: v })} />
          <SwitchField label="Ijtimoiy tarmoqlar" checked={b.showSocial} onChange={(v) => set({ showSocial: v })} />
        </div>
      )
    case "meta":
      return (
        <div className="space-y-3">
          <SelectField
            label="Joylashuv"
            value={b.layout}
            onChange={(layout) => set({ layout })}
            options={[
              { value: "rows", label: "Ikki ustun (nomi — qiymati)" },
              { value: "center", label: "Bir qator (Nomi: qiymati)" },
            ]}
          />
          <div className="grid gap-2">
            {ALL_META.map((f) => {
              const on = b.fields.includes(f)
              return (
                <label key={f} className="flex min-h-8 items-center gap-2 text-sm">
                  <Checkbox
                    checked={on}
                    onCheckedChange={(v) => set({ fields: v ? ALL_META.filter((x) => x === f || b.fields.includes(x)) : b.fields.filter((x) => x !== f) })}
                  />
                  {META_LABELS[f]}
                </label>
              )
            })}
          </div>
        </div>
      )
    case "items":
      return (
        <div className="space-y-3">
          <SelectField
            label="Ko‘rinish"
            value={b.layout}
            onChange={(layout) => set({ layout })}
            options={[
              { value: "twoLine", label: "Ikki qator (nomi, ostida miqdor)" },
              { value: "oneLine", label: "Bir qator" },
              { value: "table", label: "Jadval" },
            ]}
          />
          <SwitchField label="Tartib raqami" checked={b.numbered} onChange={(v) => set({ numbered: v })} />
          <SwitchField label="Birlik (dona, kg)" checked={b.showUnit} onChange={(v) => set({ showUnit: v })} />
          <SwitchField label="Narxi (dona narxi)" checked={b.showUnitPrice} onChange={(v) => set({ showUnitPrice: v })} />
          <SwitchField label="Satr chegirmasi" checked={b.showDiscount} onChange={(v) => set({ showDiscount: v })} />
          <SwitchField label="Artikul (SKU)" checked={b.showSku} onChange={(v) => set({ showSku: v })} />
        </div>
      )
    case "totals":
      return (
        <div className="space-y-3">
          <TextField label="Jami yozuvi" value={b.totalLabel} onChange={(totalLabel) => set({ totalLabel })} />
          <NumberField label="Jami shrifti" suffix="px" value={b.totalSize} min={12} max={96} onChange={(v) => set({ totalSize: v ?? 30 })} />
          <SwitchField label="Oraliq summa" checked={b.showSubtotal} onChange={(v) => set({ showSubtotal: v })} />
          <SwitchField label="Chegirma" checked={b.showDiscount} onChange={(v) => set({ showDiscount: v })} />
          <SwitchField label="Mahsulotlar soni" checked={b.showItemCount} onChange={(v) => set({ showItemCount: v })} />
        </div>
      )
    case "payments":
      return (
        <div className="space-y-3">
          <SwitchField label="Karta turi (Uzcard, Humo…)" checked={b.showCardType} onChange={(v) => set({ showCardType: v })} />
          <SwitchField label="Naqdda berilgan summa" checked={b.showTendered} onChange={(v) => set({ showTendered: v })} />
          <SwitchField label="Qaytim" checked={b.showChange} onChange={(v) => set({ showChange: v })} />
          <SwitchField label="Terminal chek raqami" checked={b.showReference} onChange={(v) => set({ showReference: v })} />
        </div>
      )
    case "divider":
      return (
        <div className="grid grid-cols-2 gap-3">
          <SelectField
            label="Turi"
            value={b.style}
            onChange={(style) => set({ style })}
            options={[
              { value: "dashed", label: "Uzuq - - -" },
              { value: "solid", label: "Yaxlit ———" },
              { value: "dotted", label: "Nuqtali · · ·" },
              { value: "double", label: "Ikki chiziq ═" },
              { value: "stars", label: "Yulduzcha * * *" },
              { value: "equals", label: "Tenglik = = =" },
            ]}
          />
          <NumberField label="Qalinligi" suffix="px" value={b.thickness} min={1} max={10} onChange={(v) => set({ thickness: v ?? 2 })} />
        </div>
      )
    case "spacer":
      return <NumberField label="Balandligi" suffix="px" value={b.height} min={2} max={400} onChange={(v) => set({ height: v ?? 16 })} />
    case "qr":
      return (
        <div className="space-y-3">
          <TextField
            label="QR ichidagi ma’lumot"
            value={b.data}
            onChange={(data) => set({ data })}
            mono
            description="Havola, matn yoki o‘zgaruvchi: https://t.me/dokon, {{store.website}}, {{receipt.no}}."
          />
          <NumberField label="O‘lchami" suffix="% chek enidan" value={b.percent} min={15} max={100} onChange={(v) => set({ percent: v ?? 45 })} />
          <TextField label="Ostidagi yozuv" value={b.caption} onChange={(caption) => set({ caption })} />
        </div>
      )
    case "barcode":
      return (
        <div className="space-y-3">
          <TextField label="Shtrix-kod qiymati" value={b.data} onChange={(data) => set({ data })} mono description="Code 128. Masalan {{receipt.no}} — chekni skaner bilan topish uchun." />
          <NumberField label="Balandligi" suffix="px" value={b.height} min={20} max={200} onChange={(v) => set({ height: v ?? 60 })} />
          <SwitchField label="Ostida raqami" checked={b.showText} onChange={(v) => set({ showText: v })} />
        </div>
      )
    case "html":
      return (
        <TextField
          label="HTML"
          multiline
          mono
          rows={10}
          value={b.html}
          onChange={(html) => set({ html })}
          description="HTML, o‘zgaruvchilar, {{#each}}, {{#if}}. Uslublar uchun “Umumiy → Qo‘shimcha CSS”. Qo‘llanmada misollar bor."
        />
      )
  }
}
