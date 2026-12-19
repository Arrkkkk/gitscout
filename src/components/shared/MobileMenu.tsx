import { useState } from "react"

import { Link } from "@tanstack/react-router"
import {
  Calculator,
  CircleUserRound,
  Gem,
  Globe,
  House,
  Info,
  LoaderCircle,
  Menu,
  Shield,
  Snowflake,
  Swords,
  TrendingUp,
  Trophy
} from "lucide-react"
import { cn } from "cn"

import type { CtaPlacement } from "@/schemas/analytics.schema"

import { trackEvent } from "@/lib/analytics"
import { getLangParam } from "@/helpers/localized-url"

import { useDirectSignIn } from "@/hooks/use-direct-sign-in"
import { useViewer } from "@/hooks/use-viewer"

import { SeasonNavLink } from "@/components/shared/SeasonNavLink"
import { Drawer, DrawerContent, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer"
import * as m from "@/paraglide/messages.js"

// The header's own link look: mono, muted until hovered. The whole row is the touch target; the active page's
// brackets wrap only its name (`site-nav-label`), so the icon column stays aligned.
const linkClass =
  "flex min-h-11 w-full items-center gap-4 rounded-sm font-mono text-sm text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring data-[status=active]:text-foreground [&_svg]:size-4 [&_svg]:shrink-0"

/**
 * The header's links on narrow screens, in a sheet that rises from the bottom: the brand, home and the main pages,
 * the explore pages people look for on a phone, then the project pages. Hall of Fame, GitHub Stars, thanks and
 * privacy stay in the footer (the leaderboard filter reaches the first two); language and GitHub sit in the bar.
 */
export function MobileMenu() {
  const lang = getLangParam()
  const [open, setOpen] = useState(false)
  const { data: viewer, isPending } = useViewer()
  const directSignIn = useDirectSignIn("menu")
  // A link keeps the page behind the sheet, so the sheet closes itself once one is chosen; the click is counted
  // apart from the wide header's, so the two bars can be compared.
  const go = (placement: CtaPlacement) => () => {
    trackEvent({ name: "cta_clicked", placement })
    setOpen(false)
  }

  return (
    <Drawer open={open} onOpenChange={setOpen} showSwipeHandle>
      {/* The hit area reaches past the label so the small button is still a full-size touch target. */}
      <DrawerTrigger className="relative inline-flex min-h-6 items-center gap-1.5 rounded-sm font-mono text-sm text-muted-foreground transition-colors outline-none after:absolute after:-inset-x-1.5 after:-inset-y-2.5 hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring data-popup-open:text-foreground">
        <Menu aria-hidden className="size-4" />
        {m.nav_menu()}
      </DrawerTrigger>
      <DrawerContent className="bg-background">
        <DrawerTitle className="sr-only">{m.nav_label()}</DrawerTitle>
        <nav
          aria-label={m.nav_label()}
          className="flex flex-col gap-2 overflow-y-auto px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]"
        >
          {/* The brand is a plain heading; home is its own row below, so it can show the active state too. */}
          <div
            aria-hidden
            lang="en"
            className="flex min-h-12 items-center gap-2.5 font-mono text-base font-bold tracking-tight"
          >
            <img src="/logo-flat.svg" alt="" width={24} height={24} className="size-6" />
            Gitscout
          </div>
          <div className="flex flex-col border-t pt-2">
            <Link
              to="/{-$lang}"
              params={{ lang }}
              activeOptions={{ exact: true }}
              onClick={go("menu_home")}
              className={linkClass}
            >
              <House aria-hidden />
              <span className="site-nav-label">{m.nav_home()}</span>
            </Link>
            <SeasonNavLink onClick={go("menu_recap")} className={linkClass}>
              <Snowflake aria-hidden />
              <span className="site-nav-label">{m.nav_season()}</span>
            </SeasonNavLink>
            <Link
              to="/{-$lang}/leaderboard"
              params={{ lang }}
              onClick={go("menu_leaderboard")}
              className={linkClass}
            >
              <Trophy aria-hidden />
              <span className="site-nav-label">{m.nav_leaderboard()}</span>
            </Link>
            <Link
              to="/{-$lang}/vs"
              params={{ lang }}
              onClick={go("menu_duel")}
              className={linkClass}
            >
              <Swords aria-hidden />
              <span className="site-nav-label">{m.nav_duel()}</span>
            </Link>
            <Link
              to="/{-$lang}/league"
              params={{ lang }}
              onClick={go("menu_league")}
              className={linkClass}
            >
              <Shield aria-hidden />
              <span className="site-nav-label">{m.nav_league()}</span>
            </Link>
          </div>
          <div className="flex flex-col border-t pt-2">
            <Link
              to="/{-$lang}/top"
              params={{ lang }}
              onClick={go("menu_top")}
              className={linkClass}
            >
              <Globe aria-hidden />
              <span className="site-nav-label">{m.footer_top_hub()}</span>
            </Link>
            <Link
              to="/{-$lang}/risers"
              params={{ lang }}
              onClick={go("menu_risers")}
              className={linkClass}
            >
              <TrendingUp aria-hidden />
              <span className="site-nav-label">{m.nav_risers()}</span>
            </Link>
            <Link
              to="/{-$lang}/special-cards"
              params={{ lang }}
              onClick={go("menu_special_cards")}
              className={linkClass}
            >
              <Gem aria-hidden />
              <span className="site-nav-label">{m.nav_special_cards()}</span>
            </Link>
          </div>
          <div className="flex flex-col border-t pt-2">
            <Link
              to="/{-$lang}/rating"
              params={{ lang }}
              onClick={go("menu_rating")}
              className={linkClass}
            >
              <Calculator aria-hidden />
              <span className="site-nav-label">{m.nav_rating()}</span>
            </Link>
            <Link
              to="/{-$lang}/about"
              params={{ lang }}
              onClick={go("menu_about")}
              className={linkClass}
            >
              <Info aria-hidden />
              <span className="site-nav-label">{m.nav_about()}</span>
            </Link>
          </div>
          {/* On a phone the bar shows sign-in as a bare icon; here it says what signing in is for. */}
          {!viewer && !isPending ? (
            <div className="flex flex-col border-t pt-2">
              <Link
                to="/{-$lang}/login"
                params={{ lang }}
                onClick={(event) => {
                  // Going straight to GitHub keeps the sheet open, so the waiting state stays in view.
                  directSignIn.onClick(event)
                  if (event.defaultPrevented) {
                    trackEvent({ name: "cta_clicked", placement: "menu_sign_in" })
                  } else {
                    go("menu_sign_in")()
                  }
                }}
                aria-busy={directSignIn.busy || undefined}
                className={cn(linkClass, "text-foreground", directSignIn.busy && "cursor-progress")}
              >
                {directSignIn.busy ? (
                  <LoaderCircle aria-hidden className="motion-safe:animate-spin" />
                ) : (
                  <CircleUserRound aria-hidden />
                )}
                <span className="site-nav-label">
                  {directSignIn.busy ? m.account_signing_in() : m.account_login()}
                </span>
                {directSignIn.busy ? null : (
                  <span className="text-muted-foreground">· {m.nav_sign_in_hint()}</span>
                )}
              </Link>
            </div>
          ) : null}
        </nav>
      </DrawerContent>
    </Drawer>
  )
}
