"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { api } from "@/lib/api"
import { normalizeTemplate, type ReceiptTemplate } from "./template"

const KEY = ["receipt-template"]

/** Do‘konning chek shabloni (barcha kassalar uchun bitta). */
export function useReceiptTemplate() {
  return useQuery({
    queryKey: KEY,
    queryFn: async () => normalizeTemplate((await api.get<{ template: unknown }>("/stores/current/receipt-template")).template),
    staleTime: 5 * 60_000,
  })
}

export function useSaveReceiptTemplate() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (template: ReceiptTemplate) => api.put<{ template: unknown }>("/stores/current/receipt-template", { template }),
    onSuccess: (res) => qc.setQueryData(KEY, normalizeTemplate(res.template)),
  })
}
