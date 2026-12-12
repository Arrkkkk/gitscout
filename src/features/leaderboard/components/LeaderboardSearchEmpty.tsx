import { X } from "lucide-react"

import { number } from "@/helpers/player-text"

import { AddPlayerForm } from "@/components/shared/AddPlayerForm"
import { CtaCardFan } from "@/components/shared/player/CtaCardFan"
import { Button } from "@/components/ui/button"
import * as m from "@/paraglide/messages.js"

type LeaderboardSearchEmptyProps = {
  /** The name that matched no card; it fills the form. */
  query: string
  /** Cards on the list, for the count line. */
  total: number
  onClear: () => void
}

/**
 * A search that matched no one: the person may simply not have a card yet. Drawn like the get-your-card boxes
 * (`GetYourCard`), with the searched name already in the form.
 */
export function LeaderboardSearchEmpty({ query, total, onClear }: LeaderboardSearchEmptyProps) {
  return (
    <section
      aria-labelledby="leaderboard-search-empty-heading"
      data-rarity="gold"
      className="cta-band group relative isolate flex w-full items-center gap-8 overflow-hidden rounded-xl border p-5 sm:p-7"
    >
      <div className="flex min-w-0 flex-1 flex-col gap-4">
        <div className="flex flex-col gap-1.5 max-sm:pe-20">
          <p className="font-mono text-xs font-medium text-(--tier)">
            {m.cta_band_count({ total: number(total) })}
          </p>
          <h2
            id="leaderboard-search-empty-heading"
            className="font-display text-2xl font-semibold tracking-tight text-balance break-words sm:text-3xl"
          >
            {m.leaderboard_search_empty({ query })}
          </h2>
        </div>
        <p className="-mt-1 text-sm text-balance text-muted-foreground">
          {m.leaderboard_search_empty_hint()}
        </p>
        <AddPlayerForm
          key={query}
          source="leaderboard"
          defaultUsername={query}
          submitLabel={m.leaderboard_search_submit()}
          compact
          secondaryAction={
            <Button
              type="button"
              variant="outline"
              size="lg"
              className="h-11 px-5"
              onClick={onClear}
            >
              <X aria-hidden />
              {m.leaderboard_search_clear()}
            </Button>
          }
        />
      </div>
      {/* On a phone the fan sits small in the corner; wider, it gets its own column. */}
      <CtaCardFan className="absolute top-5 right-9 sm:hidden" />
      <div className="relative hidden h-36 w-40 shrink-0 sm:block">
        <CtaCardFan className="absolute top-6 left-1/2 -translate-x-1/2 scale-[1.6]" />
      </div>
    </section>
  )
}
