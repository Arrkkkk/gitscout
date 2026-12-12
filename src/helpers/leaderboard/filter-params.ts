import type { Position, Rarity } from "@/types/player.types"
import { LANGUAGE_SLUGS } from "@/constants/language.constants"
import type { Language } from "@/constants/language.constants"
import { COUNTRIES, UNKNOWN_COUNTRY } from "@/constants/player-country.constants"
import type { CountryFilter } from "@/constants/player-country.constants"
import { POSITION_SLUGS, POSITIONS, RARITIES } from "@/schemas/leaderboard-search.schema"

import { languageFromSlug } from "@/helpers/player-language"

const SEPARATOR = ","
const STAR_PROGRAM = "star"
const VERIFIED_ON = 1
const HALL_OF_FAME_ON = 1
const TEAM_ON = 1

const split = (value: string | undefined) =>
  (value ?? "")
    .split(SEPARATOR)
    .map((part) => part.trim().toLowerCase())
    .filter(Boolean)

/** `frontend,fullstack` → ["Frontend", "Full Stack"]; unrecognized parts are skipped. */
export function parsePositions(value: string | undefined): Position[] {
  const slugs = split(value)
  return POSITIONS.filter((position) => slugs.includes(POSITION_SLUGS[position]))
}

export function parseRarities(value: string | undefined): Rarity[] {
  const slugs = split(value)
  return RARITIES.filter((rarity) => slugs.includes(rarity))
}

/** An empty list returns undefined so it drops out of the URL. */
export function serializePositions(positions: readonly Position[]): string | undefined {
  return positions.length > 0
    ? positions.map((position) => POSITION_SLUGS[position]).join(SEPARATOR)
    : undefined
}

export function serializeRarities(rarities: readonly Rarity[]): string | undefined {
  return rarities.length > 0 ? rarities.join(SEPARATOR) : undefined
}

/** `tr` → "TR", `unknown` → unknowns; an unrecognized value removes the filter. */
export function parseCountry(value: string | undefined): CountryFilter | undefined {
  const slug = value?.trim().toLowerCase()
  if (slug === UNKNOWN_COUNTRY) return UNKNOWN_COUNTRY
  return COUNTRIES.find((country) => country.toLowerCase() === slug)
}

export function serializeCountry(country: CountryFilter | undefined): string | undefined {
  return country?.toLowerCase()
}

/** `typescript` → "TypeScript"; an unknown value removes the filter. */
export function parseLanguage(value: string | undefined): Language | undefined {
  return value === undefined ? undefined : languageFromSlug(value)
}

export function serializeLanguage(language: Language | undefined): string | undefined {
  return language && LANGUAGE_SLUGS[language]
}

/** `?program=star` turns the filter on; any other value counts as off. */
export function parseStar(value: string | undefined): boolean {
  return value?.trim().toLowerCase() === STAR_PROGRAM
}

/** An off filter returns undefined so it drops out of the URL. */
export function serializeStar(star: boolean): string | undefined {
  return star ? STAR_PROGRAM : undefined
}

/** `?verified=1` turns the filter on; any other value counts as off. */
export function parseVerified(value: number | undefined): boolean {
  return value === VERIFIED_ON
}

/** An off filter returns undefined so it drops out of the URL. */
export function serializeVerified(verified: boolean): typeof VERIFIED_ON | undefined {
  return verified ? VERIFIED_ON : undefined
}

/** `?hof=1` turns the Hall of Fame filter on; any other value counts as off. */
export function parseHallOfFame(value: number | undefined): boolean {
  return value === HALL_OF_FAME_ON
}

/** Returns undefined when off, so the filter leaves the URL. */
export function serializeHallOfFame(on: boolean): typeof HALL_OF_FAME_ON | undefined {
  return on ? HALL_OF_FAME_ON : undefined
}

/** `?team=1` turns the team card filter on; any other value counts as off. */
export function parseTeam(value: number | undefined): boolean {
  return value === TEAM_ON
}

/** Returns undefined when off, so the filter leaves the URL. */
export function serializeTeam(on: boolean): typeof TEAM_ON | undefined {
  return on ? TEAM_ON : undefined
}
