import { Link, useHydrated } from "@tanstack/react-router"
import { ArrowRight } from "lucide-react"

import type { CardOccasion } from "@/types/card-preview.types"
import type { ListPlayer } from "@/types/player.types"
import { CARD_OCCASIONS } from "@/constants/card-occasion.constants"

import { trackEvent } from "@/lib/analytics"
import { BIRTHDAY_OVR } from "@/helpers/birthday"
import { isHalloween, isNewYear } from "@/helpers/card/special-days"
import { getLangParam } from "@/helpers/localized-url"

import { PlayerCard } from "@/components/shared/player/PlayerCard"
import { buttonVariants } from "@/components/ui/button"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

/**
 * The national holiday leads on Turkish pages and Halloween on English ones, then the personal card and
 * the two every developer can relate to. The GitHub Star card is left out: only stargazers get it.
 */
const HOME_OCCASIONS = [
  { occasion: "new-year", when: m.special_new_year_when },
  { occasion: "birthday", when: m.special_birthday_when },
  { occasion: "programmers-day", when: m.home_special_programmers_when }
] as const satisfies readonly { occasion: CardOccasion; when: () => string }[]

function homeOccasions() {
  const lead =
    getLocale() === "tr"
      ? ({ occasion: "republic-day", when: m.special_republic_when } as const)
      : ({ occasion: "halloween", when: m.special_halloween_when } as const)
  return [lead, ...HOME_OCCASIONS]
}

/**
 * A preview of the celebration cards on the home page: one strong card in four looks, each with when it
 * shows up, and a link to the full page. The card changes every hour (see `specialSample`).
 */
export function HomeSpecialCards({ player: sample }: { player: ListPlayer | null }) {
  // The day is read in the browser only: the page is cached, so the server's day can be an old one.
  const hydrated = useHydrated()
  if (!sample) return null
  const isLive = (occasion: CardOccasion) =>
    hydrated &&
    ((occasion === "new-year" && isNewYear(new Date())) ||
      (occasion === "halloween" && isHalloween(new Date())))

  return (
    <section className="flex flex-col gap-4" aria-labelledby="home-special-heading">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex max-w-xl flex-col gap-1">
          <h2 id="home-special-heading" className="text-xl font-semibold text-balance">
            {m.special_cards_title()}
          </h2>
          <p className="text-sm text-balance text-muted-foreground">{m.home_special_lead()}</p>
        </div>
        <Link
          to="/{-$lang}/special-cards"
          params={{ lang: getLangParam() }}
          onClick={() => trackEvent({ name: "cta_clicked", placement: "home_special_cards" })}
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          {m.home_special_all()}
          <ArrowRight aria-hidden />
        </Link>
      </div>

      {/* Phones scroll the row sideways; from `lg` up all four fit the page width. */}
      <ul className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-6 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:mx-0 lg:justify-between lg:overflow-visible lg:px-0 lg:pb-0">
        {homeOccasions().map(({ occasion, when }) => {
          const { icon: Icon, card } = CARD_OCCASIONS[occasion]
          return (
            <li key={occasion} className="flex w-56 shrink-0 snap-start flex-col gap-3">
              {/* The full card at 70%: same face as on profiles, small enough for four in a row. */}
              <div className="[zoom:0.7]">
                <PlayerCard player={sampleFor(sample, occasion)} occasion={occasion} />
              </div>
              <div className="flex flex-col gap-0.5">
                <h3 className="flex items-center gap-1.5 text-sm font-semibold">
                  <Icon aria-hidden className="size-3.5 text-muted-foreground" />
                  {card()}
                  {isLive(occasion) ? (
                    <span className="rounded-full bg-primary px-1.5 py-0.5 text-[0.625rem] font-semibold text-primary-foreground">
                      {m.home_special_live()}
                    </span>
                  ) : null}
                </h3>
                <p className="text-xs text-pretty text-muted-foreground">{when()}</p>
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/** On the birthday card the rating turns into the birthday number, as on the special cards page. */
function sampleFor(player: ListPlayer, occasion: CardOccasion): ListPlayer {
  return occasion === "birthday"
    ? { ...player, ovr: BIRTHDAY_OVR, ovrExact: BIRTHDAY_OVR, rarity: "icon" }
    : player
}
