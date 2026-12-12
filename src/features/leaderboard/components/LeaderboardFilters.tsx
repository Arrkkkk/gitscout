import { BadgeCheck, Crown, ListFilter, Shirt, Star } from "lucide-react"

import type { LeaderboardFacets } from "@/types/player.types"

import { useLeaderboardSearch } from "@/hooks/use-leaderboard-search"

import { buttonVariants } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu"
import * as m from "@/paraglide/messages.js"

type LeaderboardFiltersProps = {
  facets: Pick<LeaderboardFacets, "hasStars" | "hasVerified" | "hasHallOfFame" | "hasTeam">
}

/** An item's focus style paints all its children; they inherit the svg's color so icon strokes don't turn white. */
const KEEP_ICON_COLOR = "focus:**:text-inherit"

/**
 * The less used on/off filters (GitHub Star, Hall of Fame, verified, team card) behind one "More" menu; role, country and language
 * have their own menus. Only options that exist in the table are listed, and nothing renders without any.
 */
export function LeaderboardFilters({ facets }: LeaderboardFiltersProps) {
  const { filters, setFilters } = useLeaderboardSearch()
  const { hasStars, hasVerified, hasHallOfFame, hasTeam } = facets
  if (!hasStars && !hasVerified && !hasHallOfFame && !hasTeam) return null
  const activeCount = [filters.star, filters.verified, filters.hallOfFame, filters.team].filter(
    Boolean
  ).length

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className={buttonVariants({ variant: "outline", size: "sm" })}>
        <ListFilter aria-hidden />
        {m.filter_more()}
        {activeCount > 0 ? (
          <span className="rounded-sm bg-foreground px-1.5 text-xs text-background">
            {activeCount}
            <span className="sr-only"> {m.filter_selected()}</span>
          </span>
        ) : null}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-44 overscroll-contain">
        {hasStars ? (
          <DropdownMenuCheckboxItem
            className={KEEP_ICON_COLOR}
            checked={filters.star}
            onCheckedChange={(checked) => setFilters({ star: checked })}
          >
            <Star aria-hidden className="size-3.5 fill-github-star text-github-star!" />
            {m.github_star()}
          </DropdownMenuCheckboxItem>
        ) : null}
        {hasHallOfFame ? (
          <DropdownMenuCheckboxItem
            className={KEEP_ICON_COLOR}
            checked={filters.hallOfFame}
            onCheckedChange={(checked) => setFilters({ hallOfFame: checked })}
          >
            <Crown aria-hidden className="size-3.5 text-amber-400!" />
            {m.nav_hall_of_fame()}
          </DropdownMenuCheckboxItem>
        ) : null}
        {hasVerified ? (
          <DropdownMenuCheckboxItem
            className={KEEP_ICON_COLOR}
            checked={filters.verified}
            onCheckedChange={(checked) => setFilters({ verified: checked })}
          >
            <BadgeCheck aria-hidden className="size-3.5 text-verified!" />
            {m.filter_verified()}
          </DropdownMenuCheckboxItem>
        ) : null}
        {hasTeam ? (
          <DropdownMenuCheckboxItem
            className={KEEP_ICON_COLOR}
            checked={filters.team}
            onCheckedChange={(checked) => setFilters({ team: checked })}
          >
            <Shirt aria-hidden className="size-3.5" />
            {m.filter_team()}
          </DropdownMenuCheckboxItem>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
