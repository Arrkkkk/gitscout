import type { ListPlayer } from "@/types/player.types"

import type { DuelSide } from "@/helpers/duel"

import { PlayerCombobox } from "@/components/shared/PlayerCombobox"
import * as m from "@/paraglide/messages.js"

type DuelSideSearchProps = {
  id: string
  /** As on the duel page: the left side is blue, the right one orange. */
  side: DuelSide
  label: string
  player: ListPlayer | null
  /** Logins the search leaves out (the other side). */
  exclude: readonly string[]
  onChange: (player: ListPlayer | null) => void
  onCreate: (username: string) => void
  isCreating: boolean
}

/** One side's search box; it stays in place while the stage opens below it. */
export function DuelSideSearch({
  id,
  side,
  label,
  player,
  exclude,
  onChange,
  onCreate,
  isCreating
}: DuelSideSearchProps) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      {/* Only the box carries the transition name: it has the duel page's size, so it slides unscaled. */}
      <div
        className={
          side === "left"
            ? "lg:[view-transition-name:duel-picker-left]"
            : "lg:[view-transition-name:duel-picker-right]"
        }
      >
        <PlayerCombobox
          id={id}
          exclude={exclude}
          value={player}
          onChange={onChange}
          onCreate={onCreate}
          isCreating={isCreating}
          placeholder={m.duel_placeholder()}
          // The list is anchored to the box; keep the component's `data-chips` rule from shrinking it.
          contentClassName="min-w-80 data-[chips=true]:min-w-80"
          // Solid like the home page box, so the backdrop dots don't show through.
          inputClassName="w-full bg-card dark:bg-card"
          align={side === "right" ? "end" : "start"}
        />
      </div>
    </div>
  )
}
