import { Link } from "@tanstack/react-router"

import { getLangParam } from "@/helpers/localized-url"

import { useViewer } from "@/hooks/use-viewer"

import * as m from "@/paraglide/messages.js"

/**
 * Under the team card filter, tells a verified viewer who picked a team but kept the real card why they are not
 * listed. Read from the viewer in the browser, so the cached page stays the same for everyone.
 */
export function TeamCardHint() {
  const { data: viewer } = useViewer()
  if (!viewer?.eligible || !viewer.favoriteTeam || viewer.cardFace === "team") return null
  return (
    <p className="text-sm text-balance text-muted-foreground">
      {m.team_card_hint()}{" "}
      <Link
        to="/{-$lang}/settings"
        params={{ lang: getLangParam() }}
        className="rounded-sm text-foreground underline underline-offset-4 outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
      >
        {m.team_card_hint_link()}
      </Link>
    </p>
  )
}
