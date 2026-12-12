import type { CSSProperties, ReactNode } from "react"

import type { SeasonReport } from "@/types/season.types"
import { COUNTRY_FLAG_URLS } from "@/constants/country-flag.constants"
import type { RecapTheme } from "@/constants/recap-theme.constants"
import { DEFAULT_RECAP_THEME } from "@/constants/recap-theme.constants"

import { avatarSrc } from "@/helpers/avatar-src"
import { countryName } from "@/helpers/player-country"
import { growthPercent, number, percent } from "@/helpers/player-text"
import { seasonGrowth } from "@/helpers/season/season"
import type { SeasonStorySlide, SummaryFact } from "@/helpers/season/season-story"
import { capitalize, monthName, weekdayName } from "@/helpers/season/season-summary-text"

import { FlagImage } from "@/components/shared/FlagImage"
import { SeasonStoryMark, SeasonStoryYear } from "@/features/recaps/components/SeasonStoryBrand"
import {
  SEASON_SHARE_ACCENT,
  SEASON_SHARE_TIER
} from "@/features/recaps/constants/season-share.constants"
import { STORY_FRAME } from "@/features/recaps/helpers/story-frame"
import * as m from "@/paraglide/messages.js"

/** The eight block heights a month's bar can take, lowest to highest. */
const SPARK_BLOCKS = "▁▂▃▄▅▆▇█"
/** How many cells a language's bar has; its share fills that many. */
const BAR_CELLS = 12
const TERMINAL_LANGUAGES = 4
const TERMINAL_REPOS = 3

type RecapTerminalStillProps = {
  /** The colour choice the picture is drawn in; the card\'s own colours by default. */
  theme?: RecapTheme
  report: SeasonReport
  slides: readonly SeasonStorySlide[]
}

/**
 * The recap as code: one editor window holding the year as a YAML file, keys in English as code would have
 * them and values in the page's language, numbers in the card's colour, the months as a row of block
 * characters and the languages as text bars. Starts and ends where the other versions do, drawn at the
 * story's 540×960 so it saves the same way.
 */
