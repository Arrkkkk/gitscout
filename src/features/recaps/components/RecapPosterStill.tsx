import type { CSSProperties } from "react"

import { Star, TrendingDown, TrendingUp } from "lucide-react"

import type { SeasonReport } from "@/types/season.types"
import { COUNTRY_FLAG_URLS } from "@/constants/country-flag.constants"
import type { RecapTheme } from "@/constants/recap-theme.constants"
import { DEFAULT_RECAP_THEME } from "@/constants/recap-theme.constants"

import { avatarSrc } from "@/helpers/avatar-src"
import { countryName } from "@/helpers/player-country"
import { growthPercent, number, percent } from "@/helpers/player-text"
import { seasonGrowth } from "@/helpers/season/season"
import { dailyCell, dailyLevels } from "@/helpers/season/season-story"
import type { SeasonStorySlide, SummaryFact } from "@/helpers/season/season-story"
import {
  capitalize,
  monthName,
  summaryLabel,
  weekdayName
} from "@/helpers/season/season-summary-text"

import { FlagImage } from "@/components/shared/FlagImage"
import { LanguageIcon } from "@/components/shared/icons/LanguageIcon"
import { SeasonStoryMark, SeasonStoryYear } from "@/features/recaps/components/SeasonStoryBrand"
import {
  SEASON_SHARE_ACCENT,
  SEASON_SHARE_TIER
} from "@/features/recaps/constants/season-share.constants"
import { STORY_FRAME } from "@/features/recaps/helpers/story-frame"
import * as m from "@/paraglide/messages.js"

/** Faint for a day without contributions, then the card's colour stronger with each shade. */
const CALENDAR_SHADES = ["8%", "32%", "55%", "78%", "100%"] as const

type RecapPosterStillProps = {
  /** The colour choice the picture is drawn in; the card\'s own colours by default. */
  theme?: RecapTheme
  report: SeasonReport
  slides: readonly SeasonStorySlide[]
}

/** How many languages the bar splits into; the rest would be slivers too thin to see. */
const POSTER_LANGUAGES = 4

/**
 * The recap as an editorial poster, with no cards: the year's count set huge in the card's colour over the
 * whole year day by day, then the year's moments read as lines of large type, the languages as one bar split
 * by share, and the standing and the stars on a ruled strip at the foot. Drawn at the story's 540×960 so it
 * saves the same way.
 */
