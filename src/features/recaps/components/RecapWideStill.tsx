import type { CSSProperties, ReactNode } from "react"

import { TrendingDown, TrendingUp } from "lucide-react"

import type { SeasonReport } from "@/types/season.types"
import { PLAYER_CARD_SIZE } from "@/constants/card-size.constants"
import { COUNTRY_FLAG_URLS } from "@/constants/country-flag.constants"
import { RECAP_VOLT } from "@/constants/recap-theme.constants"

import { countryName } from "@/helpers/player-country"
import { growthPercent, number } from "@/helpers/player-text"
import { seasonGrowth } from "@/helpers/season/season"
import { dailyCell, dailyLevels } from "@/helpers/season/season-story"
import type { SeasonStorySlide, SummaryFact } from "@/helpers/season/season-story"
import { capitalize, monthName } from "@/helpers/season/season-summary-text"

import { FlagImage } from "@/components/shared/FlagImage"
import { PlayerCard } from "@/components/shared/player/PlayerCard"
import { SeasonStoryMark, SeasonStoryYear } from "@/features/recaps/components/SeasonStoryBrand"
import {
  SEASON_SHARE_ACCENT,
  SEASON_SHARE_TIER
} from "@/features/recaps/constants/season-share.constants"
import * as m from "@/paraglide/messages.js"

/** The link preview's size: wide, as feeds and LinkedIn show a shared link. */
export const WIDE_FRAME = { width: 1600, height: 840 } as const

/** How much larger than its own 320×480 the card is drawn, so it fills the picture's height. */
const CARD_SCALE = 1.35
const CALENDAR_SHADES = ["8%", "32%", "55%", "78%", "100%"] as const

type RecapWideStillProps = {
  report: SeasonReport
  slides: readonly SeasonStorySlide[]
}

/**
 * The wide recap picture on the page: the player card large on the left, beside it the year in one fixed
 * colour, the count huge, the whole year day by day and the rest on a ruled strip. The link preview draws the
 * same picture on the server (OgRecapImage).
 */
export function RecapWideStill({ report, slides }: RecapWideStillProps) {
  const { card, season } = report
  const year = season.year
  const facts = slides.find((slide) => slide.kind === "finale")?.facts ?? []
  const fact = <TKind extends SummaryFact["kind"]>(kind: TKind) =>
    facts.find((item): item is Extract<SummaryFact, { kind: TKind }> => item.kind === kind)
  const year_ = {
    contributions: fact("contributions"),
    streak: fact("streak"),
    month: fact("month"),
    weekday: fact("weekday"),
    place: fact("place"),
    languages: fact("languages")?.names ?? [],
    growth: season.previous ? seasonGrowth(season) : null,
    stars: report.player.career.stars,
    year
  }

  const style = {
    width: WIDE_FRAME.width,
    height: WIDE_FRAME.height,
    "--tier": SEASON_SHARE_TIER[card.rarity],
    // The year beside the card in one colour whatever the rarity: the card already says which it is. Volt sits
    // outside the metals' yellow-orange, so it reads apart from gold and bronze and does not fade beside silver.
    "--mark": RECAP_VOLT,
    "--accent": SEASON_SHARE_ACCENT,
    "--ink": "#fff",
    "--ink-soft": "rgb(255 255 255 / 0.84)"
  } as CSSProperties

  return (
    <div
      style={style}
      data-ground="glow"
      className="season-share relative flex flex-col overflow-hidden text-white"
    >
      <div className="flex min-h-0 flex-1 items-center gap-16 px-20 pt-10 pb-20">
        <div
          style={{
            width: PLAYER_CARD_SIZE.width * CARD_SCALE,
            height: PLAYER_CARD_SIZE.height * CARD_SCALE
          }}
          className="relative shrink-0"
        >
          {/* A soft neutral light behind the card, so it stands off the dark. */}
          <div
            aria-hidden
            style={{
              background: "radial-gradient(closest-side, rgb(255 255 255 / 0.06), transparent)"
            }}
            className="absolute -inset-16"
          />
          <div
            style={{ transform: `scale(${CARD_SCALE})` }}
            className="absolute top-0 left-0 origin-top-left"
          >
            {/* The year's picture shows the card by its rarity: a Hall of Fame face could stop being true. */}
            <PlayerCard player={card} plain />
          </div>
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-8">
          <Heading report={report} />
          <EditorialSide report={report} data={year_} />
        </div>
      </div>
      <div className="absolute inset-x-0 bottom-0 flex origin-bottom items-center justify-between px-20 pb-10 [&_img]:size-7 [&_p]:text-xl">
        <SeasonStoryMark />
        <SeasonStoryYear year={year} />
      </div>
    </div>
  )
}

type WideData = {
  contributions: Extract<SummaryFact, { kind: "contributions" }> | undefined
  streak: Extract<SummaryFact, { kind: "streak" }> | undefined
  month: Extract<SummaryFact, { kind: "month" }> | undefined
  weekday: Extract<SummaryFact, { kind: "weekday" }> | undefined
  place: Extract<SummaryFact, { kind: "place" }> | undefined
  languages: string[]
  growth: number | null
  stars: number
  year: number
}

type SideProps = { report: SeasonReport; data: WideData }

