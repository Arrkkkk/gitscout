import { useQuery } from "@tanstack/react-query"
import { Star } from "lucide-react"
import { cn } from "cn"

import { siteConfig } from "@/config/site.config"

import { trackEvent } from "@/lib/analytics"

import { repoStarsQueryOptions } from "@/api/repo-stars.queries"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

type GithubStarLinkProps = {
  /** Placement that was clicked, for analytics. */
  placement: "hero" | "recap" | "recap_cover" | "profile" | "duel"
  className?: string
}

/**
 * The calm in-page "Star on GitHub ⭐ 55" call; faint in colour so it does not compete with the main action.
 * The count comes from the same query as the header button; its space is reserved until it arrives, so the text does not shift.
 */
export function GithubStarLink({ placement, className }: GithubStarLinkProps) {
  const { data: stars } = useQuery(repoStarsQueryOptions())
  const hasStars = typeof stars === "number"

  return (
    <a
      href={siteConfig.links.github}
      target="_blank"
      rel="noreferrer"
      onClick={() => trackEvent({ name: "github_star_clicked", placement })}
      className={cn(
        "group inline-flex min-h-6 items-center gap-1.5 rounded-sm text-sm text-muted-foreground underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-[3px] focus-visible:ring-ring",
        className
      )}
    >
      {m.github_star_link()}
      <Star
        aria-hidden
        className="size-3.5 fill-github-star text-github-star transition-[rotate,scale] duration-300 ease-(--ease-out) motion-safe:group-hover:scale-115 motion-safe:group-hover:rotate-72"
      />
      <span
        aria-hidden
        className={cn("min-w-[2ch] font-mono tabular-nums", !hasStars && "invisible")}
      >
        {hasStars ? stars.toLocaleString(getLocale()) : "00"}
      </span>
      {hasStars ? <span className="sr-only">, {m.github_star_count({ count: stars })}</span> : null}
      <span className="sr-only"> {m.new_tab()}</span>
    </a>
  )
}
