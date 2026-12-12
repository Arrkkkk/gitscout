import type { ListPlayer, Position, Rarity, StatKey } from "@/types/player.types"
import type { SeasonReport, YearlyTotal } from "@/types/season.types"
import { PLAYER_CARD_SIZE } from "@/constants/card-size.constants"
import type { Language } from "@/constants/language.constants"
import type { CountryCode } from "@/constants/player-country.constants"

import { seasonScoutNote } from "@/helpers/scoring/archetype"
import { CAREER_CHART_YEARS, careerRecord, seasonGrowth } from "@/helpers/season/season"
import type { SeasonSpan, SeasonWeek } from "@/helpers/season/season"
import type { SeasonMentor } from "@/helpers/season/season-mentors"

/** As many as the languages screen and a half-width summary line hold at 375px. */
const MAX_LANGUAGES = 5
/** Style sheet languages: one craft, so they count as one CSS line. */
const STYLE_LANGUAGES = new Set(["CSS", "SCSS", "Sass", "Less", "Stylus"])

type StoryLanguageShare = { name: string; share: number }

/**
 * The story's languages, largest first: every language GitHub reports, so a niche main language
 * (Crystal, Shell) is not dropped, with style sheet languages folded into one CSS line first.
 */
function storyLanguages(languages: readonly StoryLanguageShare[]): StoryLanguageShare[] {
  return foldStyleLanguages(languages)
    .filter((language) => language.share > 0)
    .slice(0, MAX_LANGUAGES)
    .map(({ name, share }) => ({ name, share }))
}

function foldStyleLanguages(languages: readonly StoryLanguageShare[]): StoryLanguageShare[] {
  const styles = languages.filter((language) => STYLE_LANGUAGES.has(language.name))
  if (styles.length === 0) return [...languages]
  const css = { name: "CSS", share: styles.reduce((sum, language) => sum + language.share, 0) }
  return [...languages.filter((language) => !STYLE_LANGUAGES.has(language.name)), css].sort(
    (a, b) => b.share - a.share
  )
}

/** A language's share of the player's public code (0-1), biggest first. */
type StoryLanguage = { name: string; share: number }

/**
 * One screen of the recap story. Every screen shows something the page or the card can back up. The year's
 * screens (volume, month, weekday, rhythm, career) count the calendar year; languages describe the player's
 * public code, and the place (in the player's field, with the language's as a second line) and the rival
 * the card as it is now.
 */
export type SeasonStorySlide =
  | { kind: "open" }
  | {
      kind: "volume"
      contributions: number
      /** Change against last year in whole percent, up or down; null when last year had nothing. */
      growth: number | null
      activeWeeks: number
      weeks: SeasonWeek[]
      peak: SeasonWeek | null
    }
  | { kind: "month"; monthly: number[]; best: number }
  | {
      kind: "weekday"
      weekdays: number[]
      best: number
      /** Share of the year's contributions made on Saturday and Sunday, in whole percent. */
      weekend: number
    }
  | {
      kind: "rhythm"
      streak: number
      span: SeasonSpan | null
      peakDay: { date: string; count: number } | null
      /** Contributions per day from 1 January; the daily calendar on a landscape screen. */
      daily: number[]
      year: number
      activeDays: number
      daysCounted: number
      /** Most days in a row without a contribution, between the first and the last active day. */
      longestBreak: number
    }
  | {
      kind: "career"
      years: YearlyTotal[]
      /** Change against last year in whole percent; null when there is nothing fair to compare. */
      growth: number | null
      /** The season beat every earlier year. */
      record: boolean
      /** Which year on GitHub this is, counted from the first year with a contribution. */
      nth: number
      /** Contributions over every year since the account opened. */
      total: number
    }
  | { kind: "languages"; languages: StoryLanguage[] }
  /** Public repos committed to most over the last year, most first, by short name. */
  | { kind: "repos"; repos: string[] }
  | {
      kind: "mentors"
      /**
       * A gold card's gaps the people are picked for, weakest first, with the card's own scores, which the
       * screen names as the reason; empty when they are simply further along.
       */
      gaps: { stat: StatKey; value: number }[]
      mentors: SeasonMentor[]
    }
  | {
      kind: "start"
      /** Years on GitHub: a newcomer gets first steps, a seasoned one ways to show work kept private. */
      years: number
    }
  | {
      kind: "scout"
      /** Strong stats, strongest first. */
      strengths: StatKey[]
      /** Weak stats to work on, weakest first. */
      growth: StatKey[]
    }
  | {
      kind: "place"
      position: Position
      rank: number
      total: number
      /** The country the place is counted in; null among everyone in the field. */
      country: CountryCode | null
      /** The place among the main language's developers, as a second line when it reads well. */
      language: { name: Language; rank: number; total: number; country: CountryCode | null } | null
      /** The field place among everyone, when the place above is counted in a country. */
      world?: { rank: number; total: number } | null
    }
  | {
      kind: "rival"
      rival: ListPlayer
      /** Picked among players in Türkiye (on a Turkish page) rather than everyone. */
      local: boolean
      /** How alike the two are by languages, 0 to 1, as on the profile's similar cards; null without data. */
      match: number | null
    }
  | { kind: "support" }
  | { kind: "finale"; facts: SummaryFact[] }

