import { Link } from "@tanstack/react-router"
import { cn } from "cn"

import type { ListPlayer } from "@/types/player.types"

import { getLangParam } from "@/helpers/localized-url"

import { buttonVariants } from "@/components/ui/button"
import { ReadmeBadgeContent } from "@/features/players/components/ReadmeBadgeContent"
import * as m from "@/paraglide/messages.js"

type ReadmeBadgeSectionProps = {
  player: ListPlayer
  /** Anchor for links that scroll to the section, such as the profile page's Share menu. */
  id?: string
  /**
   * Who is looking: the signed-in owner, someone signed in as another person (their own login), or anyone
   * else. Most owners aren't signed in, so only a known other person loses the badge tools.
   */
  viewer: { kind: "owner" } | { kind: "other"; login: string } | { kind: "unknown" }
  className?: string
}

/**
 * The profile page's README badge section: two ways to add the badge, the AI prompt or the code, in three
 * sizes (mini strip, medium and full card), each previewed on the spot without waiting for the server.
 */
export function ReadmeBadgeSection({ player, id, viewer, className }: ReadmeBadgeSectionProps) {
  if (viewer.kind === "other") {
    return (
      <section
        id={id}
        aria-labelledby="readme-heading"
        className={cn("surface flex flex-col items-start gap-3 p-4", className)}
      >
        <div className="flex flex-col gap-1">
          <h2 id="readme-heading" className="text-lg font-semibold text-balance">
            {m.readme_badge()}
          </h2>
          <p className="text-sm text-balance text-muted-foreground">
            {m.readme_badge_hint_other()}
          </p>
        </div>
        <Link
          to="/{-$lang}/u/$username"
          params={{ lang: getLangParam(), username: viewer.login }}
          hash={id}
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          {m.readme_badge_own_link()}
        </Link>
      </section>
    )
  }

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
        <p className="text-sm text-balance text-muted-foreground">
          {viewer.kind === "owner" ? m.readme_badge_hint() : m.readme_badge_hint_neutral()}
        </p>
      </div>
      <ReadmeBadgeContent player={player} />
    </section>
  )
}
