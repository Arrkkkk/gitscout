import type { ListPlayer } from "@/types/player.types"

import { avatarSrc } from "@/helpers/avatar-src"

import { PlayerCardMedium } from "@/components/shared/player/PlayerCardMedium"
import { RarityChip } from "@/components/shared/player/RarityChip"
import { Skeleton } from "@/components/ui/skeleton"
import { DuelEmptySide } from "@/features/duels/components/DuelEmptySide"
import { useRivals } from "@/features/duels/hooks/use-rivals"
import * as m from "@/paraglide/messages.js"

type DuelRivalsProps = {
  /** The picked player the suggestions are matched to. */
  player: ListPlayer
  /** Search box of the side still waiting, focused when there is nobody to suggest. */
  inputId: string
  onPick: (player: ListPlayer) => void
}

const PLACEHOLDERS = ["a", "b", "c", "d"] as const

/**
 * Fills the side still waiting with rivals close to the picked player: four cards on wide screens, four
 * short rows next to the picked card on phones.
 */
export function DuelRivals({ player, inputId, onPick }: DuelRivalsProps) {
  const { data: rivals, isPending } = useRivals(player.login)

  if (!isPending && !rivals?.length) {
    return <DuelEmptySide inputId={inputId} text={m.duel_pick_rival()} />
  }

  return (
    <section aria-label={m.duel_rivals()} aria-busy={isPending}>
      <ul className="grid gap-1.5 lg:grid-cols-2 lg:gap-x-4 lg:gap-y-4">
        {rivals
          ? rivals.map((rival) => (
              <li key={rival.login} className="card-lift relative min-w-0 rounded-2xl">
                <div className="max-lg:hidden">
                  <PlayerCardMedium player={rival} />
                </div>
                <div aria-hidden className="surface flex h-13 items-center gap-2 px-2 lg:hidden">
                  <img
                    src={avatarSrc(rival.avatarUrl, 32)}
                    alt=""
                    width={32}
                    height={32}
                    className="size-7 shrink-0 rounded-full bg-muted"
                  />
                  <span className="min-w-0 flex-1 truncate text-xs font-medium">{rival.name}</span>
                  <RarityChip ovr={rival.ovr} rarity={rival.rarity} size="sm" />
                </div>
                <button
                  type="button"
                  onClick={() => onPick(rival)}
                  aria-label={m.duel_pick_rival_named({ name: rival.name })}
                  className="absolute inset-0 cursor-pointer rounded-2xl outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
                />
              </li>
            ))
          : PLACEHOLDERS.map((key) => (
              <li key={key}>
                <Skeleton className="h-13 rounded-xl lg:h-56 lg:rounded-2xl" />
              </li>
            ))}
      </ul>
    </section>
  )
}