export type SeasonStoryKind = SeasonStorySlide["kind"]

/**
 * One line of the closing summary, taken from a screen the story really shows; a screen that was left out
 * leaves its line out too.
 */
export type SummaryFact =
  | {
      kind: "contributions"
      value: number
      /** Weekly contributions from 1 January; the line beside the number. */
      weeks: number[]
    }
  | { kind: "streak"; value: number }
  | { kind: "month"; month: number }
  | { kind: "weekday"; day: number }
  | { kind: "languages"; names: string[] }
  | { kind: "place"; rank: number; position: Position; country: CountryCode | null }
  | { kind: "repos"; names: string[] }

/** Repos the summary lists: as many as one half-width line holds stacked. */
const MAX_SUMMARY_REPOS = 3
/** The repos screen lists a few more than the summary has room for. */
const MAX_STORY_REPOS = 5

/** Repos a report carries; the summary shows the first few, roomier pictures more. */
const MAX_SEASON_REPOS = 5

/**
 * The public repos with the most commits over the last year, most first. The player's own repos go by
 * their short name, an organisation's or someone else's keep the owner ("virastack/start"). The order says
 * which came first, so no share is shown.
 */
export function seasonRepos(
  repoCommits: readonly { repo: string; commits: number }[],
  login: string
): string[] {
  const own = `${login.toLowerCase()}/`
  return repoCommits
    .filter((item) => item.commits > 0)
    .sort((a, b) => b.commits - a.commits)
    .slice(0, MAX_SEASON_REPOS)
    .map((item) =>
      item.repo.toLowerCase().startsWith(own) ? item.repo.slice(own.length) : item.repo
    )
}

/**
 * The summary's lines in reading order: the year's count across the top, then pairs (month and weekday,
 * streak and place, languages and repos), so a half line never stands alone when all are there.
 */
const SUMMARY_ORDER: readonly SummaryFact["kind"][] = [
  "contributions",
  "month",
  "weekday",
  "streak",
  "place",
  "languages",
  "repos"
]

/** The closing screen is the recap's summary; saved, it is named and counted as such. */
export function storyScreenName(
  kind: SeasonStoryKind
): Exclude<SeasonStoryKind, "finale"> | "summary" {
  return kind === "finale" ? "summary" : kind
}

