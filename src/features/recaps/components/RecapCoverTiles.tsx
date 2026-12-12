import type { CSSProperties, ReactNode } from "react"

import { Globe, TrendingDown, TrendingUp } from "lucide-react"

import type { Rarity } from "@/types/player.types"
import type { SeasonReport } from "@/types/season.types"
import { COUNTRY_FLAG_URLS } from "@/constants/country-flag.constants"

import { countryName } from "@/helpers/player-country"
import { growthPercent, number } from "@/helpers/player-text"
import { seasonGrowth } from "@/helpers/season/season"
import type { SeasonStorySlide, SummaryFact } from "@/helpers/season/season-story"
import { capitalize, monthName, summaryLabel } from "@/helpers/season/season-summary-text"

import { CardTilt } from "@/components/shared/player/CardTilt"
import * as m from "@/paraglide/messages.js"

type StatCardData = {
  key: string
  value: string
  /** Set smaller beside the value; when missing, a trailing word of the value is used ("49 gün"). */
  unit?: string
  /** A small picture after the value, such as the flag of the country a rank is counted in. */
  badge?: ReactNode
  label: string
}

/** How many numbers the hero shows. */
const HERO_CARDS = 4

/** A number with a word after it ("49 gün") splits so the number can lead; a word alone stays whole. */
const NUMBER_AND_UNIT = /^([\d.,\s]*\d)\s*(.*)$/u

/**
 * The year's headline numbers on four small cards, picked in order of what a person most wants to see about
 * their own year: how much (contributions), against last year (the change, a fall as plainly as a rise), where
 * they stand (the rank in their field, in their country when it has enough players, else everywhere) and how
 * steady (the longest streak). Whoever lacks one (no last year, no rank) gets the next: the stars, then the
 * best month. The year's values come from the story's summary lines, so the page, the story and the pictures
 * agree; stars are the card's career total.
 */
export function RecapCoverTiles({
  report,
  slides
}: {
  report: SeasonReport
  slides: readonly SeasonStorySlide[]
}) {
  const { season } = report
  const year = season.year
  const facts = slides.find((slide) => slide.kind === "finale")?.facts ?? []
  const fact = <TKind extends SummaryFact["kind"]>(kind: TKind) =>
    facts.find((item): item is Extract<SummaryFact, { kind: TKind }> => item.kind === kind)
  const contributions = fact("contributions")
  const streak = fact("streak")
  const month = fact("month")
  const place = fact("place")
  const growth = season.previous ? seasonGrowth(season) : null

  // Shorter labels than the story's: they sit on the card's nameplate band, above the number.
  const candidates: (StatCardData | false | undefined | null)[] = [
    contributions && {
      key: "contributions",
      value: number(contributions.value),
      label: m.season_summary_contributions()
    },
    growth !== null && {
      key: "growth",
      value: growthPercent(growth),
      label: m.recap_cover_growth(),
      // The arrow beside the number says which way; a plus would only crowd it.
      badge:
        growth < 0 ? (
          <TrendingDown aria-hidden className="size-[0.5em]" />
        ) : (
          <TrendingUp aria-hidden className="size-[0.5em]" />
        )
    },
    place && {
      key: "place",
      value: `#${number(place.rank)}`,
      // Where the rank is counted, so a place among a country's players never reads as a world one: the
      // country's flag, or the globe for a rank among everyone.
      badge: place.country ? (
        <img
          src={COUNTRY_FLAG_URLS[place.country]}
          alt={countryName(place.country)}
          width={30}
          height={20}
          className="h-[0.42em] w-auto rounded-[2px]"
        />
      ) : (
        <Globe aria-label={m.recap_cover_world()} className="size-[0.42em]" />
      ),
      label: summaryLabel(place)
    },
    streak && {
      key: "streak",
      value: m.recap_cover_days({ days: number(streak.value) }),
      label: m.recap_cover_streak()
    },
    {
      key: "stars",
      value: number(report.player.career.stars),
      label: m.recap_cover_stars()
    },
    month && {
      key: "month",
      value: capitalize(monthName(month.month, year)),
      label: m.recap_cover_month()
    }
  ]
  const cards = candidates
    .filter((card): card is StatCardData => Boolean(card))
    .slice(0, HERO_CARDS)

  return (
    <ul
      aria-label={m.recap_cover_summary_label()}
      className="mx-auto grid w-full max-w-sm grid-cols-2 gap-3 sm:max-w-2xl sm:grid-cols-4"
    >
      {cards.map((card) => (
        <li key={card.key}>
          <CardTilt>
            <StatCard card={card} rarity={report.card.rarity} />
          </CardTilt>
        </li>
      ))}
    </ul>
  )
}

