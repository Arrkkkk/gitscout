import type { CSSProperties, ReactNode } from "react"

import { cn } from "cn"

import type { Rarity } from "@/types/player.types"
import type { SeasonReport } from "@/types/season.types"
import { COUNTRY_FLAG_URLS } from "@/constants/country-flag.constants"
import { LANGUAGE_ICONS, LIGHT_LANGUAGE_ICONS } from "@/constants/language-icons.constants"
import type { RecapTheme } from "@/constants/recap-theme.constants"
import { DEFAULT_RECAP_THEME } from "@/constants/recap-theme.constants"

import { avatarSrc } from "@/helpers/avatar-src"
import { countryName } from "@/helpers/player-country"
import { growthPercent, number } from "@/helpers/player-text"
import { seasonGrowth } from "@/helpers/season/season"
import type { SeasonStorySlide, SummaryFact } from "@/helpers/season/season-story"
import { capitalize, monthName, weekdayName } from "@/helpers/season/season-summary-text"
import { sparklinePaths } from "@/helpers/sparkline"

import { FlagImage } from "@/components/shared/FlagImage"
import { LanguageIcon } from "@/components/shared/icons/LanguageIcon"
import { SeasonStoryMark, SeasonStoryYear } from "@/features/recaps/components/SeasonStoryBrand"
import {
  SEASON_SHARE_ACCENT,
  SEASON_SHARE_TIER
} from "@/features/recaps/constants/season-share.constants"
import { STORY_FRAME } from "@/features/recaps/helpers/story-frame"
import * as m from "@/paraglide/messages.js"

const SPARK = { width: 300, height: 64 }

/** The cells' width inside the picture's side padding, plus room for the photo's ring, so a bare bento lays out as the picture's. */
const BARE_WIDTH = STORY_FRAME.width - 2 * 32 + 16

/** Columns each cell takes when a row of the six-column grid holds one, two or three of them. */
const ROW_SPANS: Record<number, string> = {
  1: "col-span-6",
  2: "col-span-3",
  3: "col-span-2"
}

/** The first row's height under the name, so the bento ends where the other pictures' content does. */
const FIRST_ROW = "h-[131px] min-h-0"

/** Room under the weekly line, so its quiet weeks sit above the cell's floor with the fill running under them. */
const SPARK_FLOOR = 14

type RecapBentoStillProps = {
  /** The colour choice the picture is drawn in; the card's own colours by default. */
  theme?: RecapTheme
  report: SeasonReport
  slides: readonly SeasonStorySlide[]
  /**
   * Only the photo row and the cells, at the content's own height, with no ground, padding or footer: the
   * live story scales this to fill its room, its own top bar already says the site and the year.
   */
  bare?: boolean
}

/**
 * The recap's summary as an upright story picture without the player card: the
 * person's photo and card line, then the year's numbers as a bento of small cards from their own deck (the
 * card's metal, face and finish): the year's count beside its growth, the rhythm, the standing, languages and
 * repos side by side. Drawn at the story's 540×960 so it saves the same way.
 */
