import { useState } from "react"

import { useQuery } from "@tanstack/react-query"
import { cn } from "cn"

import type { ListPlayer } from "@/types/player.types"

import { percent, rarityLabel, statLabel } from "@/helpers/player-text"
import { RATING_CEILING, RATING_FLOOR } from "@/helpers/scoring/shown-rarity-range"

import { RarityChip } from "@/components/shared/player/RarityChip"
import { PlayerCombobox } from "@/components/shared/PlayerCombobox"
import { RichInlineText } from "@/components/shared/RichText"
import { Skeleton } from "@/components/ui/skeleton"
import { recordRatingLookup } from "@/features/players/api/rating-lookup.functions"
import { AboutStatCode } from "@/features/players/components/AboutStatCode"
import {
  DEFAULT_EXAMPLE_LOGIN,
  sampleWorkedExample,
  workedExampleFor
} from "@/features/players/helpers/worked-example"
import type { WorkedExample } from "@/features/players/helpers/worked-example"
import { playerQueryOptions } from "@/api/players.queries"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

const formatDecimals = (value: number, digits: number) =>
  new Intl.NumberFormat(getLocale(), {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits
  }).format(value)

const numberCell = "px-2 py-1.5 text-end font-mono text-xs tabular-nums sm:text-sm"

/**
 * A rating worked out: raw stats, times their weights, summed, then curved. It opens on a real card that
 * follows its refreshes; picking someone loads their card the way their profile does (the same cached read
 * and client cache), so it costs no more than opening that profile.
 */
export function AboutWorkedExample() {
  const [picked, setPicked] = useState<ListPlayer | null>(null)

  function pick(next: ListPlayer | null) {
    setPicked(next)
    if (!next) return
    // Counting is a side note: a failed count never reaches the person picking.
    recordRatingLookup({ data: { login: next.login } }).catch((error: unknown) => {
      console.error("[rating] lookup not counted", error)
    })
  }
  // The route prefetches the default card, so the first render already has it.
  const player = useQuery(playerQueryOptions(picked?.login ?? DEFAULT_EXAMPLE_LOGIN))
  // Only the default card falls back to the sample; a picked player that fails says so instead.
  const usesSample = !picked && player.isError
  const example = player.data
    ? workedExampleFor(player.data)
    : usesSample
      ? sampleWorkedExample()
      : null

  return (
    <div className="surface flex flex-col gap-3 p-3 sm:p-4">
      {/* The section heading already says "worked example" and the box names the player, so neither repeats. */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <label htmlFor="about-example-player" className="sr-only">
          {m.about_example_player_label()}
        </label>
        <div className="w-full sm:w-72">
          <PlayerCombobox
            id="about-example-player"
            value={picked ?? (usesSample ? null : (player.data ?? null))}
            onChange={pick}
            placeholder={m.about_example_pick()}
          />
        </div>
        {/* Says whose card opens the example; gone once someone picks a player of their own. */}
        {picked ? null : (
          <span className="text-xs text-muted-foreground">
            {usesSample
              ? m.about_example_sample_note()
              : m.about_example_default_note({ login: DEFAULT_EXAMPLE_LOGIN })}
          </span>
        )}
      </div>
      {example ? (
        <>
          <ExampleTable example={example} />
          <p className="text-sm text-pretty text-muted-foreground">
            <RichInlineText
              text={m.about_example_curve_note({
                floor: RATING_FLOOR,
                ceiling: RATING_CEILING,
                raw: formatDecimals(example.total, 2),
                exact: formatDecimals(example.exact, 2),
                ovr: example.ovr
              })}
            />
          </p>
        </>
      ) : player.isError ? (
        <p className="text-sm text-muted-foreground">{m.about_example_error()}</p>
      ) : (
        <div className="flex flex-col gap-2" aria-busy>
          <span className="sr-only">{m.about_example_loading()}</span>
          {Array.from({ length: 8 }, (_, index) => (
            <Skeleton key={index} className="h-8 w-full" />
          ))}
        </div>
      )}
    </div>
  )
}

function ExampleTable({ example }: { example: WorkedExample }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-xs text-muted-foreground">
            <th scope="col" className="py-1.5 pe-2 text-start font-normal">
              {m.about_parts_col_part()}
            </th>
            <th scope="col" className="hidden px-2 py-1.5 text-end font-normal sm:table-cell">
              {m.about_example_col_card()}
            </th>
            <th scope="col" className="px-2 py-1.5 text-end font-normal">
              {m.about_example_col_raw()}
            </th>
            <th scope="col" className="px-2 py-1.5 text-end font-normal">
              {m.about_example_col_weight()}
            </th>
            <th scope="col" className="py-1.5 ps-2 text-end font-normal">
              {m.about_example_col_share()}
            </th>
          </tr>
        </thead>
        <tbody>
          {example.rows.map((row) => (
            <tr key={row.key} className="border-t text-foreground/80">
              <th scope="row" className="py-1.5 pe-2 text-start font-normal">
                <span className="flex items-center gap-2">
                  <AboutStatCode statKey={row.key} />
                  <span className="hidden sm:inline">{statLabel(row.key)}</span>
                  <span className="sr-only sm:hidden">{statLabel(row.key)}</span>
                </span>
              </th>
              <td className={cn(numberCell, "hidden text-muted-foreground sm:table-cell")}>
                {row.shown}
              </td>
              <td className={numberCell}>{formatDecimals(row.raw, 1)}</td>
              <td className={cn(numberCell, "text-muted-foreground")}>
                {m.about_example_times({ weight: percent(row.weight * 100) })}
              </td>
              <td className={cn(numberCell, "pe-0")}>{formatDecimals(row.contribution, 2)}</td>
            </tr>
          ))}
        </tbody>
        {/* The two results stand out from the rows above: the total on a soft band, the rating as its card. */}
        <tfoot>
          <tr className="border-t bg-muted/50">
            <th scope="row" colSpan={4} className="py-2.5 ps-2 pe-2 text-start font-medium">
              {m.about_example_total()}
            </th>
            <td className={cn(numberCell, "pe-2 text-base font-semibold text-foreground")}>
              {formatDecimals(example.total, 2)}
            </td>
          </tr>
          <tr className="border-t">
            <th scope="row" colSpan={4} className="py-2.5 ps-2 pe-2 text-start font-medium">
              {m.about_example_rating({ rarity: rarityLabel(example.rarity) })}
            </th>
            <td className="py-2 ps-2 pe-2">
              <span className="flex items-center justify-end gap-2">
                <span className="font-mono text-sm text-muted-foreground tabular-nums">
                  {m.about_example_rating_exact({ exact: formatDecimals(example.exact, 2) })}
                </span>
                <RarityChip ovr={example.ovr} rarity={example.rarity} />
              </span>
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  )
}
