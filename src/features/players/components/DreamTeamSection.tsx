import { useEffect, useRef, useState } from "react"

import { Link } from "@tanstack/react-router"
import { Plus } from "lucide-react"
import { cn } from "cn"
import { toast } from "sonner"

import type { ListPlayer } from "@/types/player.types"
import { CREATOR_CARD_BY_ID } from "@/constants/creator-cards.constants"
import { DREAM_TEAM_SIZE } from "@/constants/profile.constants"

import { trackEvent } from "@/lib/analytics"
import { reportError } from "@/lib/report-error"
import { toFallbackCreatorPlayer } from "@/helpers/card/creator-card"
import { getLangParam } from "@/helpers/localized-url"
import { sameLogin } from "@/helpers/same-login"

import { usePlayersByLogin } from "@/hooks/use-players-by-login"

import { PlayerCardMedium } from "@/components/shared/player/PlayerCardMedium"
import { PlayerCombobox } from "@/components/shared/PlayerCombobox"
import { useDreamTeam } from "@/features/players/hooks/use-dream-team-pick"
import * as m from "@/paraglide/messages.js"

type DreamTeamSectionProps = {
  /** Whose profile this is. */
  owner: { login: string; name: string }
  /** The owner's picks in order, as the page was rendered; empty when they haven't picked any. */
  players: ListPlayer[]
}

// Every slot shares the medium card's place in the row: one width on phones, one grid column on wide screens.
const SLOT_CLASS = "w-40 shrink-0 snap-start lg:w-auto"

/**
 * The profile owner's dream team as medium cards, each opening that player's profile; hidden from visitors with no
 * picks. A verified owner sees their squad as it is saved now and an empty card for each open slot, which adds a
 * player on the spot; reordering and removing stay in settings.
 */
export function DreamTeamSection({ owner, players }: DreamTeamSectionProps) {
  const dreamTeam = useDreamTeam()
  const editable = dreamTeam.access === "verified" && sameLogin(dreamTeam.viewerLogin, owner.login)
  // The page may be cached from before the owner's last change; their session has the squad as saved.
  const logins = editable ? dreamTeam.team : players.map((player) => player.login)
  const { data: fetched = [] } = usePlayersByLogin(editable ? dreamTeam.team : [])
  // A player just picked draws from the search result before the squad's lookup has answered.
  const [picked, setPicked] = useState<ListPlayer[]>([])

  // The slot that was picked from is gone after a pick, which would drop focus to the page: it moves on to the
  // next empty card, or to the new card once the squad is full.
  const listRef = useRef<HTMLOListElement>(null)
  const focusAfterPick = useRef(false)
  useEffect(() => {
    if (!focusAfterPick.current) return
    focusAfterPick.current = false
    const list = listRef.current
    const next =
      list?.querySelector<HTMLElement>("[data-dream-team-slot]") ??
      list?.querySelector<HTMLElement>("li:last-child a")
    next?.focus()
  })

  if (!editable && players.length === 0) return null

  const known = new Map(
    [...picked, ...players, ...fetched].map((player) => [player.login.toLowerCase(), player])
  )
  const openSlots = editable ? DREAM_TEAM_SIZE - logins.length : 0

  const add = (player: ListPlayer) => {
    focusAfterPick.current = true
    setPicked((current) => [...current, player])
    const change = dreamTeam.commit([...dreamTeam.team, player.login.toLowerCase()])
    change.saved.catch((error: unknown) => {
      reportError(error, "Could not save the dream team")
      toast.error(m.dream_team_save_failed())
    })
  }

  return (
    <section aria-labelledby="dream-team-heading" className="flex min-w-0 flex-col gap-4">
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h2 id="dream-team-heading" className="text-xl font-semibold text-balance">
            {m.dream_team_title()}
          </h2>
          <p className="text-sm text-balance text-muted-foreground">
            {logins.length === 0
              ? m.dream_team_empty_own()
              : m.dream_team_lead({ name: owner.name })}
          </p>
        </div>
      </div>

      {/* Phones: one row that scrolls sideways and snaps per card, like "Recently added"; the next card
          peeks in so the swipe is obvious. Scrolling sideways clips the row top and bottom too, so it gets
          room above for a card lifting on hover (6px), taken back from the gap. Wide screens: all five side
          by side, nothing clipped. */}
      <ol
        ref={listRef}
        className="relative -mx-4 -mt-2 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pt-2 pb-2 sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:mx-0 lg:mt-0 lg:grid lg:grid-cols-5 lg:overflow-visible lg:px-0 lg:pt-0 lg:pb-0"
      >
        {logins.map((login) => {
          const player = known.get(login.toLowerCase())
          return (
            <li key={login} className={SLOT_CLASS}>
              {player ? (
                <Link
                  to="/{-$lang}/u/$username"
                  params={{ lang: getLangParam(), username: player.login }}
                  aria-label={m.duel_open_card({ name: player.name })}
                  onClick={() =>
                    trackEvent({ name: "cta_clicked", placement: "profile_dream_team_card" })
                  }
                  className="card-lift block h-full rounded-2xl outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
                >
                  {/* Cards differ in height with their titles; each one fills the row, so the row's cards and its empty
                      slots all end on one line. */}
                  <PlayerCardMedium player={player} className="h-full" />
                </Link>
              ) : (
                <div role="img" aria-label={login} className="grid h-full">
                  <div aria-hidden className="invisible col-start-1 row-start-1">
                    <PlayerCardMedium player={GHOST_PLAYER} />
                  </div>
                  <div className="col-start-1 row-start-1 animate-pulse rounded-2xl bg-muted motion-reduce:animate-none" />
                </div>
              )}
            </li>
          )
        })}
        {Array.from({ length: openSlots }, (_, index) => (
          <li key={`open-${logins.length + index}`} className={SLOT_CLASS}>
            <OpenSlot exclude={[owner.login, ...logins]} active={index === 0} onPick={add} />
          </li>
        ))}
      </ol>
    </section>
  )
}