function summaryFacts(
  slides: readonly SeasonStorySlide[],
  repos: readonly string[]
): SummaryFact[] {
  const fromSlides = slides.flatMap((slide): SummaryFact[] => {
    switch (slide.kind) {
      case "volume":
        return [
          {
            kind: "contributions",
            value: slide.contributions,
            weeks: slide.weeks.map((week) => week.count)
          }
        ]
      case "rhythm":
        return [{ kind: "streak", value: slide.streak }]
      case "month":
        return [{ kind: "month", month: slide.best }]
      case "weekday":
        return [{ kind: "weekday", day: slide.best }]
      case "languages":
        return [
          {
            kind: "languages",
            // Logos only, so all of the screen's languages fit one line.
            names: slide.languages.map((language) => language.name)
          }
        ]
      case "place":
        return [
          { kind: "place", rank: slide.rank, position: slide.position, country: slide.country }
        ]
      default:
        return []
    }
  })
  const facts: SummaryFact[] =
    repos.length > 0 ? [...fromSlides, { kind: "repos", names: [...repos] }] : fromSlides
  return facts.sort((a, b) => SUMMARY_ORDER.indexOf(a.kind) - SUMMARY_ORDER.indexOf(b.kind))
}

/**
 * How long each kind of screen stays at the least: a single number reads in 3.5s, a screen that ends on a
 * small card or chart gets more.
 */
const SLIDE_BASE_MS: Record<SeasonStoryKind, number> = {
  open: 3500,
  volume: 3750,
  month: 3500,
  weekday: 4750,
  rhythm: 4750,
  career: 4500,
  languages: 3750,
  repos: 3500,
  mentors: 4000,
  start: 3500,
  scout: 3500,
  support: 6000,
  place: 4250,
  rival: 4250,
  finale: 3500
}
/**
 * Added for each further item in a list. The bar starts as the screen opens, so it also covers the item's
 * staggered entrance (about 110ms) on top of the time to read it.
 */
const SLIDE_ITEM_MS = 350
/** Added for each extra line of text: a growth line, a second rank, the reason people were picked. */
const SLIDE_LINE_MS = 500
/** The longest any screen stays on its own; a tap or a hold is there for anyone who wants longer. */
const SLIDE_MAX_MS = 6000

/** How long a screen stays before moving on, by what it has to read: more items and lines, more time. */
export function seasonStorySlideMs(slide: SeasonStorySlide): number {
  const base = SLIDE_BASE_MS[slide.kind]
  const items = (count: number) => SLIDE_ITEM_MS * Math.max(0, count)
  const line = (shown: boolean) => (shown ? SLIDE_LINE_MS : 0)
  const extra = (() => {
    switch (slide.kind) {
      case "volume":
        return line(slide.growth !== null)
      case "languages":
        return items(slide.languages.length - 1)
      case "repos":
        return items(slide.repos.length - 1)
      case "scout":
        return items(slide.strengths.length + slide.growth.length)
      case "mentors":
        return items(slide.mentors.length - 1) + line(slide.gaps.length > 0)
      case "place":
        return line(slide.language !== null) + line(Boolean(slide.world))
      default:
        return 0
    }
  })()
  return Math.min(SLIDE_MAX_MS, base + extra)
}

/** Width of one character of the story's display figures, in ems; digits and "#" stay under it. */
const FIGURE_EM = 0.68
/** Share of the frame's width a big number may take, and the largest it may get. */
const FIGURE_SPAN = 92
const FIGURE_MAX = 48

/**
 * The font size of a big story number, in container width units, so it fills the frame without
 * overflowing: "24" stays large, "#1,234,567" shrinks to fit.
 */
export function storyFigureSize(text: string): number {
  return Math.min(FIGURE_MAX, Math.floor(FIGURE_SPAN / (Math.max(1, text.length) * FIGURE_EM)))
}

function firstYear(career: readonly YearlyTotal[], year: number): number {
  return Math.min(year, ...career.filter((entry) => entry.total > 0).map((entry) => entry.year))
}

/** Cards shown where to start when they have no public repos: the two lower tiers. */
const START_TIERS: readonly Rarity[] = ["bronze", "silver"]

/**
 * The story's screens for one season, in order. Every screen with data is shown, so every card tells the
 * same story; only a screen with nothing to show (no contributions, no languages) is left out. It always
 * opens on the season and ends on the card.
 */
