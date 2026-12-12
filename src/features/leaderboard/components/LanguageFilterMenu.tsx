import { Code } from "lucide-react"

import type { LeaderboardFacets } from "@/types/player.types"

import { number } from "@/helpers/player-text"

import { useLeaderboardSearch } from "@/hooks/use-leaderboard-search"

import { LanguageIcon } from "@/components/shared/icons/LanguageIcon"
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

type LanguageFilterMenuProps = {
  facets: Pick<LeaderboardFacets, "languages" | "languageTotal">
}

/** Programming languages of the developers the other filters leave, the most used first. */
export function LanguageFilterMenu({ facets }: LanguageFilterMenuProps) {
  const { filters, setFilters } = useLeaderboardSearch()
  const selected = filters.language

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={
          selected ? `${m.filter_language_label()}: ${selected}` : m.filter_language_label()
        }
        className={buttonVariants({ variant: "outline", size: "sm" })}
      >
        {selected ? <LanguageIcon name={selected} /> : <Code aria-hidden />}
        {selected ?? m.filter_language()}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="max-h-80 w-auto min-w-56 overscroll-contain">
        <DropdownMenuGroup>
          <DropdownMenuLabel>{m.filter_language_label()}</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={selected ?? ALL}
            onValueChange={(value) =>
              setFilters({
                language: facets.languages.find((item) => item.language === value)?.language
              })
            }
          >
            <DropdownMenuRadioItem value={ALL}>
              {m.filter_all_languages()}
              <Count value={facets.languageTotal} />
            </DropdownMenuRadioItem>
            {facets.languages.map(({ language, count }) => (
              <DropdownMenuRadioItem key={language} value={language}>
                <LanguageIcon name={language} />
                <span lang="en" className="whitespace-nowrap">
                  {language}
                </span>
                <Count value={count} />
              </DropdownMenuRadioItem>
            ))}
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
