import { Globe, Shapes } from "lucide-react"

import type { ListPlayer, Position } from "@/types/player.types"
import { COUNTRY_FLAG_URLS, FLAG_CLASS } from "@/constants/country-flag.constants"
import type { CountryCode } from "@/constants/player-country.constants"
import { POSITIONS } from "@/schemas/leaderboard-search.schema"

import { countryName, playerCountry, sortCountryCounts } from "@/helpers/player-country"
import { number } from "@/helpers/player-text"

import { FlagImage } from "@/components/shared/FlagImage"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu"
import * as m from "@/paraglide/messages.js"

/** The radio value that removes a filter. */
const ALL = "all"

type ShowcaseFiltersProps = {
  /** Every card on the page; the menus list only the countries and roles found among them. */
  players: readonly ListPlayer[]
  shown: number
  country: CountryCode | undefined
  position: Position | undefined
  onCountryChange: (country: CountryCode | undefined) => void
  onPositionChange: (position: Position | undefined) => void
}

/**
 * Country and role menus of the card showcase pages, styled like the leaderboard's. They filter the
 * cards already on the page, so they keep their state on the page instead of in the address.
 */
export function ShowcaseFilters({
  players,
  shown,
  country,
  position,
  onCountryChange,
  onPositionChange
}: ShowcaseFiltersProps) {
  const countryCounts = new Map<CountryCode, number>()
  const positionCounts = new Map<Position, number>()
  for (const player of players) {
    const code = playerCountry(player)
    if (code) countryCounts.set(code, (countryCounts.get(code) ?? 0) + 1)
    positionCounts.set(player.position, (positionCounts.get(player.position) ?? 0) + 1)
  }
  const countries = sortCountryCounts(
    [...countryCounts].map(([code, count]) => ({ country: code, count }))
  )
  const positions = POSITIONS.filter((item) => positionCounts.has(item))
  const filtered = Boolean(country || position)

  return (
    <div className="flex flex-wrap items-center gap-2">
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={
            country ? `${m.filter_country()}: ${countryName(country)}` : m.filter_country()
          }
          // The button's icon padding keys on a direct svg; the flag is an img, so it gets the same padding.
          className={buttonVariants({
            variant: "outline",
            size: "sm",
            className: "has-[>img]:px-2.5"
          })}
        >
          {country ? (
            <>
              <FlagImage src={COUNTRY_FLAG_URLS[country]} className={FLAG_CLASS} />
              {countryName(country)}
            </>
          ) : (
            <>
              <Globe aria-hidden />
              {m.filter_country()}
            </>
          )}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="max-h-80 w-auto min-w-56 overscroll-contain">
          <DropdownMenuGroup>
            <DropdownMenuLabel>{m.filter_country()}</DropdownMenuLabel>
            <DropdownMenuRadioGroup
              value={country ?? ALL}
              onValueChange={(value) =>
                onCountryChange(countries.find((item) => item.country === value)?.country)
              }
            >
              <DropdownMenuRadioItem value={ALL}>
                {m.filter_all_countries()}
                <Count value={players.length} />
              </DropdownMenuRadioItem>
              {countries.map((item) => (
                <DropdownMenuRadioItem key={item.country} value={item.country}>
                  <FlagImage src={COUNTRY_FLAG_URLS[item.country]} className={FLAG_CLASS} />
                  <span className="whitespace-nowrap">{countryName(item.country)}</span>
                  <Count value={item.count} />
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>

      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={position ? `${m.filter_position()}: ${position}` : m.filter_position()}
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          {position ? (
            <span aria-hidden data-role={position} className="role-fill size-2 rounded-full" />
          ) : (
            <Shapes aria-hidden />
          )}
          <span lang={position ? "en" : undefined}>{position ?? m.filter_position()}</span>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-auto min-w-48 overscroll-contain">
          <DropdownMenuGroup>
            <DropdownMenuLabel>{m.filter_position()}</DropdownMenuLabel>
            <DropdownMenuRadioGroup
              value={position ?? ALL}
              onValueChange={(value) => onPositionChange(positions.find((item) => item === value))}
            >
              <DropdownMenuRadioItem value={ALL}>
                {m.filter_all_positions()}
                <Count value={players.length} />
              </DropdownMenuRadioItem>
              {positions.map((item) => (
                <DropdownMenuRadioItem key={item} value={item} lang="en">
                  <span aria-hidden data-role={item} className="role-fill size-2 rounded-full" />
                  {item}
                  <Count value={positionCounts.get(item) ?? 0} />
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>

      {filtered ? (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            onCountryChange(undefined)
            onPositionChange(undefined)
          }}
        >
          {m.filter_clear()}
        </Button>
      ) : null}

      <p
        aria-live="polite"
        className="ms-auto font-mono text-sm text-muted-foreground tabular-nums"
      >
        {filtered
          ? m.players_count_filtered({ shown: number(shown), total: number(players.length) })
          : m.players_count({ count: number(players.length) })}
      </p>
    </div>
  )
}

function Count({ value }: { value: number }) {
  return (
    <span className="ms-auto ps-3 font-mono text-xs text-muted-foreground tabular-nums">
      {number(value)}
    </span>
  )
}
