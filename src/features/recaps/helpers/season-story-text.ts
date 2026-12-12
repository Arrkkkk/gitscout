import type { SeasonReport } from "@/types/season.types"
import type { CountryCode } from "@/constants/player-country.constants"

import { countryName } from "@/helpers/player-country"
import { growthText, number, percent, percentFigure, strengthText } from "@/helpers/player-text"
import type { SeasonFieldRank } from "@/helpers/season/season-highlight"
import type { SeasonStorySlide as Slide } from "@/helpers/season/season-story"
import {
  capitalize,
  monthName,
  summaryLabel,
  summaryValue,
  weekdayName
} from "@/helpers/season/season-summary-text"

import { turkishLocativeAdjective } from "@/features/recaps/helpers/turkish-locative"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

export const dayMonth = (date: string) =>
  new Intl.DateTimeFormat(getLocale(), { day: "numeric", month: "long", timeZone: "UTC" }).format(
    new Date(`${date}T00:00:00Z`)
  )

/** A month's short name under its bar (Oca, Şub / Jan, Feb), at most three letters to fit 375px. */
export const monthShort = (month: number, year: number) =>
  new Intl.DateTimeFormat(getLocale(), { month: "short", timeZone: "UTC" })
    .format(new Date(Date.UTC(year, month, 1)))
    .replace(".", "")
    .slice(0, 3)

/** Where a field place is counted: among the field's developers in the country, or on Gitscout. */
export function fieldPlaceText(
  // A field (Frontend) or a language (JavaScript): the sentence reads the same for both.
  slide: Pick<SeasonFieldRank, "total" | "country"> & { position: string }
): string {
  return slide.country
    ? m.season_story_place_country({
        total: number(slide.total),
        position: slide.position,
        country: countryName(slide.country),
        // Turkish puts the country into the locative ("Türkiye'deki"); English uses it as is.
        countryIn: turkishLocativeAdjective(countryName(slide.country))
      })
    : m.season_story_place_world({ total: number(slide.total), position: slide.position })
}

/**
 * The sentence under a language place that leads the screen, with the language placed by name rather than
 * right after the count ("C yazan … 45 geliştirici", not "45 C", which reads as a temperature). `language`
 * may be a marker the screen swaps for the logo and the name.
 */
export function languageLeadText(language: {
  name: string
  total: number
  country: CountryCode | null
}): string {
  return language.country
    ? m.season_story_place_language_lead_country({
        total: number(language.total),
        language: language.name,
        country: countryName(language.country),
        countryIn: turkishLocativeAdjective(countryName(language.country))
      })
    : m.season_story_place_language_lead_world({
        total: number(language.total),
        language: language.name
      })
}

/** A record first, then growth, then simply which year on GitHub this is. */
export function careerTitle(slide: Extract<Slide, { kind: "career" }>, own: boolean): string {
  if (slide.record) {
    return own ? m.season_story_career_record_own() : m.season_story_career_record_other()
  }
  return slide.growth !== null && slide.growth > 0
    ? m.season_story_career_up({ pct: percentFigure(slide.growth) })
    : m.season_story_career_nth({ nth: slide.nth })
}

/** The accent marks and line breaks of a display message, removed for a sentence read aloud. */
const plainText = (text: string) => text.replaceAll("*", "").replaceAll("\n", " ")

/** One sentence that says what a screen shows, for the story's screen-reader announcement. */
export function seasonStorySlideTitle(
  slide: Slide,
  report: SeasonReport,
  voice: "own" | "other"
): string {
  const own = voice === "own"
  const { card, season } = report
  switch (slide.kind) {
    case "open":
      return plainText(
        own
          ? m.season_story_open_title_own({ year: season.year })
          : m.season_story_open_title_other({ name: card.name, year: season.year })
      )
    case "volume":
      return `${number(slide.contributions)} ${m.season_story_volume_unit()}`
    case "rhythm":
      return `${m.season_story_rhythm_eyebrow()}: ${number(slide.streak)} ${m.season_story_rhythm_unit()}`
    case "career":
      return plainText(careerTitle(slide, own))
    case "month":
      return m.season_story_month_count({
        count: number(slide.monthly[slide.best] ?? 0),
        month: capitalize(monthName(slide.best, season.year))
      })
    case "weekday":
      return m.season_story_weekday_count({
        count: number(slide.weekdays[slide.best] ?? 0),
        day: capitalize(weekdayName(slide.best, "long"))
      })
    case "languages":
      return slide.languages
        .map((language) => `${language.name} ${percent(Math.round(language.share * 100))}`)
        .join(", ")
    case "repos":
      return `${own ? m.season_story_repos_eyebrow_own() : m.season_story_repos_eyebrow_other()}: ${slide.repos.join(", ")}`
    case "place":
      return `#${number(slide.rank)} ${fieldPlaceText(slide)}`
    case "rival":
      return `${m.season_story_rival_eyebrow()}: ${slide.rival.name}`
    case "mentors":
      return [
        m.season_story_mentors_eyebrow_own(),
        ...slide.mentors.map((mentor) => `${mentor.player.name} (${mentor.player.ovr})`)
      ].join(", ")
    case "start":
      return `${m.season_story_start_eyebrow()}: ${plainText(m.season_story_start_title())}`
    case "scout":
      return [
        m.season_story_scout_eyebrow(),
        ...slide.strengths.map((key) => strengthText(report.player.stats[key].summary)),
        ...slide.growth.map((key) => growthText(report.player.stats[key].summary))
      ].join(". ")
    case "support":
      return plainText(m.season_story_support_title())
    case "finale":
      return [
        own
          ? m.season_heading_own({ year: season.year })
          : m.season_story_summary_other({ name: card.name, year: season.year }),
        ...slide.facts.map((fact) => {
          const where =
            fact.kind === "place" && fact.country ? ` (${countryName(fact.country)})` : ""
          return `${summaryLabel(fact)}: ${summaryValue(fact, season.year)}${where}`
        })
      ].join(". ")
  }
}
