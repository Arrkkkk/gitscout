import { Columns3 } from "lucide-react"

import {
  EXTRA_COLUMNS,
  HIDEABLE_COLUMNS,
  MAX_EXTRA_COLUMNS
} from "@/schemas/leaderboard-search.schema"
import type { HideableColumn } from "@/schemas/leaderboard-search.schema"

import { extraColumnLabel } from "@/helpers/leaderboard/extra-column-text"
import { isDefaultExtraColumns } from "@/helpers/leaderboard/extra-columns"

import { useLeaderboardSearch } from "@/hooks/use-leaderboard-search"

import { buttonVariants } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu"
import * as m from "@/paraglide/messages.js"

const HIDEABLE_LABELS = {
  change: m.col_change,
  role: m.col_position,
  language: m.filter_language_label,
  stats: m.columns_stats
} satisfies Record<HideableColumn, () => string>

/** Hides the rank change, role, languages and stats, and adds up to three columns to the table; the choice lives in the URL, so a shared link keeps it. */
export function LeaderboardColumnsMenu() {
  const { extraColumns, hiddenColumns, toggleColumn, toggleHidden } = useLeaderboardSearch()
  const full = extraColumns.length >= MAX_EXTRA_COLUMNS

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className={buttonVariants({ variant: "outline", size: "sm" })}>
        <Columns3 aria-hidden />
        {/* Icon only on phones, where the table scrolls sideways anyway. */}
        <span className="max-sm:sr-only">{m.columns_button()}</span>
        {/* The count marks the reader's own choice, not the columns the table opens with. */}
        {extraColumns.length > 0 && !isDefaultExtraColumns(extraColumns) ? (
          <span className="rounded-sm bg-foreground px-1.5 text-xs text-background">
            {extraColumns.length}
            <span className="sr-only"> {m.columns_selected()}</span>
          </span>
        ) : null}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-auto min-w-56 overscroll-contain">
        <DropdownMenuGroup>
          <DropdownMenuLabel>{m.columns_default()}</DropdownMenuLabel>
          {HIDEABLE_COLUMNS.map((column) => (
            <DropdownMenuCheckboxItem
              key={column}
              checked={!hiddenColumns.includes(column)}
              onCheckedChange={(checked) => toggleHidden(column, checked)}
            >
              {HIDEABLE_LABELS[column]()}
            </DropdownMenuCheckboxItem>
          ))}
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuLabel>{m.columns_limit({ max: MAX_EXTRA_COLUMNS })}</DropdownMenuLabel>
          {EXTRA_COLUMNS.map((column) => {
            const shown = extraColumns.includes(column)
            return (
              <DropdownMenuCheckboxItem
                key={column}
                checked={shown}
                disabled={full && !shown}
                onCheckedChange={(checked) => toggleColumn(column, checked)}
              >
                {extraColumnLabel(column)}
              </DropdownMenuCheckboxItem>
            )
          })}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