/** Largest a value is set: the hero's heading leads, the numbers back it up. */
const VALUE_MAX_REM = 2.25

/**
 * Type size from the space the face leaves for it (a size container query), so any value fills the card without
 * running past it: a mono figure is about 0.58em wide at this tracking, a unit beside the number is set smaller
 * so its letters count for less, and the height caps short values on a landscape card.
 */
function valueStyle(main: string, unit: string): CSSProperties {
  const ems = (main.length + unit.length * 0.45) * 0.58
  return {
    fontSize: `min(${VALUE_MAX_REM}rem, calc(100cqw / ${ems.toFixed(2)}), 90cqh)`
  }
}

/**
 * One number as a landscape card from the person's own deck: the same metal frame, face, dot texture and finish
 * as their player card, the label along the top, and the number set like the card's rating below.
 */
function StatCard({ card, rarity }: { card: StatCardData; rarity: Rarity }) {
  const [, figure, trailing] = card.unit ? [] : (NUMBER_AND_UNIT.exec(card.value) ?? [])
  const main = figure ?? card.value
  const unit = card.unit ?? trailing

  return (
    <div
      data-rarity={rarity}
      // Flatter on a phone, so the whole first block (down to the star link) fits the first screen.
      className="scout-card relative flex aspect-2/1 w-full flex-col overflow-hidden rounded-[16px] p-1 sm:aspect-3/2"
    >
      <div
        aria-hidden
        className="scout-card-foil pointer-events-none absolute inset-0 rounded-[16px]"
      />
      <div className="scout-card-inner relative flex min-h-0 flex-1 flex-col rounded-[12px] px-3 pt-3 pb-2.5">
        <div
          aria-hidden
          className="scout-card-texture pointer-events-none absolute inset-0 rounded-[12px]"
        />
        <div
          aria-hidden
          className="scout-card-finish pointer-events-none absolute inset-0 rounded-[12px]"
        />

        <div className="relative flex items-center gap-2">
          <p className="min-w-0 truncate text-[10px] font-semibold tracking-wider uppercase">
            {card.label}
          </p>
        </div>

        <p
          style={{ containerType: "size" }}
          className="relative flex min-h-0 flex-1 items-center justify-center"
        >
          <span
            // A badge takes about as much room as two small letters, so it is counted as such.
            style={valueStyle(main, card.badge ? `${unit ?? ""}    ` : (unit ?? ""))}
            className="scout-card-accent inline-flex items-baseline leading-none font-bold tracking-tighter whitespace-nowrap tabular-nums"
          >
            {main}
            {/* The suffix scales with the number and sits on its baseline, a step back from it. */}
            {unit ? (
              <span className="ms-[0.18em] text-[0.42em] tracking-normal">{unit}</span>
            ) : null}
            {card.badge ? (
              <span className="ms-[0.2em] inline-flex items-center">{card.badge}</span>
            ) : null}
          </span>
        </p>

        {/* Light that follows the pointer, as on the showcase cards. */}
        <div
          aria-hidden
          className="scout-card-glare pointer-events-none absolute inset-0 rounded-[12px]"
        />
      </div>
    </div>
  )
}