export function seasonStorySlides(report: SeasonReport): SeasonStorySlide[] {
  const { season, career, fieldRank, rival, rivalLocal, rivalMatch, final, languageRank } = report
  const busy = season.contributions > 0
  // The year → how it was worked → with what → where the player stands → the card.
  const slides: SeasonStorySlide[] = [{ kind: "open" }]

  if (busy) {
    slides.push({
      kind: "volume",
      contributions: season.contributions,
      growth: seasonGrowth(season),
      activeWeeks: season.activeWeeks,
      weeks: season.weeks,
      peak: season.peakWeek
    })
  }

  // The year against the years before it, then down to its month, its weekday and its longest run.
  const years = career.slice(-CAREER_CHART_YEARS)
  if (years.length >= 2 && busy) {
    const change = seasonGrowth(season)
    const record = careerRecord(career, season.year)
    slides.push({
      kind: "career",
      years,
      // An unfinished year against a whole one only ever looks short, so a fall shows once it closes.
      growth: change !== null && (final || change > 0) ? change : null,
      record: record?.beaten ?? false,
      nth: season.year - firstYear(career, season.year) + 1,
      total: career.reduce((sum, entry) => sum + entry.total, 0)
    })
  }

  if (busy && season.bestMonth !== null) {
    slides.push({ kind: "month", monthly: season.monthly, best: season.bestMonth })
  }

  const peakDay = Math.max(...season.weekdays)
  if (busy && peakDay > 0) {
    slides.push({
      kind: "weekday",
      weekdays: season.weekdays,
      best: season.weekdays.indexOf(peakDay),
      weekend: Math.round((season.weekendShare ?? 0) * 100)
    })
  }

  if (season.longestStreak > 0) {
    slides.push({
      kind: "rhythm",
      streak: season.longestStreak,
      span: season.streakSpan,
      peakDay: season.peakDay,
      daily: season.daily,
      year: season.year,
      activeDays: season.activeDays,
      daysCounted: season.daysCounted,
      longestBreak: season.longestBreak
    })
  }

  const languages = storyLanguages(report.languages)
  if (languages.length > 0) slides.push({ kind: "languages", languages })

  const repos = report.repos.slice(0, MAX_STORY_REPOS)
  if (repos.length > 0) slides.push({ kind: "repos", repos })

  slides.push({
    kind: "place",
    ...fieldRank,
    language: languageRank
      ? {
          name: languageRank.language,
          rank: languageRank.rank,
          total: languageRank.total,
          country: languageRank.country
        }
      : null
  })

  if (rival) slides.push({ kind: "rival", rival, local: rivalLocal, match: rivalMatch })

  // Gitscout's own word on the player: what went well, what to work on.
  const note = seasonScoutNote(report.player.stats)
  if (note.strengths.length + note.growth.length > 0) slides.push({ kind: "scout", ...note })

  // A card with no public repos can't be matched or analysed: where to start, instead of people to follow.
  if (report.player.positionBreakdown.repoCount === 0 && START_TIERS.includes(report.card.rarity)) {
    slides.push({
      kind: "start",
      years:
        report.player.stats.exp.summary.key === "exp" ? report.player.stats.exp.summary.years : 0
    })
  }

  // Then people to follow, after the note has said what to work on: further along for bronze and silver,
  // strong in a gold card's clear gap.
  if (report.mentors.list.length > 0) {
    const { gaps, list } = report.mentors
    slides.push({
      kind: "mentors",
      gaps: gaps.map((stat) => ({ stat, value: report.card.stats[stat].value })),
      mentors: list
    })
  }

  // Facts are taken before the support screen goes in, since it adds none.
  const facts = summaryFacts(slides, report.repos.slice(0, MAX_SUMMARY_REPOS))
  // Just before the summary: a short ask for a star on GitHub, the site's own and only "ad".
  slides.push({ kind: "support" })
  slides.push({ kind: "finale", facts })
  return slides
}

/**
 * Room the summary keeps around the card: the top bar, the summary's lines and the buttons in
 * the live story (no title there); the season, a one-line name and the brand in a still copy.
 */
