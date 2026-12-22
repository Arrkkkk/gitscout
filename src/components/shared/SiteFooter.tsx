import { Link } from "@tanstack/react-router"
import { cn } from "cn"

import { siteConfig } from "@/config/site.config"

import { trackEvent } from "@/lib/analytics"
import { getLangParam } from "@/helpers/localized-url"

import { useLogoPlay } from "@/hooks/use-logo-play"

import { BuyMeACoffeeButton } from "@/components/shared/BuyMeACoffeeButton"
import { GitscoutLogo } from "@/components/shared/icons/GitscoutLogo"
import { ViraStackMark } from "@/components/shared/ViraStackMark"
import * as m from "@/paraglide/messages.js"

const linkClass =
  "inline-flex min-h-6 items-center gap-1.5 rounded-sm align-middle underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-[3px] focus-visible:ring-ring"

const navLinkClass = cn(linkClass, "site-nav-link gap-0 data-[status=active]:text-foreground")

export function SiteFooter() {
  const lang = getLangParam()
  const logoPlay = useLogoPlay()

  return (
    <footer className="border-t text-sm text-muted-foreground">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-8 sm:px-6">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex flex-col gap-2">
            <Link
              to="/{-$lang}"
              params={{ lang }}
              lang="en"
              {...logoPlay}
              className="site-logo inline-flex items-center gap-2 self-start rounded-sm font-mono text-base font-bold tracking-wide text-foreground uppercase outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
            >
              <GitscoutLogo width={24} height={24} className="size-6" />
              Gitscout
            </Link>
            <p className="max-w-xs text-pretty">{m.footer_tagline()}</p>
          </div>
          <nav
            aria-label={m.footer_nav_label()}
            className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-16"
          >
            {/* Rankings first, from the whole board to narrower cuts, then the pages where people compete. */}
            <div className="flex flex-col gap-3">
              <p id="footer-explore" className="font-medium text-foreground">
                {m.footer_explore()}
              </p>
              <ul aria-labelledby="footer-explore" className="flex flex-col items-start gap-2">
                <li>
                  <Link to="/{-$lang}/leaderboard" params={{ lang }} className={navLinkClass}>
                    {m.nav_leaderboard()}
                  </Link>
                </li>
                <li>
                  <Link to="/{-$lang}/top" params={{ lang }} className={navLinkClass}>
                    {m.footer_top_hub()}
                  </Link>
                </li>
                <li>
                  <Link to="/{-$lang}/risers" params={{ lang }} className={navLinkClass}>
                    {m.nav_risers()}
                  </Link>
                </li>
                <li>
                  <Link to="/{-$lang}/vs" params={{ lang }} className={navLinkClass}>
                    {m.nav_duel()}
                  </Link>
                </li>
                <li>
                  <Link to="/{-$lang}/league" params={{ lang }} className={navLinkClass}>
                    {m.leagues_title()}
                  </Link>
                </li>
              </ul>
            </div>
            {/* Card showcases: the designs anyone can get, then the ones reserved for honoured groups. */}
            <div className="flex flex-col gap-3">
              <p id="footer-cards" className="font-medium text-foreground">
                {m.footer_cards()}
              </p>
              <ul aria-labelledby="footer-cards" className="flex flex-col items-start gap-2">
                <li>
                  <Link to="/{-$lang}/special-cards" params={{ lang }} className={navLinkClass}>
                    {m.nav_special_cards()}
                  </Link>
                </li>
                <li>
                  <Link to="/{-$lang}/hall-of-fame" params={{ lang }} className={navLinkClass}>
                    {m.nav_hall_of_fame()}
                  </Link>
                </li>
                <li>
                  <Link to="/{-$lang}/github-stars" params={{ lang }} className={navLinkClass}>
                    {m.nav_github_stars()}
                  </Link>
                </li>
              </ul>
            </div>
            <div className="flex flex-col gap-3">
              <p id="footer-project" lang="en" className="font-medium text-foreground">
                Gitscout
              </p>
              <ul aria-labelledby="footer-project" className="flex flex-col items-start gap-2">
                <li>
                  <Link to="/{-$lang}/about" params={{ lang }} className={navLinkClass}>
                    {m.nav_about()}
                  </Link>
                </li>
                <li>
                  <Link to="/{-$lang}/rating" params={{ lang }} className={navLinkClass}>
                    {m.nav_rating()}
                  </Link>
                </li>
                <li>
                  <Link to="/{-$lang}/thanks" params={{ lang }} className={navLinkClass}>
                    {m.nav_thanks()}
                  </Link>
                </li>
                <li>
                  <Link to="/{-$lang}/privacy" params={{ lang }} className={navLinkClass}>
                    {m.nav_privacy()}
                  </Link>
                </li>
                <li>
                  <a
                    href={siteConfig.links.github}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => trackEvent({ name: "github_star_clicked", placement: "footer" })}
                    className={linkClass}
                  >
                    GitHub
                    <span className="sr-only"> {m.new_tab()}</span>
                  </a>
                </li>
                <li>
                  <a
                    href={siteConfig.links.x}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() =>
                      trackEvent({
                        name: "outbound_clicked",
                        target: "gitscout_x",
                        placement: "footer"
                      })
                    }
                    className={linkClass}
                  >
                    X (Twitter)
                    <span className="sr-only"> {m.new_tab()}</span>
                  </a>
                </li>
                <li className="pt-1">
                  <BuyMeACoffeeButton placement="footer" size="sm" />
                </li>
              </ul>
            </div>
          </nav>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t pt-5 text-xs">
          <p>
            {m.footer_made_by()}{" "}
            <a
              href="https://omergulcicek.com"
              target="_blank"
              rel="noreferrer"
              onClick={() =>
                trackEvent({ name: "outbound_clicked", target: "author_site", placement: "footer" })
              }
              className={linkClass}
            >
              Ömer Gülçiçek
              <span className="sr-only"> {m.new_tab()}</span>
            </a>
          </p>
          {/* Word order differs between languages: "Built with X" / "X ile geliştirildi". */}
          <p>
            {m.footer_built_before()}
            <a
              href="https://virastack.com"
              target="_blank"
              rel="noreferrer"
              onClick={() =>
                trackEvent({ name: "outbound_clicked", target: "virastack", placement: "footer" })
              }
              className={linkClass}
            >
              <ViraStackMark />
              ViraStack Start
              <span className="sr-only"> {m.new_tab()}</span>
            </a>
            {m.footer_built_after()}
          </p>
        </div>
      </div>
    </footer>
  )
}
