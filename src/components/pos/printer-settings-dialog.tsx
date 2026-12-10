"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { CircleCheck, CircleAlert, Download, Printer, ReceiptText, RefreshCw } from "lucide-react"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldContent, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import { NativeSelect } from "@/components/reports/native-select"
import { withBase } from "@/lib/base-path"
import { agentStatus, type AgentStatus } from "@/lib/printer/agent"
import { printReceipt, SAMPLE_RECEIPT } from "@/lib/printer/print"
import { renderReceiptCanvas } from "@/lib/receipt/render"
import { DEFAULT_TEMPLATE } from "@/lib/receipt/template"
import { useReceiptTemplate } from "@/lib/receipt/use-template"
import { useAuth } from "@/lib/auth"
import { savePrinterSettings, usePrinterSettings, type PaperWidth } from "@/lib/printer/settings"

/** Kassa kompyuteri uchun o‘rnatuvchi (.cmd): yordamchini yuklab oladi va Windows ishga tushganda yoqiladi. */
function installerScript(origin: string, scriptUrl: string) {
  return [
    "@echo off",
    "chcp 65001 >nul",
    "echo Vaflo Print o'rnatilmoqda...",
    'set "DIR=%LOCALAPPDATA%\\VafloPrint"',
    'if not exist "%DIR%" mkdir "%DIR%"',
    `powershell -NoProfile -ExecutionPolicy Bypass -Command "[Net.ServicePointManager]::SecurityProtocol='Tls12'; Invoke-WebRequest -UseBasicParsing '${scriptUrl}' -OutFile \\"$env:LOCALAPPDATA\\VafloPrint\\vaflo-print.ps1\\""`,
    'if not exist "%DIR%\\vaflo-print.ps1" (echo Yuklab bo\'lmadi. Internetni tekshiring. & pause & exit /b 1)',
    'set "VBS=%APPDATA%\\Microsoft\\Windows\\Start Menu\\Programs\\Startup\\VafloPrint.vbs"',
    `> "%VBS%" echo CreateObject("Wscript.Shell").Run "powershell -NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File ""%DIR%\\vaflo-print.ps1"" -Origins ""${origin}""", 0, False`,
    'wscript "%VBS%"',
    "echo.",
    "echo Tayyor! Vaflo Print ishga tushdi va kompyuter yoqilganda avtomatik ishlaydi.",
    "echo Endi saytga qayting va \"Tekshirish\" tugmasini bosing.",
    "pause",
    "",
  ].join("\r\n")
}

