import { Link } from "@tanstack/react-router"
import { Snowflake } from "lucide-react"
import { cn } from "cn"

import type { CtaPlacement } from "@/schemas/analytics.schema"

import { trackEvent } from "@/lib/analytics"
import { getLangParam } from "@/helpers/localized-url"

import { useLogoPlay } from "@/hooks/use-logo-play"

import { AccountButton } from "@/components/shared/AccountButton"
import { GithubStarButton } from "@/components/shared/GithubStarButton"
import { GitscoutLogo } from "@/components/shared/icons/GitscoutLogo"
import { LanguageSwitcher } from "@/components/shared/LanguageSwitcher"
import { MobileMenu } from "@/components/shared/MobileMenu"
import { SeasonNavLink } from "@/components/shared/SeasonNavLink"
import * as m from "@/paraglide/messages.js"

const navLinkClass =
  "inline-flex min-h-6 items-center rounded-sm font-mono whitespace-nowrap text-sm text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring data-[status=active]:text-foreground site-nav-link"

/** Counts which header link sent a visitor: a page view alone can't tell the bar from the page's own boxes. */
function trackHeaderLink(placement: CtaPlacement) {
  return () => trackEvent({ name: "cta_clicked", placement })
}

export function SiteHeader() {
  const lang = getLangParam()
  const logoPlay = useLogoPlay()

  return (
    // One solid, blurred ground from the start, so the links always read clearly. The bottom margin gives every
    // page the same gap between the header's border and its first line of content.
    <header className="sticky top-0 z-30 mb-4 border-b bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-(--site-header-h) w-full max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
        {/* On phones the menu opens from the left edge of the bar, before the logo. */}
        <div className="relative z-10 md:hidden">
          <MobileMenu />
        </div>
        <Link
          to="/{-$lang}"
          params={{ lang }}
          lang="en"
          {...logoPlay}
          onClick={trackHeaderLink("header_logo")}
          className="site-logo relative z-10 inline-flex items-center gap-2 rounded-sm font-mono text-base font-bold tracking-tight outline-none focus-visible:ring-[3px] focus-visible:ring-ring sm:gap-2.5 sm:text-xl"
        >
          <GitscoutLogo width={28} height={28} className="size-6 sm:size-7" />
          <span className="max-sm:sr-only">Gitscout</span>
        </Link>
        {/* Below md the links move into the bottom sheet, so the landmark goes with them: a screen reader never
            meets a "main menu" that holds only the tools. */}
        <nav
          aria-label={m.nav_label()}
          className="relative z-10 hidden items-center gap-4 md:ml-4 md:flex lg:ml-6 lg:gap-5"
        >
          {/* The season leads while it runs (through RECAP_NAV_UNTIL), in the same colour as the rest. */}
          <SeasonNavLink
            onClick={trackHeaderLink("header_recap")}
            className={cn(navLinkClass, "gap-1.5")}
          >
            <Snowflake aria-hidden className="size-4 shrink-0" />
            {m.nav_season()}
          </SeasonNavLink>
          <Link
            to="/{-$lang}/leaderboard"
            params={{ lang }}
            onClick={trackHeaderLink("header_leaderboard")}
            className={navLinkClass}
          >
            {m.nav_leaderboard()}
          </Link>
          <Link
            to="/{-$lang}/vs"
            params={{ lang }}
            onClick={trackHeaderLink("header_duel")}
            className={navLinkClass}
          >
            {m.nav_duel()}
          </Link>
          <Link
            to="/{-$lang}/league"
            params={{ lang }}
            onClick={trackHeaderLink("header_league")}
            className={navLinkClass}
          >
            {m.nav_league()}
          </Link>
        </nav>
        {/* Content links sit by the logo; the tools are pushed to the right edge. */}
        <div className="relative z-10 ml-auto flex items-center gap-2 md:gap-3">
          <LanguageSwitcher />
          <GithubStarButton />
          <AccountButton />
        </div>
      </div>
    </header>
  )
}
