import { getLocale } from "@/paraglide/runtime.js"
import type { Locale } from "@/paraglide/runtime.js"

/** Flattens accents and the dotless ı: typing "omer" finds "Ömer", typing "gurlu" finds "GÜRLÜ". */
function normalizeSearch(text: string, locale: Locale): string {
  return text
    .toLocaleLowerCase(locale)
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/ı/g, "i")
    .trim()
}

/** Whether it appears in the player name or username; a leading @ is ignored. */
// `locale` is passed explicitly on the server, where there is no page locale to read.
export function matchesPlayer(
  player: { name: string; login: string },
  query: string,
  locale: Locale = getLocale()
): boolean {
  const q = normalizeSearch(query.replace(/^@/, ""), locale)
  return (
    q === "" ||
    normalizeSearch(player.name, locale).includes(q) ||
    normalizeSearch(player.login, locale).includes(q)
  )
}

/** Whether the searched phrase appears in the text; accents and case are ignored. */
export function matchesText(text: string, query: string): boolean {
  const locale = getLocale()
  const q = normalizeSearch(query, locale)
  return q === "" || normalizeSearch(text, locale).includes(q)
}
