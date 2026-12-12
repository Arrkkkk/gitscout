import type { CSSProperties } from "react"

import type { SeasonReport } from "@/types/season.types"
import { COUNTRY_FLAG_URLS } from "@/constants/country-flag.constants"
import type { RecapTheme } from "@/constants/recap-theme.constants"
import { darkInk, DEFAULT_RECAP_THEME } from "@/constants/recap-theme.constants"

import { countryName } from "@/helpers/player-country"
import { number } from "@/helpers/player-text"
import type { SeasonStorySlide, SummaryFact } from "@/helpers/season/season-story"
import { capitalize, monthName } from "@/helpers/season/season-summary-text"

import { FlagImage } from "@/components/shared/FlagImage"
import { PlayerCard } from "@/components/shared/player/PlayerCard"
import { SeasonStoryMark, SeasonStoryYear } from "@/features/recaps/components/SeasonStoryBrand"
import {
  SEASON_SHARE_ACCENT,
  SEASON_SHARE_TIER
} from "@/features/recaps/constants/season-share.constants"
import { STORY_FRAME } from "@/features/recaps/helpers/story-frame"
import * as m from "@/paraglide/messages.js"

type RecapCardStillProps = {
  /** The colour choice the picture is drawn in; the card\'s own colours by default. */
  theme?: RecapTheme
  report: SeasonReport
  slides: readonly SeasonStorySlide[]
}

/**
 * The recap with the player card up front: the name over the card at its own full size, then only three of
 * the year's numbers on a ruled strip, so the card has the room. Starts and ends where the other versions do,
 * drawn at the story's 540×960 so it saves the same way.
 */
export function RecapCardStill({
  report,
  slides,
  theme = DEFAULT_RECAP_THEME
}: RecapCardStillProps) {
  const { card, season } = report
  const year = season.year
  const facts = slides.find((slide) => slide.kind === "finale")?.facts ?? []
  const fact = <TKind extends SummaryFact["kind"]>(kind: TKind) =>
    facts.find((item): item is Extract<SummaryFact, { kind: TKind }> => item.kind === kind)
  const contributions = fact("contributions")
  const month = fact("month")
  const place = fact("place")

  const strip = [
    contributions && {
      key: "contributions",
      value: number(contributions.value),
      label: m.season_summary_contributions()
    },
    month && {
      key: "month",
      value: capitalize(monthName(month.month, year)),
      label: m.recap_cover_month()
    },
    place && {
      key: "place",
      value: (
        <>
          #{number(place.rank)}
          {place.country ? (
            <FlagImage
              src={COUNTRY_FLAG_URLS[place.country]}
              label={countryName(place.country)}
              loading="eager"
              className="h-5 w-auto rounded-xs"
            />
          ) : null}
        </>
      ),
      label: `${place.position} · ${place.country ? countryName(place.country) : m.recap_cover_world()}`
    }
  ].filter((item) => item !== undefined)

  const style = {
    width: STORY_FRAME.width,
    height: STORY_FRAME.height,
    "--tier": theme.accent ?? SEASON_SHARE_TIER[card.rarity],
    "--accent": SEASON_SHARE_ACCENT,
    // The picture's ink, which the brand row reads too: dark on the light paper.
    ...(darkInk(theme)
      ? {
          "--ink": "#0a0a0a",
          "--ink-soft": "rgb(10 10 10 / 0.72)",
          "--rule": "rgb(10 10 10 / 0.2)",
          "--eyebrow": "rgb(10 10 10 / 0.72)",
          "--dot": "rgb(0 0 0 / 0.12)"
        }
      : {
          "--ink": "#fff",
          "--ink-soft": "rgb(255 255 255 / 0.84)",
          "--rule": "rgb(255 255 255 / 0.25)",
          "--eyebrow": "var(--tier)"
        })
  } as CSSProperties

  return (
    <div
      style={style}
      data-ground={theme.ground}
      data-tiles={theme.tiles}
      className="season-share relative flex flex-col overflow-hidden text-(--ink)"
    >
      {/* The same fixed top as the other versions, so side by side they all start at one height. */}
      <div className="flex min-h-0 flex-1 flex-col gap-6 px-8 pt-[124px] pb-4">
        {/* Where the others have the photo and name: the card already shows those, so this row says what the
            picture is, the player's year of code on GitHub. */}
        <div className="flex h-24 flex-col items-center justify-center text-center">
          <p className="truncate font-mono text-base font-semibold text-(--eyebrow)">
            @{card.login} · GitHub
          </p>
          <p
            // The headline style sets line-height 1 outside the utility layers; the extra room keeps accents
            // and descenders from being clipped.
            style={{ lineHeight: 1.2 }}
            className="season-share-headline truncate text-[40px]"
          >
            {m.recap_card_title({ year })}
          </p>
        </div>

        {/* As tall as the bento's cells, so the versions line up at the top and the foot side by side. */}
        <div className="flex h-[592px] flex-col justify-between">
          <div className="relative flex justify-center">
            {/* A soft neutral light behind the card, so it stands off the dark; the light paper
                needs none. */}
            {darkInk(theme) ? null : (
              <div
                aria-hidden
                style={{
                  background: "radial-gradient(closest-side, rgb(255 255 255 / 0.06), transparent)"
                }}
                className="absolute inset-x-0 -inset-y-6"
              />
            )}
            <div className="relative">
              {/* The year's picture shows the card by its rarity: a Hall of Fame face could stop being true. */}
              <PlayerCard player={card} plain />
            </div>
          </div>

          <div
            style={{ gridTemplateColumns: `repeat(${strip.length}, minmax(0, 1fr))` }}
            className="grid divide-x divide-(--rule) border-y border-(--rule)"
          >
            {strip.map((item) => (
              <div
                key={item.key}
                className="flex min-w-0 flex-col gap-1 px-4 py-3 first:pl-0 last:pr-0"
              >
                <p className="flex items-center gap-2 text-[26px] leading-tight font-bold whitespace-nowrap tabular-nums">
                  {item.value}
                </p>
                <p className="truncate font-mono text-[11px] font-semibold tracking-wider text-(--ink-soft) uppercase">
                  {item.label}
                </p>
              </div>
            ))}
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
