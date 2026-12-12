import { LoaderCircle } from "lucide-react"

import * as m from "@/paraglide/messages.js"

/** "Saving…" with a spinner, beside a setting while its change is on the way. */
export function SavingStatus() {
  return (
    <span
      role="status"
      className="inline-flex items-center gap-1 text-xs font-normal text-muted-foreground"
    >
      <LoaderCircle aria-hidden className="size-3 motion-safe:animate-spin" />
      {m.settings_saving()}
    </span>
  )
}
