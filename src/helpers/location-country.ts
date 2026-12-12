import { AMBIGUOUS_ISO_CODES, LOCATION_ALIASES } from "@/constants/location-country.constants"
import { COUNTRIES } from "@/constants/player-country.constants"
import type { CountryCode } from "@/constants/player-country.constants"

const MAX_ALIAS_WORDS = 3

/**
 * Normalizes for a comparison independent of case, accents and Turkish characters:
 * "İstanbul" and "ISTANBUL" both become "istanbul". Anything other than letters and digits becomes a space.
 */
function fold(text: string): string {
  return text
    .replace(/[İIı]/g, "i")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .replace(/ß/g, "ss")
    .replace(/ø/g, "o")
    .replace(/ł/g, "l")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
}

const aliasIndex: ReadonlyMap<string, CountryCode> = new Map(
  COUNTRIES.flatMap((country) =>
    LOCATION_ALIASES[country].map((alias) => [fold(alias), country] as const)
  )
)

function isCountryCode(value: string): value is CountryCode {
  return COUNTRIES.some((country) => country === value)
}

/** A flag emoji like 🇹🇷 is two regional indicator letters; extracts the code. */
function flagEmojiCountry(text: string): CountryCode | undefined {
  const letters = [...text]
    .map((char) => char.codePointAt(0) ?? 0)
    .filter((code) => code >= 0x1f1e6 && code <= 0x1f1ff)
    .map((code) => String.fromCharCode(code - 0x1f1e6 + 65))
  for (let index = letters.length - 2; index >= 0; index -= 2) {
    const code = `${letters[index]}${letters[index + 1]}`
    if (isCountryCode(code)) return code
  }
  return undefined
}

/** Finds the last, longest alias in a part: "Remote, Istanbul Turkey" → Turkey. */
function segmentCountry(segment: string): CountryCode | undefined {
  const raw = segment.trim()
  if (/^[A-Z]{2}$/.test(raw) && isCountryCode(raw) && !AMBIGUOUS_ISO_CODES.has(raw)) return raw

  const words = fold(raw).split(" ").filter(Boolean)
  for (let end = words.length; end > 0; end--) {
    for (let size = Math.min(MAX_ALIAS_WORDS, end); size > 0; size--) {
      const country = aliasIndex.get(words.slice(end - size, end).join(" "))
      if (country) return country
    }
  }
  return undefined
}

/**
 * Extracts the country from the free-text location on a GitHub profile; `undefined` if none is found.
 * The last part is the most reliable ("Paris, Texas" is the US), so parts are checked from the end to the start.
 * Only countries that have a flag are returned.
 */
export function countryFromLocation(location: string | null | undefined): CountryCode | undefined {
  if (!location) return undefined
  const flag = flagEmojiCountry(location)
  if (flag) return flag
  const segments = location.split(/[,;/|·•]|\s[-–—]\s/)
  for (let index = segments.length - 1; index >= 0; index--) {
    const country = segmentCountry(segments[index] ?? "")
    if (country) return country
  }
  return undefined
}
