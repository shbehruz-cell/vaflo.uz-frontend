"use client"

import { ErrorState, LoadingRows, NoAccess } from "@/components/app/states"
import { ReceiptEditor } from "@/components/receipt-editor/editor"
import { useAuth } from "@/lib/auth"
import { useReceiptTemplate } from "@/lib/receipt/use-template"

export default function ReceiptEditorPage() {
  const { isOwner } = useAuth()
  const template = useReceiptTemplate()
  if (!isOwner) return <NoAccess />
  if (template.isError) return <ErrorState error={template.error} onRetry={() => template.refetch()} />
  if (!template.data) return <LoadingRows />
  return <ReceiptEditor initial={template.data} />
}