export const STORY_FINALE_CHROME = 500
export const STORY_STILL_FINALE_CHROME = 590
/** On a landscape frame the card has the right half to itself, less the top bars and the padding. */
export const STORY_WIDE_FINALE_CHROME = 250
export const STORY_WIDE_CARD_SHARE = 0.5
/** Side padding of a screen; the card never gets wider than the frame minus it. */
const STORY_SIDE_PADDING = 48
/** Below this the card's text gets too small to read; the finale's buttons give way first. */
const MIN_CARD_SCALE = 0.5
const MAX_CARD_SCALE = 1.2

/** The card's scale in a story frame of this size, keeping `chrome` pixels of height for the rest. */
export function storyCardScale(frame: { width: number; height: number }, chrome: number): number {
  if (!frame.height) return MIN_CARD_SCALE
  const scale = Math.min(
    MAX_CARD_SCALE,
    (frame.height - chrome) / PLAYER_CARD_SIZE.height,
    (frame.width - STORY_SIDE_PADDING) / PLAYER_CARD_SIZE.width
  )
  return Math.max(MIN_CARD_SCALE, scale)
}

/** Shades of the daily calendar past "none": a quiet active day is 1, the busiest days are 4. */
const DAILY_LEVELS = 4

/**
 * A shade per day for the daily calendar: 0 for a day without contributions, then 1 to 4 by where the day
 * falls among the year's active days, so one huge day doesn't wash every other day out.
 */
export function dailyLevels(daily: readonly number[]): number[] {
  const active = daily.filter((count) => count > 0).sort((a, b) => a - b)
  if (active.length === 0) return daily.map(() => 0)
  const cuts = Array.from(
    { length: DAILY_LEVELS - 1 },
    (_, index) => active[Math.floor(((index + 1) * active.length) / DAILY_LEVELS)] ?? 0
  )
  return daily.map((count) => (count === 0 ? 0 : 1 + cuts.filter((cut) => count > cut).length))
}

/** Where a day of the year sits in a Monday-first calendar: its week column and weekday row, from 0. */
export function dailyCell(dayOfYear: number, year: number): { column: number; row: number } {
  // getUTCDay counts from Sunday; the calendar's rows start on Monday.
  const offset = (new Date(Date.UTC(year, 0, 1)).getUTCDay() + 6) % 7
  const slot = offset + dayOfYear
  return { column: Math.floor(slot / 7), row: slot % 7 }
}

/** Months in each band of the daily calendar: three bands of four months fill a landscape screen. */
const CALENDAR_BAND_MONTHS = 4

/** One band of the daily calendar: a run of whole months, laid out in its own week columns. */
export type CalendarBand = {
  /** Day of the year the band starts on, from 0. */
  firstDay: number
  /** Day of the year after the band's last day. */
  endDay: number
  /** The year-wide week column of the band's first day; a day's column in the band is counted from it. */
  firstColumn: number
  columns: number
  /** Each month in the band and the band column its first day falls in, for the labels above. */
  months: { month: number; column: number }[]
}

const dayOfYear = (year: number, month: number) =>
  Math.round((Date.UTC(year, month, 1) - Date.UTC(year, 0, 1)) / 86_400_000)

/**
 * The year split into bands of whole months, stacked rather than strung out in one 53-week row, so the
 * squares stay large on a landscape screen. A week that crosses two bands shows up in both, each half
 * holding only its own days.
 */
export function calendarBands(year: number): CalendarBand[] {
  return Array.from({ length: 12 / CALENDAR_BAND_MONTHS }, (_, band) => {
    const firstMonth = band * CALENDAR_BAND_MONTHS
    const firstDay = dayOfYear(year, firstMonth)
    const endDay = dayOfYear(year, firstMonth + CALENDAR_BAND_MONTHS)
    const firstColumn = dailyCell(firstDay, year).column
    return {
      firstDay,
      endDay,
      firstColumn,
      columns: dailyCell(endDay - 1, year).column - firstColumn + 1,
      months: Array.from({ length: CALENDAR_BAND_MONTHS }, (_unused, offset) => ({
        month: firstMonth + offset,
        column: dailyCell(dayOfYear(year, firstMonth + offset), year).column - firstColumn
      }))
    }
  })
}
