import { BadgeCheck } from "lucide-react"

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import * as m from "@/paraglide/messages.js"

/**
 * Developer who claimed their profile with GitHub and met the verification conditions. In lists the whole row is a link,
 * so the trigger is raised with `z-10`; hovering it shows the explanation.
 */
type VerifiedIconProps = {
  /**
   * A tab stop that opens the tooltip. Off inside links and dense lists, where the name is read with
   * the row.
   */
  focusable?: boolean
}

export function VerifiedIcon({ focusable = false }: VerifiedIconProps) {
  const label = m.verified_label()
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <span
            role="img"
            aria-label={label}
            tabIndex={focusable ? 0 : undefined}
            className="relative z-10 inline-flex shrink-0 rounded-sm text-verified outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
          />
        }
      >
        <BadgeCheck aria-hidden className="size-4" />
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}
