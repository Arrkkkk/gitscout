import { Globe } from "lucide-react"

import type { LeaderboardFacets } from "@/types/player.types"
import { COUNTRY_FLAG_URLS, FLAG_CLASS } from "@/constants/country-flag.constants"
import { UNKNOWN_COUNTRY } from "@/constants/player-country.constants"

import { parseCountry } from "@/helpers/leaderboard/filter-params"
import { countryName, sortCountryCounts } from "@/helpers/player-country"
import { number } from "@/helpers/player-text"

import { useLeaderboardSearch } from "@/hooks/use-leaderboard-search"

import { FlagImage } from "@/components/shared/FlagImage"
import { buttonVariants } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu"
import * as m from "@/paraglide/messages.js"

/** Value of the "all" option in the radio group; clears the filter. */
const ALL = "all"

type CountryFilterMenuProps = {
  facets: Pick<LeaderboardFacets, "countries" | "unknownCountry" | "countryTotal">
}

/**
 * A separate menu from the role and card filters because the country list can grow long.
 * Countries are sorted from most to fewest players; those with an unknown country sit at the bottom as "Unknown".
 */
export function CountryFilterMenu({ facets }: CountryFilterMenuProps) {
  const { filters, setFilters } = useLeaderboardSearch()
  const countries = sortCountryCounts(facets.countries)
  const unknown = facets.unknownCountry
  const selected = filters.country
  const selectedLabel =
    selected === UNKNOWN_COUNTRY
      ? m.country_unknown()
      : selected
        ? countryName(selected)
        : undefined

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={selectedLabel ? `${m.filter_country()}: ${selectedLabel}` : m.filter_country()}
        // The button's icon padding keys on a direct svg; the flag is an img, so it gets the same padding.
        className={buttonVariants({
          variant: "outline",
          size: "sm",
          className: "has-[>img]:px-2.5"
        })}
      >
        {selected && selected !== UNKNOWN_COUNTRY ? (
          <>
            <FlagImage src={COUNTRY_FLAG_URLS[selected]} className={FLAG_CLASS} />
            {countryName(selected)}
          </>
        ) : (
          <>
            <Globe aria-hidden />
            {selected === UNKNOWN_COUNTRY ? m.country_unknown() : m.filter_country()}
          </>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="max-h-80 w-auto min-w-56 overscroll-contain">
        <DropdownMenuGroup>
          <DropdownMenuLabel>{m.filter_country()}</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={selected ?? ALL}
            onValueChange={(value) => setFilters({ country: parseCountry(String(value)) })}
          >
            <DropdownMenuRadioItem value={ALL}>
              {m.filter_all_countries()}
              <Count value={facets.countryTotal} />
            </DropdownMenuRadioItem>
            {countries.map(({ country, count }) => {
              return (
                <DropdownMenuRadioItem key={country} value={country}>
                  <FlagImage src={COUNTRY_FLAG_URLS[country]} className={FLAG_CLASS} />
                  <span className="whitespace-nowrap">{countryName(country)}</span>
                  <Count value={count} />
                </DropdownMenuRadioItem>
              )
            })}
            {unknown > 0 || selected === UNKNOWN_COUNTRY ? (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuRadioItem value={UNKNOWN_COUNTRY}>
                  {m.country_unknown()}
                  <Count value={unknown} />
                </DropdownMenuRadioItem>
              </>
            ) : null}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function Count({ value }: { value: number }) {
  return (
    <span className="ms-auto ps-3 font-mono text-xs text-muted-foreground tabular-nums">
      {number(value)}
    </span>
  )
}