function downloadInstaller() {
  const origin = window.location.origin
  const body = installerScript(origin, `${origin}${withBase("/print-agent/vaflo-print.ps1")}`)
  const url = URL.createObjectURL(new Blob([body], { type: "application/octet-stream" }))
  const a = document.createElement("a")
  a.href = url
  a.download = "vaflo-print-install.cmd"
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function PrinterSettingsDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const s = usePrinterSettings()
  const [agent, setAgent] = useState<AgentStatus | null | undefined>(undefined)
  const [checking, setChecking] = useState(false)
  const [testing, setTesting] = useState(false)

  const check = async () => {
    setChecking(true)
    setAgent(await agentStatus())
    setChecking(false)
  }
  useEffect(() => {
    if (!open) return
    let alive = true
    void agentStatus().then((a) => alive && setAgent(a))
    return () => {
      alive = false
    }
  }, [open])

  // Yordamchi topilsa va printer tanlanmagan bo‘lsa — Xprinter’ni (yoki standart printerni) tanlaymiz
  useEffect(() => {
    if (!agent || s.printerName) return
    const xp = agent.printers.find((p) => /xprinter|xp-?\d/i.test(p))
    const pick = xp ?? agent.defaultPrinter
    if (pick) savePrinterSettings({ printerName: pick, paperWidth: /58/.test(pick) ? 58 : s.paperWidth })
  }, [agent, s.printerName, s.paperWidth])

  const template = useReceiptTemplate()
  const tpl = template.data ?? DEFAULT_TEMPLATE
  const { isOwner } = useAuth()
  const [preview, setPreview] = useState<string | null>(null)
  useEffect(() => {
    if (!open) return
    let alive = true
    renderReceiptCanvas(SAMPLE_RECEIPT, tpl, s.paperWidth)
      .then((c) => alive && setPreview(c.toDataURL()))
      .catch(() => alive && setPreview(null))
    return () => {
      alive = false
    }
  }, [open, tpl, s.paperWidth])

  const test = async () => {
    setTesting(true)
    try {
      await printReceipt({ ...SAMPLE_RECEIPT, createdAt: new Date().toISOString() }, s, tpl)
      if (s.mode === "agent") toast.success("Sinov cheki yuborildi")
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Chop etib bo‘lmadi")
    } finally {
      setTesting(false)
    }
  }

  const printers = agent?.printers ?? []
  const printerOptions = [
    { value: "", label: agent?.defaultPrinter ? `Standart (${agent.defaultPrinter})` : "Standart printer" },
    ...printers.map((p) => ({ value: p, label: p })),
    ...(s.printerName && !printers.includes(s.printerName) ? [{ value: s.printerName, label: s.printerName }] : []),
  ]

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Chek printeri</DialogTitle>
          <DialogDescription>Sozlamalar shu kompyuterning o‘zida saqlanadi — har bir kassada alohida sozlang.</DialogDescription>
        </DialogHeader>

        <div className="grid gap-6 sm:grid-cols-[minmax(0,1fr)_auto]">
          <FieldGroup>
            <Field>
              <FieldLabel>Chop etish usuli</FieldLabel>
              <NativeSelect
                value={s.mode}
                onChange={(e) => savePrinterSettings({ mode: e.target.value as "agent" | "browser" })}
                options={[
                  { value: "agent", label: "Vaflo Print orqali (oynasiz, tavsiya etiladi)" },
                  { value: "browser", label: "Brauzer orqali (chop etish oynasi chiqadi)" },
                ]}
              />
            </Field>

            {s.mode === "agent" && (
              <div className="space-y-3 rounded-lg border p-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-medium">
                    {agent === undefined || checking ? (
                      <Spinner />
                    ) : agent ? (
                      <CircleCheck className="size-4 text-emerald-600" />
                    ) : (
                      <CircleAlert className="size-4 text-amber-600" />
                    )}
                    Vaflo Print
                    {agent && <Badge variant="secondary">v{agent.version}</Badge>}
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => void check()} disabled={checking}>
                    <RefreshCw /> Tekshirish
                  </Button>
                </div>
                {agent === null && (
                  <div className="space-y-2 text-sm text-muted-foreground">
                    <p>Yordamchi bu kompyuterda topilmadi. Bir marta o‘rnating:</p>
                    <ol className="list-decimal space-y-1 pl-5">
                      <li>Xprinter drayverini (v7.77) o‘rnating va printer Windows’da ko‘rinishini tekshiring.</li>
                      <li>
                        Quyidagi faylni yuklab, ikki marta bosing. Windows ogohlantirsa: “Подробнее / More info” → “Run anyway”.
                      </li>
                      <li>“Tekshirish”ni bosing. Brauzer “mahalliy tarmoqqa ruxsat” so‘rasa — “Ruxsat berish”.</li>
                    </ol>
                    <Button variant="outline" size="sm" onClick={downloadInstaller}>
                      <Download /> Vaflo Print’ni yuklab olish
                    </Button>
                  </div>
                )}
                {agent && (
                  <Field>
                    <FieldLabel>Printer</FieldLabel>
                    <NativeSelect value={s.printerName} onChange={(e) => savePrinterSettings({ printerName: e.target.value })} options={printerOptions} />
                  </Field>
                )}
              </div>
            )}

            <Field>
              <FieldLabel>Qog‘oz eni</FieldLabel>
              <NativeSelect
                value={String(s.paperWidth)}
                onChange={(e) => savePrinterSettings({ paperWidth: Number(e.target.value) as PaperWidth })}
                options={[
                  { value: "80", label: "80 mm (XP-80)" },
                  { value: "58", label: "58 mm (XP-58)" },
                ]}
              />
            </Field>

            <Field orientation="horizontal">
              <FieldContent>
                <FieldLabel htmlFor="pr-auto">Avtomatik chop etish</FieldLabel>
                <FieldDescription>Sotuv yakunlanishi bilan chek chiqadi.</FieldDescription>
              </FieldContent>
              <Switch id="pr-auto" checked={s.autoPrint} onCheckedChange={(v) => savePrinterSettings({ autoPrint: v })} />
            </Field>

            {s.mode === "agent" && (
              <>
                <Field orientation="horizontal">
                  <FieldContent>
                    <FieldLabel htmlFor="pr-cut">Qog‘ozni kesish</FieldLabel>
                    <FieldDescription>Printerda avtokesgich bo‘lsa.</FieldDescription>
                  </FieldContent>
                  <Switch id="pr-cut" checked={s.cut} onCheckedChange={(v) => savePrinterSettings({ cut: v })} />
                </Field>
                <Field orientation="horizontal">
                  <FieldContent>
                    <FieldLabel htmlFor="pr-drawer">Pul qutisini ochish</FieldLabel>
                    <FieldDescription>Naqd to‘lovda, quti printerga ulangan bo‘lsa.</FieldDescription>
                  </FieldContent>
                  <Switch id="pr-drawer" checked={s.openDrawer} onCheckedChange={(v) => savePrinterSettings({ openDrawer: v })} />
                </Field>
                <Field>
                  <FieldLabel htmlFor="pr-copies">Nusxa soni</FieldLabel>
                  <Input
                    id="pr-copies"
                    type="number"
                    min={1}
                    max={5}
                    value={s.copies}
                    onChange={(e) => savePrinterSettings({ copies: Math.min(5, Math.max(1, Number(e.target.value) || 1)) })}
                  />
                </Field>
              </>
            )}

            <p className="text-sm text-muted-foreground">
              Chek ko‘rinishi (logo, matnlar, QR-kod) chek muharririda sozlanadi.{" "}
              {isOwner && (
                <Link href="/receipt-editor" className="inline-flex items-center gap-1 font-medium text-primary underline-offset-4 hover:underline">
                  <ReceiptText className="size-4" /> Chek muharririni ochish
                </Link>
              )}
            </p>
          </FieldGroup>

          <div className="flex flex-col items-center gap-2">
            <span className="text-xs text-muted-foreground">Namuna</span>
            {preview && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={preview}
                alt="Chek namunasi"
                className="w-[220px] rounded-sm border"
                style={{ imageRendering: "pixelated" }}
              />
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => void test()} disabled={testing || s.mode !== "agent" || !agent}>
            {testing ? <Spinner /> : <Printer />} Sinov cheki
          </Button>
          <Button onClick={() => onOpenChange(false)}>Tayyor</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
