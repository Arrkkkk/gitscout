import { COUNTRY_FLAG_URLS, ENGLAND_FLAG_URL } from "@/constants/country-flag.constants"
import type { TeamCountry } from "@/constants/team.constants"

import * as m from "@/paraglide/messages.js"

/** Names of the team countries; messages are written in the current language when read. */
export const TEAM_COUNTRY_NAMES = {
  turkey: m.team_country_turkey,
  england: m.team_country_england,
  spain: m.team_country_spain,
  germany: m.team_country_germany,
  italy: m.team_country_italy,
  france: m.team_country_france
} as const satisfies Record<TeamCountry, () => string>

/** Flag addresses of the team countries. England shows England's flag, not the United Kingdom's. */
export const TEAM_COUNTRY_FLAG_URLS = {
  turkey: COUNTRY_FLAG_URLS.TR,
  england: ENGLAND_FLAG_URL,
  spain: COUNTRY_FLAG_URLS.ES,
  germany: COUNTRY_FLAG_URLS.DE,
  italy: COUNTRY_FLAG_URLS.IT,
  france: COUNTRY_FLAG_URLS.FR
} as const satisfies Record<TeamCountry, string>
