"use client"

import { useEffect, useMemo, useState } from "react"
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Braces,
  Copy,
  Download,
  Eye,
  EyeOff,
  GripVertical,
  MoreHorizontal,
  Plus,
  Printer,
  RotateCcw,
  Save,
  Trash2,
  Upload,
} from "lucide-react"
import { toast } from "sonner"
import { PageHeader } from "@/components/app/page-header"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Spinner } from "@/components/ui/spinner"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { agentStatus } from "@/lib/printer/agent"
import { printReceipt, SAMPLE_RECEIPT } from "@/lib/printer/print"
import { getPrinterSettings } from "@/lib/printer/settings"
import type { ReceiptData } from "@/lib/receipt/context"
import { renderReceiptCanvas } from "@/lib/receipt/render"
import { BLOCK_LABELS, DEFAULT_TEMPLATE, FONT_OPTIONS, newBlock, normalizeTemplate, uid, type Block, type ReceiptTemplate } from "@/lib/receipt/template"
import { useSaveReceiptTemplate } from "@/lib/receipt/use-template"
import { cn } from "@/lib/utils"
import { BlockProps } from "./block-props"
import { NumberField, Section, SelectField, SwitchField, TextField } from "./controls"
import { HelpSheet } from "./help-sheet"
import { ADDABLE, PRESETS } from "./presets"

type Sample = "cash" | "card" | "noCustomer"

/** Segmentli tanlagich (to‘lov oynasidagi kabi) */
const SEG = "rounded-lg bg-muted p-0.5"
const SEG_ITEM = "h-8 px-3 text-muted-foreground aria-pressed:bg-card aria-pressed:text-foreground aria-pressed:shadow-xs dark:aria-pressed:bg-secondary"

const DIVIDER_LABELS: Record<string, string> = { dashed: "Uzuq", solid: "Yaxlit", dotted: "Nuqtali", double: "Ikki chiziq", stars: "Yulduzcha", equals: "Tenglik" }

function sampleFor(kind: Sample): ReceiptData {
  const base = { ...SAMPLE_RECEIPT, createdAt: new Date().toISOString() }
  if (kind === "card")
    return { ...base, payments: [{ id: "p", method: "CARD", amount: "70000", tendered: null, change: null, cardType: "UZCARD", externalReference: "004512" }] }
  if (kind === "noCustomer") return { ...base, customerName: null, customerPhone: null }
  return base
}

