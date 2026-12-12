import { TEAM_COUNTRY_NAMES } from "@/constants/team-country.constants"
import { TEAM_COUNTRIES, TEAM_NAMES, TEAMS_BY_COUNTRY } from "@/constants/team.constants"
import type { Team, TeamCountry } from "@/constants/team.constants"

import { getLocale } from "@/paraglide/runtime.js"

/** Team countries, alphabetical by their names in the current language (in Turkish "İngiltere" comes before "İspanya"). */
export function sortedTeamCountries(): TeamCountry[] {
  const collator = new Intl.Collator(getLocale())
  return [...TEAM_COUNTRIES].sort((a, b) =>
    collator.compare(TEAM_COUNTRY_NAMES[a](), TEAM_COUNTRY_NAMES[b]())
  )
}

/** A country's teams, alphabetical by club name. */
export function sortedTeams(country: TeamCountry): Team[] {
  const collator = new Intl.Collator(getLocale())
  const teams: readonly Team[] = TEAMS_BY_COUNTRY[country]
  return [...teams].sort((a, b) => collator.compare(TEAM_NAMES[a], TEAM_NAMES[b]))
}
