"use client"

import { useSyncExternalStore } from "react"

/**
 * Chek printeri sozlamalari. Har bir kassa kompyuterida printer boshqacha bo‘lishi mumkin,
 * shuning uchun sozlamalar shu brauzerning o‘zida (localStorage) saqlanadi.
 */
export type PaperWidth = 58 | 80

export interface PrinterSettings {
  /** "agent" — kompyuterdagi Vaflo Print yordamchisi orqali oynasiz; "browser" — brauzerning chop etish oynasi. */
  mode: "agent" | "browser"
  /** Windows’dagi printer nomi (masalan "XP-80C"). Bo‘sh — standart printer. */
  printerName: string
  paperWidth: PaperWidth
  /** Sotuv yakunlanishi bilan chekni avtomatik chiqarish */
  autoPrint: boolean
  copies: number
  /** Chekdan keyin qog‘ozni kesish (avtokesgichli printerlar) */
  cut: boolean
  /** Naqd to‘lovda pul qutisini ochish (printerga ulangan bo‘lsa) */
  openDrawer: boolean
  /** Chek tepasidagi qo‘shimcha qatorlar (manzil, telefon) */
  headerText: string
  /** Chek pastidagi matn */
  footerText: string
}

export const DEFAULT_PRINTER_SETTINGS: PrinterSettings = {
  mode: "browser",
  printerName: "",
  paperWidth: 80,
  autoPrint: false,
  copies: 1,
  cut: true,
  openDrawer: false,
  headerText: "",
  footerText: "Xaridingiz uchun rahmat!",
}

const KEY = "vaflo.printer.v1"
const listeners = new Set<() => void>()
let cache: PrinterSettings | null = null

function read(): PrinterSettings {
  if (cache) return cache
  try {
    const raw = localStorage.getItem(KEY)
    cache = { ...DEFAULT_PRINTER_SETTINGS, ...(raw ? (JSON.parse(raw) as Partial<PrinterSettings>) : {}) }
  } catch {
    cache = DEFAULT_PRINTER_SETTINGS
  }
  return cache
}

export function getPrinterSettings(): PrinterSettings {
  if (typeof window === "undefined") return DEFAULT_PRINTER_SETTINGS
  return read()
}

export function savePrinterSettings(patch: Partial<PrinterSettings>) {
  cache = { ...read(), ...patch }
  try {
    localStorage.setItem(KEY, JSON.stringify(cache))
  } catch {
    /* private rejim — faqat xotirada qoladi */
  }
  listeners.forEach((l) => l())
}

function subscribe(cb: () => void) {
  listeners.add(cb)
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null
      cb()
    }
  }
  window.addEventListener("storage", onStorage)
  return () => {
    listeners.delete(cb)
    window.removeEventListener("storage", onStorage)
  }
}

export function usePrinterSettings() {
  return useSyncExternalStore(subscribe, getPrinterSettings, () => DEFAULT_PRINTER_SETTINGS)
}
