import { ChevronDown, Shirt } from "lucide-react"

import { FLAG_CLASS } from "@/constants/country-flag.constants"
import { FIELD_TRIGGER_CLASS } from "@/constants/form.constants"
import { TEAM_COUNTRY_FLAG_URLS, TEAM_COUNTRY_NAMES } from "@/constants/team-country.constants"
import { TEAM_NAMES, TEAMS } from "@/constants/team.constants"
import type { Team } from "@/constants/team.constants"

import { sortedTeamCountries, sortedTeams } from "@/helpers/team-sort"

import { FlagImage } from "@/components/shared/FlagImage"
import { TeamCrest } from "@/components/shared/icons/TeamCrest"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu"
import * as m from "@/paraglide/messages.js"

/** Value of the "I don't support a team" option in the menu. */
const NONE = "none"

type FavoriteTeamFieldProps = {
  value: Team | null
  onChange: (team: Team | null) => void
  disabled: boolean
}

/**
 * Favorite team picker (its heading is in the form): countries open as submenus, teams are listed with their crests. Countries and teams
 * are sorted alphabetically in the current language. The form doesn't grow as the team count does.
 */
export function FavoriteTeamField({ value, onChange, disabled }: FavoriteTeamFieldProps) {
  const select = (next: unknown) => onChange(TEAMS.find((team) => team === next) ?? null)

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        type="button"
        aria-labelledby="team-label team-value"
        disabled={disabled}
        className={FIELD_TRIGGER_CLASS}
      >
        <span className="flex min-w-0 items-center gap-2">
          {value ? (
            <TeamCrest team={value} adaptive className="size-5 shrink-0" />
          ) : (
            <Shirt aria-hidden />
          )}
          <span id="team-value" className="truncate">
            {value ? TEAM_NAMES[value] : m.team_unset()}
          </span>
        </span>
        <ChevronDown aria-hidden className="text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-auto min-w-56">
        <DropdownMenuRadioGroup value={value ?? NONE} onValueChange={select}>
          <DropdownMenuRadioItem value={NONE} closeOnClick>
            {m.team_unset()}
          </DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        {/* Each country opens in its own submenu: the menu doesn't grow as the team count does. */}
        {sortedTeamCountries().map((country) => {
          const selected = value !== null && sortedTeams(country).includes(value)
          return (
            <DropdownMenuSub key={country}>
              <DropdownMenuSubTrigger className={selected ? "font-medium" : undefined}>
                <FlagImage src={TEAM_COUNTRY_FLAG_URLS[country]} className={FLAG_CLASS} />
                {TEAM_COUNTRY_NAMES[country]()}
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent className="min-w-56">
                <DropdownMenuRadioGroup value={value ?? NONE} onValueChange={select}>
                  {sortedTeams(country).map((team) => (
                    <DropdownMenuRadioItem key={team} value={team} closeOnClick>
                      <TeamCrest team={team} adaptive className="size-5 shrink-0" />
                      <span className="whitespace-nowrap">{TEAM_NAMES[team]}</span>
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuSubContent>
            </DropdownMenuSub>
          )
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
