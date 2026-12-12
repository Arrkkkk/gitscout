import * as FLAG_SVGS from "country-flag-icons/string/3x2"

import type { CountryCode } from "@/constants/player-country.constants"

import { svgDataUri } from "@/features/og/helpers/svg-data-uri"

/** The country flag from the same flag set the site uses, as an embedded SVG; 3:2, sized by its height. */
export function OgFlag({ country, height = 36 }: { country: CountryCode; height?: number }) {
  const src = ogFlagSrc(country)
  if (!src) return null
  return <img src={src} width={height * 1.5} height={height} style={{ borderRadius: height / 6 }} />
}

/**
 * The flag as an embedded SVG address, for images drawn on the server. Server only: importing it in the
 * browser would bundle every flag; pages use `COUNTRY_FLAG_URLS` instead.
 */
export function ogFlagSrc(country: CountryCode): string | undefined {
  const svg = (FLAG_SVGS as Record<string, string>)[country]
  return svg ? svgDataUri(svg) : undefined
}