// Sizes the empty slots to a real card; drawn invisible, so its avatar is a blank image and fetches nothing.
const GHOST_PLAYER: ListPlayer = {
  ...toFallbackCreatorPlayer(CREATOR_CARD_BY_ID.torvalds),
  avatarUrl: "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=="
}

const EMPTY_CARD_CLASS =
  "col-start-1 row-start-1 flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-border text-sm font-medium text-muted-foreground"

type OpenSlotProps = {
  /** Who can't be picked: the owner and the squad already in place. */
  exclude: string[]
  /** Only the first open slot adds; the ones after it are plain places, not five tab stops doing one thing. */
  active: boolean
  onPick: (player: ListPlayer) => void
}

/**
 * An empty card in the squad's row, as tall as a real one whatever its fonts: an invisible card sits under it in
 * the same grid cell. The active one opens a search against the card, and the player picked takes the slot.
 */
function OpenSlot({ exclude, active, onPick }: OpenSlotProps) {
  return (
    <div className="grid h-full">
      <div aria-hidden className="invisible col-start-1 row-start-1">
        <PlayerCardMedium player={GHOST_PLAYER} />
      </div>
      {active ? (
        <PlayerCombobox
          id="dream-team-slot-search"
          exclude={exclude.map((login) => login.toLowerCase())}
          value={null}
          onChange={(player) => {
            if (player) onPick(player)
          }}
          placeholder={m.dream_team_add()}
          contentClassName="w-72 max-w-[calc(100vw-2rem)]"
          trigger={
            <button
              type="button"
              data-dream-team-slot
              // As a combobox it takes no name from its text.
              aria-label={m.dream_team_open_slot()}
              className={cn(
                EMPTY_CARD_CLASS,
                "transition-colors outline-none hover:border-heart/60 hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring data-popup-open:border-heart/60 data-popup-open:text-foreground"
              )}
            >
              <span className="flex size-10 items-center justify-center rounded-full bg-muted">
                <Plus aria-hidden className="size-5" />
              </span>
              {m.dream_team_open_slot()}
            </button>
          }
        />
      ) : (
        <div aria-hidden className={cn(EMPTY_CARD_CLASS, "opacity-50")} />
      )}
    </div>
  )
}