export function RecapBentoStill({
  report,
  slides,
  theme = DEFAULT_RECAP_THEME,
  bare = false
}: RecapBentoStillProps) {
  const { card, season } = report
  const year = season.year
  const facts = slides.find((slide) => slide.kind === "finale")?.facts ?? []
  const fact = <TKind extends SummaryFact["kind"]>(kind: TKind) =>
    facts.find((item): item is Extract<SummaryFact, { kind: TKind }> => item.kind === kind)
  const contributions = fact("contributions")
  const streak = fact("streak")
  const month = fact("month")
  const weekday = fact("weekday")
  const languages = fact("languages")
  const place = fact("place")
  // A fall shows as plainly as a rise, so the picture tells how the year went against the last one.
  const growth = seasonGrowth(season)
  // A long change ("+%49bin", "+%1.420") a step smaller, so it stays inside its third-width cell.
  const growthText = growth === null ? "" : `${growth > 0 ? "+" : ""}${growthPercent(growth)}`
  // A row shares its width among the cells it has, so a missing one (no rank, no best month) leaves no hole:
  // the rank and stars row and the rhythm row.
  const standingSpan = ROW_SPANS[(place ? 1 : 0) + 1]
  // Every cell is drawn even when the year has nothing for it (0, or a dash), so a quiet year's picture is
  // as full as a busy one's; the rhythm row always has its three cells.
  const rhythmSpan = "col-span-2"
  // The report keeps up to five; the story's own summary shows three, this taller cell all of them.
  const repos = report.repos
  const listSpan = "col-span-3"
  // A white logo vanishes on a light metal face; the Icon card's face and the plain dark cells keep it as drawn.
  const darkLogo = (name: string) => {
    const icon = LANGUAGE_ICONS[name]
    return (
      theme.tiles === "metal" &&
      card.rarity !== "icon" &&
      icon !== undefined &&
      LIGHT_LANGUAGE_ICONS.has(icon)
    )
  }
  const spark = contributions ? sparklinePaths(contributions.weeks, SPARK) : null
  const style = {
    width: bare ? BARE_WIDTH : STORY_FRAME.width,
    height: bare ? undefined : STORY_FRAME.height,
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
      data-bare={bare || undefined}
      // Bare, the cells' glow and shadows reach past the edge instead of being cut off in a line.
      className={cn(
        "season-share relative flex flex-col text-white",
        bare ? "overflow-visible" : "overflow-hidden"
      )}
    >
      {/*
        A fixed top rather than centred: with fewer languages or repos the cells get shorter, and the versions
        should still start at the same height, leaving any spare room at the foot.
      */}
      <div
        className={cn("flex min-h-0 flex-1 flex-col gap-6", bare ? "p-2" : "px-8 pt-[124px] pb-4")}
      >
        {/* The photo, the name and under it the handle and the field, with no rating: the cells below are
          the numbers, the heading only says whose they are. */}
        <div className="season-bento-head flex h-24 items-center gap-5">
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
              // The headline style sets line-height 1 outside the utility layers; a little more room keeps
              // accents and descenders from being clipped, a little less keeps the line under it close.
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
        {/*
          Read down: how much (with the change against last year), where it stands (the rank, which other
          recaps don't have, and the stars), the rhythm (streak, best month, busiest day), then what it was
          spent on. `order` places each cell.
        */}
        <div className="grid grid-cols-6 gap-3">
          <Tile
            order={1}
            rarity={card.rarity}
            label={m.season_summary_contributions()}
            list
            className={cn(FIRST_ROW, growth !== null ? "col-span-4" : "col-span-6")}
          >
            {/* Pulled up, so a busy year's line under it never runs into the number. */}
            <Value
              text={number(contributions?.value ?? season.contributions)}
              size="-mt-2.5 text-[44px]"
            />
            {spark ? (
              <svg
                aria-hidden
                viewBox={`0 0 ${SPARK.width} ${SPARK.height + SPARK_FLOOR}`}
                preserveAspectRatio="none"
                // Bled to the cell's edges and pinned along its foot, under the number: the inner face's
                // padding is taken back on the sides and the foot.
                className="scout-card-accent absolute -inset-x-4 -bottom-3.5 h-10 w-[calc(100%+2rem)] max-w-none"
              >
                {/* The fill reaches the foot of the drawing, below the line's own floor. */}
                <path
                  d={`${spark.line}L${SPARK.width} ${SPARK.height + SPARK_FLOOR}L0 ${SPARK.height + SPARK_FLOOR}Z`}
                  fill="currentColor"
                  opacity={0.18}
                />
                <path
                  d={spark.line}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.5}
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
            ) : null}
          </Tile>
          {growth !== null && season.previous ? (
            <Tile
              order={2}
              rarity={card.rarity}
              label={m.recap_cover_growth()}
              className={cn("col-span-2", FIRST_ROW)}
            >
              <Value
                text={growthText}
                size={growthText.length > 6 ? "text-[24px]" : "text-[30px]"}
              />
              <span className="mt-1 font-mono text-xs font-semibold tabular-nums opacity-70">
                {year - 1}: {number(season.previous)}
              </span>
            </Tile>
          ) : null}
          <Tile
            order={5}
            rarity={card.rarity}
            label={m.recap_cover_streak()}
            className={rhythmSpan}
          >
            <Value
              text={number(streak?.value ?? season.longestStreak)}
              unit={m.recap_cover_day_unit()}
              size="text-[30px]"
            />
          </Tile>
          <Tile order={6} rarity={card.rarity} label={m.recap_cover_month()} className={rhythmSpan}>
            {month ? (
              <Value
                text={capitalize(monthName(month.month, year))}
                size={nameSize(monthName(month.month, year))}
              />
            ) : (
              <Value text={NONE} size="text-[26px]" />
            )}
          </Tile>
          <Tile
            order={7}
            rarity={card.rarity}
            label={m.season_summary_weekday()}
            className={rhythmSpan}
          >
            {weekday ? (
              <Value
                text={capitalize(weekdayName(weekday.day, "long"))}
                size={nameSize(weekdayName(weekday.day, "long"))}
              />
            ) : (
              <Value text={NONE} size="text-[26px]" />
            )}
          </Tile>
          {place ? (
            <Tile
              order={3}
              rarity={card.rarity}
              // The place says where it is counted: in the player's country when it has enough players, else
              // everywhere, so a rank among a country's few never reads as a world one.
              label={`${place.position} · ${place.country ? countryName(place.country) : m.recap_cover_world()}`}
              className={standingSpan}
              bigLabel
            >
              <span className="flex items-center gap-2.5">
                <Value text={`#${number(place.rank)}`} size="text-[34px]" />
                {place.country ? (
                  <FlagImage
                    src={COUNTRY_FLAG_URLS[place.country]}
                    label={countryName(place.country)}
                    loading="eager"
                    className="h-6 w-auto rounded-xs"
                  />
                ) : null}
              </span>
            </Tile>
          ) : null}
          <Tile
            order={4}
            rarity={card.rarity}
            label={m.recap_cover_stars()}
            className={standingSpan}
          >
            <Value text={number(report.player.career.stars)} size="text-[30px]" />
          </Tile>
          <Tile
            order={8}
            rarity={card.rarity}
            label={m.season_summary_languages()}
            className={listSpan}
            list
          >
            {!languages || languages.names.length === 0 ? (
              <Value text={NONE} size="text-[26px]" />
            ) : (
              <ul className="flex flex-col gap-1.5">
                {languages.names.map((name) => (
                  <li key={name} className="flex items-center gap-1.5 text-sm font-bold">
                    <LanguageIcon
                      name={name}
                      loading="eager"
                      className={cn("size-4.5 text-[10px]", darkLogo(name) && "brightness-0")}
                    />
                    {name}
                  </li>
                ))}
              </ul>
            )}
          </Tile>
          <Tile
            order={9}
            rarity={card.rarity}
            label={m.recap_cover_repos()}
            className={listSpan}
            list
          >
            {repos.length === 0 ? (
              <Value text={NONE} size="text-[26px]" />
            ) : (
              // Most worked on first; the order is the ranking, so no share is shown.
              <ol className="flex flex-col gap-1 font-mono text-sm font-bold">
                {repos.map((name, index) => (
                  <li key={name} className="flex min-w-0 items-baseline gap-2">
                    <span className="scout-card-accent tabular-nums">{index + 1}</span>
                    <span className="truncate">{fitRepoName(name)}</span>
                  </li>
                ))}
              </ol>
            )}
          </Tile>
        </div>
      </div>
      {/* Out of the flow, so the bento is centred in the whole picture rather than in the room above this row. */}
      {bare ? null : (
        <div className="absolute inset-x-0 bottom-0 flex items-center justify-between px-8 pb-6">
          <SeasonStoryMark />
          <SeasonStoryYear year={year} />
        </div>
      )}
    </div>
  )
}

