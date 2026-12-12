import { useState } from "react"
import type { CSSProperties, ReactNode } from "react"

import { Link } from "@tanstack/react-router"

import type { CardOccasion } from "@/types/card-preview.types"
import type { ListPlayer, Position } from "@/types/player.types"
import type { CountryCode } from "@/constants/player-country.constants"

import { getLangParam } from "@/helpers/localized-url"
import { playerCountry } from "@/helpers/player-country"

import { PageHeader } from "@/components/shared/PageHeader"
import { CardTilt } from "@/components/shared/player/CardTilt"
import { PlayerCard } from "@/components/shared/player/PlayerCard"
import { ShowcaseFilters } from "@/components/shared/player/ShowcaseFilters"
import * as m from "@/paraglide/messages.js"

export type ShowcaseCard = {
  player: ListPlayer
  occasion: CardOccasion
  /** Extra custom properties on the card's frame, such as a creator's own glow color. */
  style?: CSSProperties
}

type CardShowcaseProps = {
  title: string
  lead: ReactNode
  /** Links under the lead: the leaderboard filter and any outside source. */
  links: ReactNode
  cards: readonly ShowcaseCard[]
}

/**
 * Shared layout of the card showcase pages (Hall of Fame, GitHub Stars): header, links, country and role
 * filters, then the cards in the same three-column grid as the special cards page.
 */
export function CardShowcase({ title, lead, links, cards }: CardShowcaseProps) {
  const [country, setCountry] = useState<CountryCode>()
  const [position, setPosition] = useState<Position>()
  const players = cards.map((card) => card.player)
  const shown = cards.filter(
    ({ player }) =>
      (!country || playerCountry(player) === country) && (!position || player.position === position)
  )

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 overflow-x-clip px-4 pt-6 pb-20 outline-none sm:px-6"
    >
      <PageHeader title={title} className="max-w-3xl">
        <p className="font-mono text-balance text-muted-foreground">{lead}</p>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">{links}</div>
      </PageHeader>

      <section aria-label={title} className="flex flex-col gap-8">
        <ShowcaseFilters
          players={players}
          shown={shown.length}
          country={country}
          position={position}
          onCountryChange={setCountry}
          onPositionChange={setPosition}
        />
        {shown.length > 0 ? (
          <ul className={GRID_CLASS}>
            {shown.map((card) => (
              <ShowcaseItem key={card.player.login} card={card} />
            ))}
          </ul>
        ) : (
          <p className="py-10 text-center text-sm text-muted-foreground">{m.filter_empty()}</p>
        )}
      </section>
    </main>
  )
}

// Four 224px cards (70% scale) and three 24px gaps fit the 976px page.
const GRID_CLASS =
  "grid justify-items-center gap-x-8 gap-y-12 md:grid-cols-2 xl:grid-cols-4 xl:gap-x-6 xl:gap-y-10"

function ShowcaseItem({ card: { player, occasion, style } }: { card: ShowcaseCard }) {
  const lang = getLangParam()
  return (
    <li className="w-full max-w-80 xl:max-w-56">
      <div data-rarity={player.rarity} style={style} className="relative xl:h-84 xl:w-56">
        <div
          aria-hidden
          className="scout-card-glow pointer-events-none absolute inset-x-3 -top-2 -bottom-10"
        />
        {/* The scale sits outside the card itself: downloads capture the card at full size. */}
        <div className="xl:w-80 xl:origin-top-left xl:scale-70">
          <Link
            to="/{-$lang}/u/$username"
            params={{ lang, username: player.login }}
            aria-label={m.duel_open_card({ name: player.name })}
            className="card-lift relative block rounded-[28px] outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
          >
            <CardTilt>
              <PlayerCard player={player} occasion={occasion} />
            </CardTilt>
          </Link>
        </div>
      </div>
    </li>
  )
}