export function RecapTerminalStill({
  report,
  slides,
  theme = DEFAULT_RECAP_THEME
}: RecapTerminalStillProps) {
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
  const monthly = slides.find((slide) => slide.kind === "month")?.monthly ?? []
  const languages = (slides.find((slide) => slide.kind === "languages")?.languages ?? []).slice(
    0,
    TERMINAL_LANGUAGES
  )
  const languageTotal = languages.reduce((sum, language) => sum + language.share, 0)
  const repos = report.repos.slice(0, TERMINAL_REPOS)

  const fields: { key: string; value: ReactNode }[] = [
    contributions && {
      key: "contributions",
      value: (
        <>
          <Num>{number(contributions.value)}</Num>
          {growth !== null ? (
            <span className="text-white/55">
              {" "}
              # {growth >= 0 ? "▲" : "▼"} {growthPercent(Math.abs(growth))}
            </span>
          ) : null}
        </>
      )
    },
    streak && {
      key: "streak",
      value: <Num>{m.recap_cover_days({ days: number(streak.value) })}</Num>
    },
    month && {
      key: "best_month",
      value: <Text>{capitalize(monthName(month.month, year))}</Text>
    },
    weekday && {
      key: "busiest_day",
      value: <Text>{capitalize(weekdayName(weekday.day, "long"))}</Text>
    },
    place && {
      key: "rank",
      value: (
        <span className="inline-flex items-center gap-2">
          <Num>#{number(place.rank)}</Num>
          {place.country ? (
            <FlagImage
              src={COUNTRY_FLAG_URLS[place.country]}
              label={countryName(place.country)}
              loading="eager"
              className="h-3.5 w-auto rounded-xs"
            />
          ) : null}
          <span className="text-white/55">
            # {place.position} ·{" "}
            {place.country ? countryName(place.country) : m.recap_cover_world()}
          </span>
        </span>
      )
    },
    { key: "stars", value: <Num>{number(report.player.career.stars)}</Num> }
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
      {/* The same fixed top as the other versions, so side by side they all start at one height. */}
      <div className="flex min-h-0 flex-1 flex-col px-8 pt-[124px] pb-4">
        {/* As tall as the other versions' content, so they line up at the top and the foot side by side. */}
        <div className="flex h-[712px] flex-col overflow-hidden rounded-2xl bg-neutral-950/80 ring-1 ring-white/15 backdrop-blur-sm">
          <div className="flex h-12 shrink-0 items-center gap-3 border-b border-white/10 px-4">
            <span aria-hidden className="flex gap-1.5">
              {[0, 1, 2].map((dot) => (
                <span key={dot} className="size-3 rounded-full bg-white/20" />
              ))}
            </span>
            <span className="ml-1 flex min-w-0 items-center gap-2 font-mono text-sm text-white/70">
              <img
                src={avatarSrc(card.avatarUrl, 64)}
                alt=""
                crossOrigin="anonymous"
                width={20}
                height={20}
                className="size-5 shrink-0 rounded-full object-cover"
              />
              <span className="truncate">
                {card.login}/recap-{year}.yml
              </span>
            </span>
          </div>

          <div className="flex min-h-0 flex-1 flex-col justify-between px-5 py-5 font-mono text-[17px] leading-[1.55]">
            <div>
              <p className="truncate">
                <span className="text-(--tier)">$</span> gitscout recap @{card.login} --{year}
              </p>
              <p className="truncate text-white/55">
                # {card.name} · {card.position}
              </p>
            </div>

            <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3">
              {fields.map((field) => (
                <div key={field.key} className="contents">
                  <dt className="text-white/55">{field.key}:</dt>
                  <dd className="min-w-0 truncate">{field.value}</dd>
                </div>
              ))}
            </dl>

            {monthly.length > 0 ? (
              <div>
                <p className="text-white/55">months:</p>
                <p
                  aria-hidden
                  className="pl-4 text-[34px] leading-none tracking-[0.1em] text-(--tier)"
                >
                  {spark(monthly)}
                </p>
              </div>
            ) : null}

            {languages.length > 0 ? (
              <div>
                <p className="text-white/55">languages:</p>
                {languages.map((language) => {
                  const share = language.share / languageTotal
                  const filled = Math.max(1, Math.round(share * BAR_CELLS))
                  return (
                    <p key={language.name} className="flex gap-3 pl-4">
                      <span className="w-28 truncate">{language.name}</span>
                      <span aria-hidden>
                        <span className="text-(--tier)">{"█".repeat(filled)}</span>
                        <span className="text-white/15">{"░".repeat(BAR_CELLS - filled)}</span>
                      </span>
                      <span className="ml-auto text-white/55 tabular-nums">
                        {percent(Math.round(share * 100))}
                      </span>
                    </p>
                  )
                })}
              </div>
            ) : null}

            {repos.length > 0 ? (
              <div>
                <p className="text-white/55">repos:</p>
                {repos.map((name) => (
                  <p key={name} className="truncate pl-4">
                    <span className="text-white/55">- </span>
                    {name}
                  </p>
                ))}
              </div>
            ) : null}

            <p>
              <span className="text-(--tier)">$</span>{" "}
              <span
                aria-hidden
                className="inline-block h-[1.1em] w-[0.6em] translate-y-[0.2em] bg-white/80"
              />
            </p>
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

/** A value that reads as text. */
function Text({ children }: { children: ReactNode }) {
  return <span className="text-white">{children}</span>
}

/** A value that reads as a number, in the card's colour. */
function Num({ children }: { children: ReactNode }) {
  return <span className="font-bold text-(--tier) tabular-nums">{children}</span>
}

/** The months as block characters, each as high as its share of the busiest month; an empty month is lowest. */
function spark(monthly: readonly number[]): string {
  const top = Math.max(...monthly, 1)
  return monthly
    .map((count) => SPARK_BLOCKS[Math.round((count / top) * (SPARK_BLOCKS.length - 1))] ?? "▁")
    .join("")
}