/** The rank with the country's flag after it, or alone for a place among everyone. */
function Rank({ place, flagClass }: { place: NonNullable<WideData["place"]>; flagClass: string }) {
  return (
    <span className="inline-flex items-center gap-3">
      #{number(place.rank)}
      {place.country ? (
        <FlagImage
          src={COUNTRY_FLAG_URLS[place.country]}
          label={countryName(place.country)}
          loading="eager"
          className={flagClass}
        />
      ) : null}
    </span>
  )
}

function placeLabel(place: NonNullable<WideData["place"]>): string {
  return `${place.position} · ${place.country ? countryName(place.country) : m.recap_cover_world()}`
}

/** The handle and what the picture is, over the year. */
function Heading({ report }: { report: SeasonReport }) {
  return (
    <div className="flex flex-col gap-1">
      <p className="truncate font-mono text-2xl font-semibold text-(--mark)">
        @{report.card.login} · GitHub
      </p>
      <p style={{ lineHeight: 1.15 }} className="season-share-headline text-[64px]">
        {m.recap_card_title({ year: report.season.year })}
      </p>
    </div>
  )
}

/** The year's other numbers, each a big value over a quiet label. */
function stripItems(data: WideData): { key: string; label: string; value: ReactNode }[] {
  return [
    data.streak && {
      key: "streak",
      label: m.recap_cover_streak(),
      value: m.recap_cover_days({ days: number(data.streak.value) })
    },
    data.month && {
      key: "month",
      label: m.recap_cover_month(),
      value: capitalize(monthName(data.month.month, data.year))
    },
    data.place && {
      key: "place",
      label: placeLabel(data.place),
      value: <Rank place={data.place} flagClass="h-6 w-auto rounded-xs" />
    },
    { key: "stars", label: m.recap_cover_stars(), value: number(data.stars) }
  ].filter((item) => item !== undefined)
}

/** The count huge in the card's colour, with the change against last year beside it. */
function BigCount({ data, size = "text-[150px]" }: { data: WideData; size?: string }) {
  if (!data.contributions) return null
  return (
    <div className="flex items-end gap-8">
      <p
        style={{ lineHeight: 0.85 }}
        className={`season-share-headline ${size} tracking-tight text-(--mark) tabular-nums`}
      >
        {number(data.contributions.value)}
      </p>
      <div className="flex flex-col gap-1 pb-3">
        <p className="font-mono text-xl font-semibold tracking-widest text-white/70 uppercase">
          {m.season_summary_contributions()}
        </p>
        {data.growth !== null ? <Growth growth={data.growth} /> : null}
      </div>
    </div>
  )
}

function Growth({ growth }: { growth: number }) {
  return (
    <p className="flex items-center gap-2 text-3xl font-bold tabular-nums">
      {growth >= 0 ? (
        <TrendingUp aria-hidden className="size-7 text-(--mark)" />
      ) : (
        <TrendingDown aria-hidden className="size-7 text-white/70" />
      )}
      {growthPercent(Math.abs(growth))}
      <span className="text-xl font-medium text-white/70">{m.recap_cover_growth()}</span>
    </p>
  )
}

/** The year's numbers in a row between two rules, split by thin lines. */
function Strip({ data }: { data: WideData }) {
  const strip = stripItems(data)
  return (
    <div
      style={{ gridTemplateColumns: `repeat(${strip.length}, minmax(0, 1fr))` }}
      className="grid divide-x divide-white/25 border-y border-white/25"
    >
      {strip.map((item) => (
        <div key={item.key} className="flex min-w-0 flex-col gap-1 px-5 py-4 first:pl-0 last:pr-0">
          <p className="flex items-center text-[34px] leading-tight font-bold whitespace-nowrap tabular-nums">
            {item.value}
          </p>
          <p className="truncate font-mono text-sm font-semibold tracking-wider text-white/70 uppercase">
            {item.label}
          </p>
        </div>
      ))}
    </div>
  )
}

/** The count huge, the whole year day by day, the rest on a rule. */
function EditorialSide({ report, data }: SideProps) {
  return (
    <div className="flex flex-col gap-6">
      <BigCount data={data} />
      <YearCalendar daily={report.season.daily} year={data.year} />
      <Strip data={data} />
    </div>
  )
}

/** The whole year day by day, a column a week, Monday on top, in the card's colour by how busy each was. */
function YearCalendar({ daily, year }: { daily: readonly number[]; year: number }) {
  const levels = dailyLevels(daily)
  const days = new Date(Date.UTC(year, 1, 29)).getUTCMonth() === 1 ? 366 : 365
  const columns = dailyCell(days - 1, year).column + 1
  return (
    <div
      aria-hidden
      style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
      className="grid grid-rows-7 gap-[3px]"
    >
      {Array.from({ length: days }, (_, day) => {
        const cell = dailyCell(day, year)
        const level = levels[day]
        return (
          <span
            key={day}
            style={{
              gridColumn: cell.column + 1,
              gridRow: cell.row + 1,
              backgroundColor:
                level === undefined
                  ? "rgb(255 255 255 / 0.04)"
                  : `color-mix(in srgb, var(--mark) ${CALENDAR_SHADES[level]}, transparent)`
            }}
            className="aspect-square rounded-[3px]"
          />
        )
      })}
    </div>
  )
}
