import { COUNTRIES } from "@/constants/player-country.constants"
import type { CountryCode } from "@/constants/player-country.constants"

// `no-inline` because every flag is under Vite's 4 KB inline limit: without it each one would come back
// as a data URI and the SVGs would land in the bundle again.
const FLAG_FILES = import.meta.glob<string>("/src/assets/flags/*.svg", {
  query: "?url&no-inline",
  import: "default",
  eager: true
})

const flagUrl = (file: string) => FLAG_FILES[`/src/assets/flags/${file}.svg`] ?? ""

/**
 * Hashed addresses of the country flags, shown with `<img>`. Emoji flags render as letters on Windows,
 * so the package's SVGs are used; `pnpm flags:sync` copies them into `src/assets/flags`.
 */
export const COUNTRY_FLAG_URLS = Object.fromEntries(
  COUNTRIES.map((country) => [country, flagUrl(country)])
) as Record<CountryCode, string>

/** England's own flag (not the United Kingdom's), for the favourite team. */
export const ENGLAND_FLAG_URL = flagUrl("GB-ENG")

/**
 * All flags are 3:2; a thin outline keeps light flags from fading into the background.
 * `size-auto` stops menus and buttons from forcing a 16×16 square on icons without a `size-` class, and
 * `max-w-none` undoes preflight's `max-width: 100%` on images, which never applied to the inline SVG.
 */
export const FLAG_CLASS =
  "inline-block size-auto h-2.5 max-w-none shrink-0 rounded-[2px] outline outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10"