/** Blok ro‘yxatidagi qisqa tavsif */
function summary(b: Block) {
  switch (b.type) {
    case "text":
      return b.text.split("\n")[0]
    case "html":
      return b.html.replace(/<[^>]+>/g, " ").trim().slice(0, 40)
    case "qr":
    case "barcode":
      return b.data
    case "divider":
      return DIVIDER_LABELS[b.style] ?? b.style
    case "logo":
      return b.src ? "Rasm yuklangan" : "Rasm yo‘q"
    default:
      return ""
  }
}

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "application/json" }))
  const a = Object.assign(document.createElement("a"), { href: url, download: name })
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function ReceiptEditor({ initial }: { initial: ReceiptTemplate }) {
  const [tpl, setTpl] = useState<ReceiptTemplate>(initial)
  const [saved, setSaved] = useState(() => JSON.stringify(initial))
  const [selected, setSelected] = useState<string | null>(initial.blocks[0]?.id ?? null)
  const [paper, setPaper] = useState<58 | 80>(() => getPrinterSettings().paperWidth)
  const [sample, setSample] = useState<Sample>("cash")
  const [zoom, setZoom] = useState(1)
  const [preview, setPreview] = useState<{ url: string; w: number; h: number } | null>(null)
  const [renderError, setRenderError] = useState<string | null>(null)
  const [helpOpen, setHelpOpen] = useState(false)
  const [dragId, setDragId] = useState<string | null>(null)
  const [testing, setTesting] = useState(false)
  const save = useSaveReceiptTemplate()

  const dirty = JSON.stringify(tpl) !== saved
  const block = tpl.blocks.find((b) => b.id === selected) ?? null

  // Saqlanmagan o‘zgarishlar bilan sahifadan chiqishda ogohlantirish
  useEffect(() => {
    if (!dirty) return
    const h = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener("beforeunload", h)
    return () => window.removeEventListener("beforeunload", h)
  }, [dirty])

  // Namuna: printerga chiqadigan rasmning o‘zi (kechikish bilan, yozish paytida qotmasligi uchun)
  const data = useMemo(() => sampleFor(sample), [sample])
  useEffect(() => {
    let alive = true
    const t = setTimeout(() => {
      renderReceiptCanvas(data, tpl, paper)
        .then((c) => {
          if (!alive) return
          setPreview({ url: c.toDataURL(), w: c.width, h: c.height })
          setRenderError(null)
        })
        .catch((e) => alive && setRenderError(e instanceof Error ? e.message : "Chekni chizib bo‘lmadi"))
    }, 150)
    return () => {
      alive = false
      clearTimeout(t)
    }
  }, [tpl, paper, data])

  const patch = (p: Partial<ReceiptTemplate>) => setTpl((t) => ({ ...t, ...p }))
  const setBlocks = (fn: (b: Block[]) => Block[]) => setTpl((t) => ({ ...t, blocks: fn(t.blocks) }))
  const updateBlock = (b: Block) => setBlocks((bs) => bs.map((x) => (x.id === b.id ? b : x)))
  const insert = (items: Block[]) => {
    setBlocks((bs) => {
      const i = selected ? bs.findIndex((b) => b.id === selected) : -1
      const at = i >= 0 ? i + 1 : bs.length
      return [...bs.slice(0, at), ...items, ...bs.slice(at)]
    })
    // Oxirgisini tanlaymiz — keyingi qo‘shilgan blok shu guruhdan keyin tushadi
    setSelected(items[items.length - 1]?.id ?? null)
  }
  const move = (id: string, dir: -1 | 1) =>
    setBlocks((bs) => {
      const i = bs.findIndex((b) => b.id === id)
      const j = i + dir
      if (i < 0 || j < 0 || j >= bs.length) return bs
      const next = [...bs]
      ;[next[i], next[j]] = [next[j], next[i]]
      return next
    })
  const dropOn = (targetId: string) => {
    if (!dragId || dragId === targetId) return
    setBlocks((bs) => {
      const from = bs.findIndex((b) => b.id === dragId)
      const to = bs.findIndex((b) => b.id === targetId)
      const next = [...bs]
      const [it] = next.splice(from, 1)
      next.splice(to, 0, it)
      return next
    })
  }
  const remove = (id: string) => {
    const i = tpl.blocks.findIndex((b) => b.id === id)
    setBlocks((bs) => bs.filter((b) => b.id !== id))
    if (selected === id) setSelected(tpl.blocks[i + 1]?.id ?? tpl.blocks[i - 1]?.id ?? null)
  }

  const onSave = () =>
    save.mutate(tpl, {
      onSuccess: () => {
        setSaved(JSON.stringify(tpl))
        toast.success("Chek shabloni saqlandi")
      },
      onError: (e) => toast.error(e instanceof Error ? e.message : "Saqlab bo‘lmadi"),
    })

  const importJson = () => {
    const input = Object.assign(document.createElement("input"), { type: "file", accept: "application/json,.json" })
    input.onchange = async () => {
      const f = input.files?.[0]
      if (!f) return
      try {
        const t = normalizeTemplate(JSON.parse(await f.text()))
        setTpl(t)
        setSelected(t.blocks[0]?.id ?? null)
        toast.success("Shablon yuklandi. Saqlashni unutmang.")
      } catch {
        toast.error("Fayl chek shabloni emas")
      }
    }
    input.click()
  }

  const testPrint = async () => {
    setTesting(true)
    try {
      const s = getPrinterSettings()
      if (s.mode === "agent" && !(await agentStatus())) throw new Error("Vaflo Print bu kompyuterda ishlamayapti (Kassa → Printer)")
      await printReceipt(data, { ...s, paperWidth: paper }, tpl)
      if (s.mode === "agent") toast.success("Sinov cheki yuborildi")
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Chop etib bo‘lmadi")
    } finally {
      setTesting(false)
    }
  }

  const scale = (paper === 80 ? 360 / 576 : 260 / 384) * zoom

  return (
    <div className="flex flex-col gap-4 lg:h-[calc(100svh-6.5rem)] lg:min-h-0">
      <PageHeader
        title="Chek muharriri"
        description="Chek ko‘rinishini sozlang. O‘zgarishlar saqlangach, barcha kassalarda ishlaydi."
        actions={
          <>
            <Button variant="ghost" size="sm" onClick={() => setHelpOpen(true)}>
              <BookOpen /> <span className="hidden sm:inline">Qo‘llanma</span>
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger render={<Button variant="outline" size="icon-sm" aria-label="Boshqa amallar" />}>
                <MoreHorizontal />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-56">
                <DropdownMenuItem onClick={() => download("chek-shabloni.json", JSON.stringify(tpl, null, 2))}>
                  <Download /> Shablonni yuklab olish (JSON)
                </DropdownMenuItem>
                <DropdownMenuItem onClick={importJson}>
                  <Upload /> Shablonni fayldan yuklash
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => {
                    setTpl(normalizeTemplate(JSON.parse(saved)))
                    toast.message("O‘zgarishlar bekor qilindi")
                  }}
                  disabled={!dirty}
                >
                  <RotateCcw /> O‘zgarishlarni bekor qilish
                </DropdownMenuItem>
                <DropdownMenuItem
                  variant="destructive"
                  onClick={() => {
                    setTpl({ ...structuredClone(DEFAULT_TEMPLATE), store: tpl.store })
                    setSelected(DEFAULT_TEMPLATE.blocks[0].id)
                  }}
                >
                  <RotateCcw /> Standart shablonga qaytarish
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button variant="outline" size="sm" onClick={() => void testPrint()} disabled={testing}>
              {testing ? <Spinner /> : <Printer />} <span className="hidden sm:inline">Sinov cheki</span>
            </Button>
            <Button size="sm" onClick={onSave} disabled={!dirty || save.isPending}>
              {save.isPending ? <Spinner /> : <Save />} Saqlash
            </Button>
          </>
        }
      />

      <div className="grid gap-4 lg:min-h-0 lg:flex-1 lg:grid-cols-[300px_minmax(0,1fr)_320px]">
        {/* Chap panel: bloklar / umumiy / kod */}
        <aside className="flex min-h-0 flex-col rounded-2xl border bg-card">
          <Tabs defaultValue="blocks" className="flex min-h-0 flex-1 flex-col gap-0">
            <div className="border-b p-3">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="blocks">Bloklar</TabsTrigger>
                <TabsTrigger value="general">Umumiy</TabsTrigger>
                <TabsTrigger value="code">Kod</TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="blocks" className="flex min-h-0 flex-1 flex-col">
              {tpl.mode === "code" && (
                <div className="m-3 rounded-lg bg-amber-500/15 p-3 text-sm text-amber-700 dark:text-amber-300">
                  Hozir kod rejimi yoqilgan — chek “Kod” bo‘limidagi HTML’dan chiqadi.{" "}
                  <button type="button" className="font-medium underline underline-offset-4" onClick={() => patch({ mode: "blocks" })}>
                    Bloklarga qaytish
                  </button>
                </div>
              )}
              <div className="p-3 pb-0">
                <DropdownMenu>
                  <DropdownMenuTrigger render={<Button className="w-full" variant="outline" />}>
                    <Plus /> Blok qo‘shish
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start" className="max-h-[70svh] min-w-64 overflow-y-auto">
                    <DropdownMenuGroup>
                      <DropdownMenuLabel>Bloklar</DropdownMenuLabel>
                      {ADDABLE.map((t) => (
                        <DropdownMenuItem key={t} onClick={() => insert([newBlock(t)])}>
                          {BLOCK_LABELS[t]}
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuGroup>
                    <DropdownMenuSeparator />
                    <DropdownMenuGroup>
                      <DropdownMenuLabel>Tayyor bo‘laklar</DropdownMenuLabel>
                      {PRESETS.map((p) => (
                        <DropdownMenuItem key={p.key} onClick={() => insert(p.make())} className="flex-col items-start gap-0">
                          <span>{p.label}</span>
                          <span className="text-xs text-muted-foreground">{p.description}</span>
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
              <ol className="min-h-0 flex-1 space-y-1 overflow-y-auto p-3" aria-label="Chek bloklari">
                {tpl.blocks.map((b, i) => (
                  <li
                    key={b.id}
                    draggable
                    onDragStart={() => setDragId(b.id)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => dropOn(b.id)}
                    onDragEnd={() => setDragId(null)}
                    className={cn(
                      "group flex items-center gap-1 rounded-lg border border-transparent pr-1 transition-colors",
                      selected === b.id ? "border-primary/40 bg-accent" : "hover:bg-muted",
                      dragId === b.id && "opacity-50",
                      b.hidden && "opacity-60",
                    )}
                  >
                    <GripVertical className="ml-1 size-4 shrink-0 cursor-grab text-muted-foreground" aria-hidden />
                    <button type="button" onClick={() => setSelected(b.id)} className="min-h-10 min-w-0 flex-1 py-1.5 text-left">
                      <div className="truncate text-sm font-medium">{BLOCK_LABELS[b.type]}</div>
                      {summary(b) && <div className="truncate text-xs text-muted-foreground">{summary(b)}</div>}
                    </button>
                    {b.showIf && b.showIf !== "always" && <Badge variant="secondary">shart</Badge>}
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={b.hidden ? "Ko‘rsatish" : "Yashirish"}
                      onClick={() => updateBlock({ ...b, hidden: !b.hidden })}
                    >
                      {b.hidden ? <EyeOff /> : <Eye />}
                    </Button>
                    <DropdownMenu>
                      <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label={`${BLOCK_LABELS[b.type]} amallari`} />}>
                        <MoreHorizontal />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem disabled={i === 0} onClick={() => move(b.id, -1)}>
                          <ArrowUp /> Yuqoriga
                        </DropdownMenuItem>
                        <DropdownMenuItem disabled={i === tpl.blocks.length - 1} onClick={() => move(b.id, 1)}>
                          <ArrowDown /> Pastga
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => insert([{ ...structuredClone(b), id: uid() }])}>
                          <Copy /> Nusxa olish
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem variant="destructive" onClick={() => remove(b.id)}>
                          <Trash2 /> O‘chirish
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </li>
                ))}
              </ol>
            </TabsContent>

            <TabsContent value="general" className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4">
              <Section title="Do‘kon ma’lumotlari">
                <TextField label="Nomi" placeholder="Bo‘sh — tizimdagi nom" value={tpl.store.name} onChange={(name) => patch({ store: { ...tpl.store, name } })} />
                <TextField label="Manzil" value={tpl.store.address} onChange={(address) => patch({ store: { ...tpl.store, address } })} />
                <TextField label="Telefon" value={tpl.store.phone} onChange={(phone) => patch({ store: { ...tpl.store, phone } })} />
                <TextField label="STIR (INN)" value={tpl.store.inn} onChange={(inn) => patch({ store: { ...tpl.store, inn } })} />
                <TextField label="Sayt" placeholder="https://" value={tpl.store.website} onChange={(website) => patch({ store: { ...tpl.store, website } })} />
                <TextField label="Instagram" placeholder="@dokon" value={tpl.store.instagram} onChange={(instagram) => patch({ store: { ...tpl.store, instagram } })} />
                <TextField label="Telegram" placeholder="https://t.me/dokon" value={tpl.store.telegram} onChange={(telegram) => patch({ store: { ...tpl.store, telegram } })} />
              </Section>
              <Section title="Matn">
                <SelectField label="Shrift" value={tpl.fontFamily} onChange={(fontFamily) => patch({ fontFamily })} options={FONT_OPTIONS} />
                <div className="grid grid-cols-2 gap-3">
                  <NumberField label="O‘lcham" suffix="px" value={tpl.fontSize} min={12} max={48} onChange={(v) => patch({ fontSize: v ?? 24 })} />
                  <NumberField label="Qator oralig‘i" value={tpl.lineHeight} min={1} max={2.5} step={0.05} onChange={(v) => patch({ lineHeight: v ?? 1.3 })} />
                  <NumberField label="Chetdan" suffix="px" value={tpl.padding} min={0} max={60} onChange={(v) => patch({ padding: v ?? 0 })} />
                </div>
                <TextField
                  label="Sana formati"
                  mono
                  value={tpl.dateFormat}
                  onChange={(dateFormat) => patch({ dateFormat })}
                  description="DD.MM.YYYY HH:mm, D MMMM YYYY, dddd va h.k."
                />
              </Section>
              <Section title="Chop etish sifati">
                <NumberField label="Qoralik chegarasi" suffix="0–255" value={tpl.threshold} min={40} max={240} onChange={(v) => patch({ threshold: v ?? 160 })} />
                <SwitchField
                  label="Butun chek nuqtali usulda"
                  description="Rasmlar (logo, foto) har doim nuqtali chiqadi. Buni faqat fon va ramkalar kulrang bo‘lsa yoqing."
                  checked={tpl.dither}
                  onChange={(dither) => patch({ dither })}
                />
              </Section>
              <Section title="Qo‘shimcha CSS">
                <TextField
                  label="CSS (bloklar uchun)"
                  multiline
                  mono
                  rows={6}
                  placeholder={".rb-text { letter-spacing: 1px; }\n.promo { border: 2px solid #000; padding: 6px; }"}
                  value={tpl.css}
                  onChange={(css) => patch({ css })}
                  description="Har blokda .rb va .rb-<turi> klassi bor. Qo‘llanmaga qarang."
                />
              </Section>
            </TabsContent>

            <TabsContent value="code" className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
              <SwitchField
                label="Kod rejimi"
                description="Chek butunlay quyidagi HTML/CSS’dan chiqadi; bloklar ishlatilmaydi."
                checked={tpl.mode === "code"}
                onChange={(v) => patch({ mode: v ? "code" : "blocks" })}
              />
              <TextField label="HTML shablon" multiline mono rows={16} value={tpl.code.html} onChange={(html) => patch({ code: { ...tpl.code, html } })} />
              <TextField label="CSS" multiline mono rows={8} value={tpl.code.css} onChange={(css) => patch({ code: { ...tpl.code, css } })} />
              <Button variant="ghost" size="sm" onClick={() => setHelpOpen(true)}>
                <Braces /> O‘zgaruvchilar va misollar
              </Button>
            </TabsContent>
          </Tabs>
        </aside>

        {/* Markaz: chek */}
        <section className="flex min-h-[480px] min-w-0 flex-col rounded-2xl border bg-muted/50 lg:min-h-0" aria-label="Chek namunasi">
          <div className="flex flex-wrap items-center gap-2 border-b p-3">
            <ToggleGroup
              value={[String(paper)]}
              onValueChange={(v) => {
                const p = (v as string[])[0]
                if (p) setPaper(Number(p) as 58 | 80)
              }}
              className={SEG}
              aria-label="Qog‘oz eni"
            >
              <ToggleGroupItem value="80" className={SEG_ITEM}>80 mm</ToggleGroupItem>
              <ToggleGroupItem value="58" className={SEG_ITEM}>58 mm</ToggleGroupItem>
            </ToggleGroup>
            <ToggleGroup
              value={[sample]}
              onValueChange={(v) => {
                const s = (v as string[])[0] as Sample | undefined
                if (s) setSample(s)
              }}
              className={SEG}
              aria-label="Namuna sotuv"
            >
              <ToggleGroupItem value="cash" className={SEG_ITEM}>Naqd</ToggleGroupItem>
              <ToggleGroupItem value="card" className={SEG_ITEM}>Karta</ToggleGroupItem>
              <ToggleGroupItem value="noCustomer" className={SEG_ITEM}>Xaridorsiz</ToggleGroupItem>
            </ToggleGroup>
            <div className="ml-auto flex items-center gap-1">
              <Button variant="ghost" size="icon-sm" aria-label="Kichraytirish" onClick={() => setZoom((z) => Math.max(0.5, +(z - 0.25).toFixed(2)))}>
                −
              </Button>
              <span className="w-12 text-center text-xs tabular-nums text-muted-foreground">{Math.round(zoom * 100)}%</span>
              <Button variant="ghost" size="icon-sm" aria-label="Kattalashtirish" onClick={() => setZoom((z) => Math.min(2.5, +(z + 0.25).toFixed(2)))}>
                +
              </Button>
            </div>
          </div>
          <div className="flex min-h-0 flex-1 justify-center overflow-auto p-6">
            {renderError ? (
              <p className="max-w-sm text-sm text-destructive">{renderError}</p>
            ) : preview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={preview.url}
                alt="Chek namunasi"
                width={Math.round(preview.w * scale)}
                height={Math.round(preview.h * scale)}
                className="h-fit max-w-none border bg-white"
                style={{ imageRendering: zoom >= 1.5 ? "pixelated" : "auto" }}
              />
            ) : (
              <Spinner className="mt-10" />
            )}
          </div>
          <p className="border-t px-3 py-2 text-xs text-muted-foreground">Namuna printerga yuboriladigan rasmning o‘zi: qora-oq, {paper === 80 ? 576 : 384} nuqta eni.</p>
        </section>

        {/* O‘ng panel: tanlangan blok */}
        <aside className="min-h-0 overflow-y-auto rounded-2xl border bg-card p-4">
          {tpl.mode === "code" ? (
            <p className="text-sm text-muted-foreground">Kod rejimida chek HTML’dan chiqadi. Tahrirlash chap paneldagi “Kod” bo‘limida.</p>
          ) : block ? (
            <BlockProps block={block} onChange={updateBlock} />
          ) : (
            <p className="text-sm text-muted-foreground">Sozlash uchun chap tomondan blok tanlang yoki yangisini qo‘shing.</p>
          )}
        </aside>
      </div>

      <HelpSheet open={helpOpen} onOpenChange={setHelpOpen} />
    </div>
  )
}
