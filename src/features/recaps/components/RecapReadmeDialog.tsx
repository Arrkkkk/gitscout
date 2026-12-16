import { FileText } from "lucide-react"

import type { ListPlayer } from "@/types/player.types"

import { sameLogin } from "@/helpers/same-login"

import { useViewer } from "@/hooks/use-viewer"

import { ReadmeBadgeContent } from "@/components/shared/readme-badge/ReadmeBadgeContent"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from "@/components/ui/dialog"
import * as m from "@/paraglide/messages.js"

/**
 * Under the share buttons: a line on the README and a button that opens the same README badge dialog as the
 * profile card's "Add to my profile".
 */
export function RecapReadmeDialog({ card }: { card: ListPlayer }) {
  const { data: viewer } = useViewer()
  const isOwner = viewer ? sameLogin(viewer.login, card.login) : false

  return (
    <Dialog>
      {/* Its heading fills the room under the share buttons; the button ends level with the picture's bottom. */}
      <section aria-labelledby="recap-readme" className="flex flex-col gap-3 border-t pt-5">
        <div className="flex flex-col gap-1">
          <h3
            id="recap-readme"
            className="font-mono text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase"
          >
            {m.recap_readme_title()}
          </h3>
          <p className="text-sm text-balance text-muted-foreground">{m.recap_embed_hint()}</p>
        </div>
        <DialogTrigger render={<Button variant="outline" className="w-full" />}>
          <FileText aria-hidden />
          {m.recap_readme_title()}
        </DialogTrigger>
      </section>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{m.readme_badge()}</DialogTitle>
          <DialogDescription>
            {isOwner ? m.readme_badge_hint() : m.readme_badge_hint_neutral()}
          </DialogDescription>
        </DialogHeader>
        <ReadmeBadgeContent player={card} />
      </DialogContent>
    </Dialog>
  )
}
