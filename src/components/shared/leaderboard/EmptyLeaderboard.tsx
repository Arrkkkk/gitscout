import type { ReactNode } from "react"

import { Users } from "lucide-react"

import * as m from "@/paraglide/messages.js"

/** `children`: an optional next step under the message, such as the card form. */
export function EmptyLeaderboard({ children }: { children?: ReactNode }) {
  return (
    <div className="surface flex flex-col items-center gap-2 px-6 py-14 text-center">
      <Users aria-hidden className="size-6 text-muted-foreground" />
      <p className="font-medium">{m.empty_title()}</p>
      <p className="text-sm text-balance text-muted-foreground">{m.empty_description()}</p>
      {children}
    </div>
  )
}
