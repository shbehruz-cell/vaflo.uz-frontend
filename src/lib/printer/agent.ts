/**
 * Vaflo Print — kassa kompyuterida ishlaydigan kichik yordamchi (public/print-agent/vaflo-print.ps1).
 * U faqat shu kompyuterning o‘zida (127.0.0.1) tinglaydi va kelgan ESC/POS baytlarni Windows
 * printeriga RAW holda yuboradi — brauzerning chop etish oynasi chiqmaydi.
 */
export const AGENT_URL = "http://127.0.0.1:17841"

export interface AgentStatus {
  ok: true
  version: string
  printers: string[]
  defaultPrinter: string | null
}

async function call(path: string, init?: RequestInit, timeoutMs = 4000) {
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const res = await fetch(`${AGENT_URL}${path}`, { ...init, signal: ctrl.signal, cache: "no-store" })
    const body = (await res.json().catch(() => ({}))) as Record<string, unknown>
    if (!res.ok) throw new Error(typeof body.error === "string" ? body.error : `Yordamchi xatosi (${res.status})`)
    return body
  } finally {
    clearTimeout(t)
  }
}

/** Yordamchi ishlayaptimi? Ishlamasa `null`. */
export async function agentStatus(): Promise<AgentStatus | null> {
  try {
    return (await call("/status", undefined, 1500)) as unknown as AgentStatus
  } catch {
    return null
  }
}

export async function agentPrintRaw(bytes: Uint8Array, printer: string, jobName = "Vaflo chek") {
  const qs = new URLSearchParams({ printer, job: jobName })
  await call(`/print?${qs}`, {
    method: "POST",
    headers: { "Content-Type": "application/octet-stream" },
    body: bytes as BodyInit,
  }, 15000)
}
