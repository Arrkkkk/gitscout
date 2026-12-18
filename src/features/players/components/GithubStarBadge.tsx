import { Link } from "@tanstack/react-router"
import { Star } from "lucide-react"

import { trackEvent } from "@/lib/analytics"
import { getLangParam } from "@/helpers/localized-url"

import * as m from "@/paraglide/messages.js"

/** Shown under a GitHub Star's card on their profile; links to the GitHub Stars page that features it. */
export function GithubStarBadge() {
  return (
    <Link
      to="/{-$lang}/github-stars"
      params={{ lang: getLangParam() }}
      onClick={() => trackEvent({ name: "cta_clicked", placement: "profile_github_stars" })}
      className="inline-flex min-h-7 items-center gap-1.5 rounded-full border px-3 text-xs font-medium text-foreground outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring"
    >
      <Star aria-hidden className="size-3.5 fill-github-star text-github-star" />
      {m.github_star()}
    </Link>
  )
}
