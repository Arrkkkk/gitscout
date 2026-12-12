import type { ReactNode } from "react"

import { Info } from "lucide-react"

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import * as m from "@/paraglide/messages.js"

type FieldInfoProps = {
  /** The field's name; the button's screen reader label becomes "About <name>". */
  label: string
  children: ReactNode
}

/**
 * Info icon next to the label: the field's explanation sits in a box that opens on click. A popover
 * instead of a tooltip, because touch screens have no hover; the explanation doesn't clutter the form.
 */
export function FieldInfo({ label, children }: FieldInfoProps) {
  return (
    <Popover>
      <PopoverTrigger
        type="button"
        aria-label={m.field_info({ label })}
        className="inline-grid size-6 place-items-center rounded-full text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring"
      >
        <Info aria-hidden className="size-3.5" />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-72 gap-0 p-3 text-xs leading-relaxed text-pretty">
        {children}
      </PopoverContent>
    </Popover>
  )
}
