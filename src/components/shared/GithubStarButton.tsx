import { useQuery } from "@tanstack/react-query"
import { Star } from "lucide-react"
import { cn } from "cn"

import { siteConfig } from "@/config/site.config"

import { trackEvent } from "@/lib/analytics"

import { repoStarsQueryOptions } from "@/api/repo-stars.queries"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

/** The GitHub button in the header: just the star, with the count appearing beside it once loaded. */
export function GithubStarButton() {
  const { data: stars } = useQuery(repoStarsQueryOptions())
  const hasStars = typeof stars === "number"

  return (
    <a
      href={siteConfig.links.github}
      target="_blank"
      rel="noreferrer"
      onClick={() => trackEvent({ name: "github_star_clicked", placement: "header" })}
      className="group relative inline-flex h-7 items-center gap-1.5 rounded-md border bg-background px-1.5 text-sm text-muted-foreground transition-colors outline-none after:absolute after:-inset-x-1.5 after:-inset-y-2.5 hover:bg-muted hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring sm:px-2"
    >
      <span className="sr-only">{m.github_star_button()}</span>
      <Star
        aria-hidden
        className="size-3.5 fill-github-star text-github-star transition-[rotate,scale] duration-300 ease-(--ease-out) motion-safe:group-hover:scale-115 motion-safe:group-hover:rotate-72"
      />
      {/* Space is reserved before the count arrives (an invisible "00" placeholder), so the header does not shift. */}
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
