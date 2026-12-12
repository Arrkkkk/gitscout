import { Check, Copy } from "lucide-react"

import { cn } from "@/lib/utils"

/**
 * The copy icon that turns into a check once copied. Both icons stay mounted and cross-fade, so the swap
 * eases in both directions and nothing animates on first paint.
 */
export function CopyStateIcon({
  copied,
  checkClassName
}: {
  copied: boolean
  checkClassName?: string
}) {
  return (
    <span aria-hidden data-copied={copied || undefined} className="copy-state-icon">
      <Copy className="size-4" />
      <Check className={cn("size-4", checkClassName)} />
    </span>
  )
}
