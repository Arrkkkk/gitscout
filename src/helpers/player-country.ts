import { COUNTRIES, UNKNOWN_COUNTRY } from "@/constants/player-country.constants"
import type { CountryCode, CountryFilter } from "@/constants/player-country.constants"

import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"
import type { Locale } from "@/paraglide/runtime.js"

type CountryHolder = { login: string; country?: string | null; claimedCountry?: string | null }

/**
 * The player's country: first the `players.country` column (set by hand or by the card owner), then the
 * country derived from the GitHub location. `undefined` when neither is known.
 */
export function playerCountry(player: CountryHolder): CountryCode | undefined {
  const claimed = COUNTRIES.find((country) => country === player.claimedCountry)
  if (claimed) return claimed
  // The summary in the database is read without validation; an unrecognized value becomes "unknown" instead of a flag.
  return COUNTRIES.find((country) => country === player.country)
}

/** Its counterpart in the country filter: those with an unknown country count as "unknown". */
export function playerCountryFilter(player: CountryHolder): CountryFilter {
  return playerCountry(player) ?? UNKNOWN_COUNTRY
}

/**
 * Names written here instead of read from `Intl`. The US has a long name that overflows the menu ("ABD" instead of
 * "Amerika Birleşik Devletleri") and DR Congo reads "Kongo - Kinşasa"; Node, Chrome and Safari name the others differently, which broke hydration.
 */
const FIXED_NAMES: Partial<Record<CountryCode, typeof m.country_us>> = {
  US: m.country_us,
  CN: m.country_cn,
  HK: m.country_hk,
  PS: m.country_ps,
  CD: m.country_cd
}

/**
 * Country name in the given language (default: the current language), from the browser's and Node's own country name list
 * ("Almanya" / "Germany").
 */
export function countryName(country: CountryCode, locale: Locale = getLocale()): string {
  const fixed = FIXED_NAMES[country]
  if (fixed) return fixed({}, { locale })
  return new Intl.DisplayNames([locale], { type: "region" }).of(country) ?? country
}

type CountryCount = { country: CountryCode; count: number }

/**
 * Countries present in the table, from the most crowded to the least; ties go in alphabetical order for the current language.
 * Unknowns are counted separately and sit last in the menu.
 */
export function countPlayerCountries(players: readonly CountryHolder[]): {
  countries: CountryCount[]
  unknown: number
} {
  const counts = new Map<CountryCode, number>()
  let unknown = 0
  for (const player of players) {
    const country = playerCountry(player)
    if (country) counts.set(country, (counts.get(country) ?? 0) + 1)
    else unknown++
  }
  const countries = sortCountryCounts([...counts].map(([country, count]) => ({ country, count })))
  return { countries, unknown }
}

/**
 * Most players first, then by country name in the page language. Counts from the server are re-sorted in the
 * browser because the server doesn't know the reader's language.
 */
export function sortCountryCounts(countries: readonly CountryCount[]): CountryCount[] {
  const collator = new Intl.Collator(getLocale())
  return [...countries].sort(
    (a, b) => b.count - a.count || collator.compare(countryName(a.country), countryName(b.country))
  )
}