/**
 * A month's or a day's name sized to its third-width cell: the long ones ("Pazartesi", "Wednesday",
 * "September") a step smaller, so no name runs past the cell in any language.
 */
function nameSize(name: string): string {
  if (name.length <= 7) return "text-[26px]"
  return name.length === 8 ? "text-[23px]" : "text-[20px]"
}

/** What a cell shows when the year has nothing for it. */
const NONE = "—"

/** Longest repo name a half-width cell holds on one line beside its number. */
const REPO_NAME_FIT = 20

/**
 * A repo as the cell fits it: an organisation's repo keeps its owner ("virastack/start") while that fits,
 * and drops to the repo's own name ("virastack.com") when it would run past the cell.
 */
function fitRepoName(name: string): string {
  const slash = name.indexOf("/")
  return name.length > REPO_NAME_FIT && slash >= 0 ? name.slice(slash + 1) : name
}

/** A number set like the card's rating, a unit beside it set smaller. */
function Value({
  text,
  unit,
  size = "text-[44px]"
}: {
  text: string
  unit?: string
  size?: string
}) {
  return (
    <span className="flex items-baseline gap-1">
      <span
        className={cn(
          "scout-card-accent font-mono leading-none font-bold tracking-tighter tabular-nums",
          size
        )}
      >
        {text}
      </span>
      {unit ? <span className="text-base font-bold">{unit}</span> : null}
    </span>
  )
}

/**
 * One cell of the bento as a small card from the person's deck: the player card's metal frame, face, dot
 * texture and finish, the label along the top. `bigLabel` sets the label a step larger for a wide cell.
 */
function Tile({
  order,
  rarity,
  label,
  className,
  bigLabel,
  list,
  children
}: {
  /** Where the cell sits in reading order; the live summary also brings the cells in in this order. */
  order: number
  rarity: Rarity
  label: string
  className?: string
  bigLabel?: boolean
  list?: boolean
  children: ReactNode
}) {
  return (
    <div
      data-rarity={rarity}
      style={{ order, "--i": order }}
      className={cn(
        "scout-card season-bento-tile relative flex overflow-hidden rounded-[18px] p-1",
        className
      )}
    >
      <div
        aria-hidden
        className="scout-card-foil pointer-events-none absolute inset-0 rounded-[18px]"
      />
      <div
        className={cn(
          "scout-card-inner relative flex min-h-0 flex-1 overflow-hidden rounded-[14px] px-4 py-3.5",
          "min-h-28 flex-col gap-2"
        )}
      >
        <div
          aria-hidden
          className="scout-card-texture pointer-events-none absolute inset-0 rounded-[14px]"
        />
        <div
          aria-hidden
          className="scout-card-finish pointer-events-none absolute inset-0 rounded-[14px]"
        />
        <p
          className={cn(
            "scout-card-muted relative font-mono font-semibold tracking-widest uppercase",
            bigLabel ? "text-sm" : "text-[11px]"
          )}
        >
          {label}
        </p>
        {/* Numbers sit at the foot of their cell; lists start right under the label. */}
        <div
          className={cn("relative flex", list ? "flex-1 flex-col" : "flex-1 flex-col justify-end")}
        >
          {children}
        </div>
      </div>
    </div>
  )
}
