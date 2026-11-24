"use client"

import { useEffect } from "react"
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog"
import { ArrowLeft, ShoppingCart } from "lucide-react"
import { Button } from "@/components/ui/button"
import { formatMoney } from "@/lib/format"
import { CartLineRow, type CartActions } from "./cart-panel"
import { CustomerPicker, type PickedCustomer } from "./customer-picker"
import { cartMath, som, type CartLine } from "./types"

/**
 * Savat butun ekranda (planshet/kompyuter): yon paneldagi savat kichik bo‘lib, ko‘p mahsulotda faqat
 * bittasi ko‘rinib qolganda — barcha tanlangan mahsulotlar katta qatorlarda, miqdorni qulay tahrirlash.
 * Pastda doim ko‘rinadigan jami summa, "Orqaga" va "Sotish" ("Sotish" = savatdagi "To‘lash").
 */
export function CartFullscreen({
  open,
  onOpenChange,
  lines,
  actions,
  customer,
  onCustomer,
  onPay,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  lines: CartLine[]
  actions: CartActions
  customer: PickedCustomer | null
  onCustomer: (c: PickedCustomer | null) => void
  onPay: () => void
}) {
  const totals = cartMath(lines)
  const qtySum = lines.reduce((s, l) => s + (Number(l.qty) || 0), 0)

  // Hamma mahsulot olib tashlansa — oynada qolishning ma’nosi yo‘q
  useEffect(() => {
    if (open && lines.length === 0) onOpenChange(false)
  }, [open, lines.length, onOpenChange])

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Backdrop className="fixed inset-0 z-50 bg-black/40 transition-opacity duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <DialogPrimitive.Popup
          className="fixed inset-0 z-50 flex flex-col bg-background outline-none transition duration-200 ease-out data-ending-style:scale-[0.98] data-ending-style:opacity-0 data-starting-style:scale-[0.98] data-starting-style:opacity-0 sm:inset-4 sm:rounded-2xl sm:border"
        >
          {/* Sarlavha */}
          <div className="flex shrink-0 items-center gap-3 border-b px-4 py-3 sm:px-6">
            <Button variant="ghost" className="h-11 gap-1.5 px-2.5" onClick={() => onOpenChange(false)}>
              <ArrowLeft /> Orqaga
            </Button>
            <div className="min-w-0 flex-1">
              <DialogPrimitive.Title className="flex items-center gap-2 text-lg font-semibold">
                <ShoppingCart className="size-5 text-primary" /> Savat
              </DialogPrimitive.Title>
              <DialogPrimitive.Description className="text-sm text-muted-foreground tabular-nums">
                {lines.length} xil mahsulot · jami {Math.round(qtySum * 1000) / 1000} birlik
              </DialogPrimitive.Description>
            </div>
            <div className="hidden w-80 sm:block">
              <CustomerPicker value={customer} onChange={onCustomer} />
            </div>
          </div>

          {/* Mahsulotlar: keng ekranda 2 ustun */}
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6">
            <div className="mb-3 sm:hidden">
              <CustomerPicker value={customer} onChange={onCustomer} />
            </div>
            <ul className="grid gap-3 lg:grid-cols-2">
              {lines.map((l) => (
                <CartLineRow key={l.product.id} line={l} actions={actions} size="lg" className="rounded-xl border bg-card" />
              ))}
            </ul>
          </div>

          {/* Jami va amallar — doim ko‘rinadi */}
          <div className="shrink-0 border-t bg-card px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:rounded-b-2xl sm:px-6">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap gap-x-4 text-sm text-muted-foreground tabular-nums">
                  <span>Oraliq summa: {formatMoney(som(totals.subtotal))}</span>
                  {totals.discount > 0 && <span className="text-primary">Chegirma: −{formatMoney(som(totals.discount))}</span>}
                </div>
                <div className="text-3xl font-bold tracking-tight tabular-nums">{formatMoney(som(totals.total))}</div>
              </div>
              <div className="flex w-full gap-2 sm:w-auto">
                <Button variant="outline" size="lg" className="h-14 flex-1 rounded-xl px-6 text-base sm:flex-none" onClick={() => onOpenChange(false)}>
                  <ArrowLeft /> Orqaga
                </Button>
                <Button size="lg" className="h-14 flex-[2] rounded-xl px-8 text-base sm:flex-none" disabled={!totals.valid} onClick={onPay}>
                  Sotish
                </Button>
              </div>
            </div>
          </div>
        </DialogPrimitive.Popup>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}