export function RecapPosterStill({
  report,
  slides,
  theme = DEFAULT_RECAP_THEME
}: RecapPosterStillProps) {
  const { card, season } = report
  const year = season.year
  const facts = slides.find((slide) => slide.kind === "finale")?.facts ?? []
  const fact = <TKind extends SummaryFact["kind"]>(kind: TKind) =>
    facts.find((item): item is Extract<SummaryFact, { kind: TKind }> => item.kind === kind)
  const contributions = fact("contributions")
  const streak = fact("streak")
  const month = fact("month")
  const weekday = fact("weekday")
  const place = fact("place")
  const growth = season.previous ? seasonGrowth(season) : null
  const languages = (slides.find((slide) => slide.kind === "languages")?.languages ?? []).slice(
    0,
    POSTER_LANGUAGES
  )
  const languageTotal = languages.reduce((sum, language) => sum + language.share, 0)

  // Each moment reads as a line: the value large in the card's colour, what it is quieter after it.
  const moments = [
    month && { value: capitalize(monthName(month.month, year)), label: m.recap_cover_month() },
    weekday && {
      value: capitalize(weekdayName(weekday.day, "long")),
      label: summaryLabel(weekday)
    },
    streak && {
      value: m.recap_cover_days({ days: number(streak.value) }),
      label: m.recap_cover_streak()
    }
  ].filter((item) => item !== undefined)

  const style = {
    width: STORY_FRAME.width,
    height: STORY_FRAME.height,
    "--tier": theme.accent ?? SEASON_SHARE_TIER[card.rarity],
    "--accent": SEASON_SHARE_ACCENT,
    // The story frame's ink, which the brand row reads.
    "--ink": "#fff",
    "--ink-soft": "rgb(255 255 255 / 0.84)"
  } as CSSProperties

  return (
    <div
      style={style}
      data-ground={theme.ground}
      data-tiles={theme.tiles}
      className="season-share relative flex flex-col overflow-hidden text-white"
    >
      <div className="flex min-h-0 flex-1 flex-col gap-6 px-8 pt-[124px] pb-4">
        <div className="flex h-24 items-center gap-5">
          {/* A border on a wrapper, not a ring: Safari's image export draws box-shadow rings shifted and clipped. */}
          <span className="-m-1.5 shrink-0 rounded-[1.875rem] border-2 border-(--tier) p-1">
            <img
              src={avatarSrc(card.avatarUrl, 192)}
              alt=""
              crossOrigin="anonymous"
              width={96}
              height={96}
              className="block size-24 rounded-3xl object-cover"
            />
          </span>
          <div className="flex min-w-0 flex-col">
            <p
              // The headline style sets line-height 1 outside the utility layers; the extra room keeps
              // accents and descenders from being clipped.
              style={{ lineHeight: 1.2 }}
              className="season-share-headline shrink-0 truncate text-[40px]"
            >
              {card.name}
            </p>
            <p className="truncate font-mono text-base text-white/85">
              @{card.login} · {m.recap_card_title({ year })}
            </p>
          </div>
        </div>

        {/* As tall as the bento's cells, so the versions line up at the top and the foot side by side. */}
        <div className="flex h-[592px] flex-col justify-between">
          {contributions ? (
            <div className="flex flex-col gap-3">
              <div className="flex items-end justify-between gap-4">
                <div className="flex flex-col">
                  <p className="font-mono text-sm font-semibold tracking-widest text-white/70 uppercase">
                    {m.season_summary_contributions()}
                  </p>
                  <p
                    style={{ lineHeight: 0.9 }}
                    className="season-share-headline text-[112px] tracking-tight text-(--tier) tabular-nums"
                  >
                    {number(contributions.value)}
                  </p>
                </div>
                {growth !== null ? (
                  <div className="flex shrink-0 flex-col items-end pb-2">
                    <p className="flex items-center gap-1 text-3xl font-bold tabular-nums">
                      {growth >= 0 ? (
                        <TrendingUp aria-hidden className="size-6 text-(--tier)" />
                      ) : (
                        <TrendingDown aria-hidden className="size-6 text-white/70" />
                      )}
                      {growthPercent(Math.abs(growth))}
                    </p>
                    <p className="font-mono text-xs font-semibold tracking-wider text-white/70 uppercase">
                      {m.recap_cover_growth()}
                    </p>
                  </div>
                ) : null}
              </div>
              <YearCalendar daily={season.daily} year={year} />
            </div>
          ) : null}

          <ul className="flex flex-col gap-1.5">
            {moments.map((moment) => (
              <li key={moment.label} className="flex items-baseline gap-3">
                <span
                  style={{ lineHeight: 1.15 }}
                  className="season-share-headline text-[34px] text-(--tier)"
                >
                  {moment.value}
                </span>
                <span className="text-xl font-medium text-white/75 lowercase">{moment.label}</span>
              </li>
            ))}
          </ul>

          {languages.length > 0 ? (
            <div className="flex flex-col gap-3">
              <p className="font-mono text-sm font-semibold tracking-widest text-white/70 uppercase">
                {m.season_summary_languages()}
              </p>
              {/* One bar split by share, the main language in full colour and each next one fainter. */}
              <div className="flex h-3 gap-1 overflow-hidden">
                {languages.map((language, index) => (
                  <span
                    key={language.name}
                    style={{
                      flexGrow: language.share,
                      backgroundColor: `color-mix(in srgb, var(--tier) ${100 - index * 22}%, transparent)`
                    }}
                    className="rounded-full"
                  />
                ))}
              </div>
              <ul className="grid grid-cols-2 gap-x-6 gap-y-2">
                {languages.map((language) => (
                  <li key={language.name} className="flex items-center gap-2 text-lg font-bold">
                    <LanguageIcon name={language.name} loading="eager" className="size-5" />
                    <span className="min-w-0 truncate">{language.name}</span>
                    <span className="ml-auto font-mono text-base font-medium text-white/70 tabular-nums">
                      {percent(Math.round((language.share / languageTotal) * 100))}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {/* The standing and the stars on a ruled strip, as the poster's credits. */}
          <div className="grid grid-cols-2 border-y border-white/25">
            {place ? (
              <div className="flex flex-col gap-1 border-r border-white/25 py-3 pr-4">
                <p className="flex items-center gap-2 text-3xl font-bold tabular-nums">
                  #{number(place.rank)}
                  {place.country ? (
                    <FlagImage
                      src={COUNTRY_FLAG_URLS[place.country]}
                      label={countryName(place.country)}
                      loading="eager"
                      className="h-5 w-auto rounded-xs"
                    />
                  ) : null}
                </p>
                <p className="truncate font-mono text-xs font-semibold tracking-wider text-white/70 uppercase">
                  {place.position} ·{" "}
                  {place.country ? countryName(place.country) : m.recap_cover_world()}
                </p>
              </div>
            ) : null}
            <div className={place ? "flex flex-col gap-1 py-3 pl-6" : "flex flex-col gap-1 py-3"}>
              <p className="flex items-center gap-2 text-3xl font-bold tabular-nums">
                <Star aria-hidden className="size-6 fill-(--tier) text-(--tier)" />
                {number(report.player.career.stars)}
              </p>
              <p className="font-mono text-xs font-semibold tracking-wider text-white/70 uppercase">
                {m.recap_cover_stars()}
              </p>
            </div>
          </div>
        </div>
      </div>
      <div className="absolute inset-x-0 bottom-0 flex items-center justify-between px-8 pb-6">
        <SeasonStoryMark />
        <SeasonStoryYear year={year} />
      </div>
    </div>
  )
}

/**
 * The whole year day by day, a column a week, Monday on top, as GitHub draws it: each day in the card's
 * colour by how busy it was, the days still to come left faint.
 */
function YearCalendar({ daily, year }: { daily: readonly number[]; year: number }) {
  const levels = dailyLevels(daily)
  const days = new Date(Date.UTC(year, 1, 29)).getUTCMonth() === 1 ? 366 : 365
  const columns = dailyCell(days - 1, year).column + 1
  return (
    <div
      aria-hidden
      style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
      className="grid grid-rows-7 gap-[2px]"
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
                  : `color-mix(in srgb, var(--tier) ${CALENDAR_SHADES[level]}, transparent)`
            }}
            className="aspect-square rounded-[2px]"
          />
        )
      })}
    </div>
  )
}
