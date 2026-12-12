import { Shapes } from "lucide-react"

import type { LeaderboardFacets } from "@/types/player.types"

import { useLeaderboardSearch } from "@/hooks/use-leaderboard-search"

import { buttonVariants } from "@/components/ui/button"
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

/** The radio value that removes the filter. */
const ALL = "all"

type RoleFilterMenuProps = {
  facets: Pick<LeaderboardFacets, "positions">
}

/** Role filter with the selected role on the trigger, like the country and language menus. */
export function RoleFilterMenu({ facets }: RoleFilterMenuProps) {
  const { filters, setFilters } = useLeaderboardSearch()
  const selected = filters.positions[0]

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={selected ? `${m.filter_position()}: ${selected}` : m.filter_position()}
        className={buttonVariants({ variant: "outline", size: "sm" })}
      >
        {selected ? (
          <span aria-hidden data-role={selected} className="role-fill size-2 rounded-full" />
        ) : (
          <Shapes aria-hidden />
        )}
        <span lang={selected ? "en" : undefined}>{selected ?? m.filter_position()}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-auto min-w-48 overscroll-contain">
        <DropdownMenuGroup>
          <DropdownMenuLabel>{m.filter_position()}</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={selected ?? ALL}
            onValueChange={(value) => {
              const position = facets.positions.find((item) => item === value)
              setFilters({ positions: position ? [position] : [] })
            }}
          >
            <DropdownMenuRadioItem value={ALL}>{m.filter_all_positions()}</DropdownMenuRadioItem>
            {facets.positions.map((position) => (
              <DropdownMenuRadioItem key={position} value={position} lang="en">
                <span aria-hidden data-role={position} className="role-fill size-2 rounded-full" />
                {position}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
