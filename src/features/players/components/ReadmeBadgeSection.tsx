import { Link } from "@tanstack/react-router"
import { ArrowRight, FileText } from "lucide-react"
import { cn } from "cn"

import type { ListPlayer } from "@/types/player.types"

import { getLangParam } from "@/helpers/localized-url"
import { prefersReducedMotion } from "@/helpers/prefers-reduced-motion"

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

type ReadmeBadgeSectionProps = {
  player: ListPlayer
  /** Anchor for links that scroll to the section, such as the profile page's Share menu. */
  id?: string
  /**
   * Who is looking: the signed-in owner, someone signed in as another person (their own login), or anyone
   * else. Everyone sees the badge; a known other person also gets a link to their own.
   */
  viewer: { kind: "owner" } | { kind: "other"; login: string } | { kind: "unknown" }
  className?: string
}

/**
 * The profile page's README badge section: two ways to add the badge, the AI prompt or the code, in three
 * sizes (mini strip, medium and full card), each previewed on the spot without waiting for the server.
 */
export function ReadmeBadgeSection({ player, id, viewer, className }: ReadmeBadgeSectionProps) {
  // The generator is the longest block on a phone and pushes the cards below it out of sight, so phones open it on demand.
  const hint = viewer.kind === "owner" ? m.readme_badge_hint() : m.readme_badge_hint_neutral()
  return (
    <section
      id={id}
      aria-labelledby="readme-heading"
      className={cn("surface flex flex-col gap-4 p-4", className)}
    >
      <div className="flex flex-col gap-1">
        <h2 id="readme-heading" className="text-lg font-semibold text-balance">
          {m.readme_badge()}
        </h2>
        <p className="text-sm text-balance text-muted-foreground">{hint}</p>
        {/* Anyone can look at the badge; a signed-in visitor also gets a way to their own. */}
        {viewer.kind === "other" ? (
          <Link
            to="/{-$lang}/u/$username"
            params={{ lang: getLangParam(), username: viewer.login }}
            hash={id}
            className="inline-flex items-center gap-1 self-start rounded-sm text-sm font-medium underline underline-offset-4 outline-none hover:no-underline focus-visible:ring-[3px] focus-visible:ring-ring"
          >
            {m.readme_badge_own_link()}
            <ArrowRight aria-hidden className="size-3.5" />
          </Link>
        ) : null}
      </div>
      <div className="max-md:hidden">
        <ReadmeBadgeContent player={player} />
      </div>
      <Dialog>
        {/* The share menu's README item opens it by this id on phones, where the generator is folded away. */}
        <DialogTrigger
          id={id ? readmeBadgeOpenId(id) : undefined}
          render={<Button variant="outline" size="sm" className="self-start md:hidden" />}
        >
          <FileText aria-hidden />
          {m.readme_badge_open()}
        </DialogTrigger>
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{m.readme_badge()}</DialogTitle>
            <DialogDescription>{hint}</DialogDescription>
          </DialogHeader>
          <ReadmeBadgeContent player={player} stickyActions />
        </DialogContent>
      </Dialog>
    </section>
  )
}

/** The id of the button that opens the README badge on phones, from the section's own id. */
export function readmeBadgeOpenId(sectionId: string) {
  return `${sectionId}-open`
}

/**
 * Brings the README badge into view: on phones, where the generator is folded away, it opens its dialog;
 * elsewhere it scrolls to the section.
 */
export function showReadmeBadge(sectionId: string) {
  const open = document.getElementById(readmeBadgeOpenId(sectionId))
  if (open && open.getClientRects().length > 0) {
    open.click()
    return
  }
  document
    .getElementById(sectionId)
    ?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" })
}
