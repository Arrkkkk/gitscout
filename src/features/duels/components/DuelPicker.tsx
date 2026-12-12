import { useEffect, useRef, useState } from "react"

import { getRouteApi, useNavigate, useRouter } from "@tanstack/react-router"
import { Dices, Swords } from "lucide-react"
import { cn } from "cn"
import { toast } from "sonner"

import type { ListPlayer } from "@/types/player.types"
import type { DuelStartVia } from "@/schemas/analytics.schema"

import { trackEvent } from "@/lib/analytics"
import { reportAndToast } from "@/lib/report-error"
import type { DuelSide } from "@/helpers/duel"
import { errorText } from "@/helpers/error-text"
import { toListPlayer } from "@/helpers/list-player"
import { getLangParam } from "@/helpers/localized-url"
import { prefersReducedMotion } from "@/helpers/prefers-reduced-motion"
import { sameLogin } from "@/helpers/same-login"

import { useAddPlayer } from "@/hooks/use-add-player"
import { usePlayersByLogin } from "@/hooks/use-players-by-login"
import { useViewer } from "@/hooks/use-viewer"

import { PageBackdrop } from "@/components/shared/PageBackdrop"
import { PageHeader } from "@/components/shared/PageHeader"
import { Button } from "@/components/ui/button"
import { DuelPresets } from "@/features/duels/components/DuelPresets"
import { DuelSideSearch } from "@/features/duels/components/DuelSideSearch"
import { DuelStage } from "@/features/duels/components/DuelStage"
import { DUEL_FLIP_MS, DUEL_REVEAL_HOLD_MS } from "@/features/duels/constants/duel-picker.constants"
import { usePrefetchPlayer } from "@/features/duels/hooks/use-prefetch-player"
import { useRandomPlayer } from "@/features/duels/hooks/use-random-player"
import * as m from "@/paraglide/messages.js"

const routeApi = getRouteApi("/{-$lang}/vs/")

const INPUT_IDS = { left: "duel-left", right: "duel-right" } as const satisfies Record<
  DuelSide,
  string
>

/**
 * The duel page before both sides are picked. It opens with two searches and popular duels, no card
 * slots; the first pick opens the stage with that card facing close rivals, the second opens the duel.
 */
export function DuelPicker() {
  const search = routeApi.useSearch()
  // `?left=` comes from a profile's "Duel" button; the route loader prefetches that player.
  const { data: preselected } = usePlayersByLogin(search.left ? [search.left] : [])
  const { data: viewer } = useViewer()
  const { data: viewerPlayers } = usePlayersByLogin(viewer ? [viewer.login] : [])
  const randomPlayer = useRandomPlayer()
  const addPlayer = useAddPlayer({ source: "duel_picker" })
  const challenger = search.challenge === 1 ? (preselected?.[0] ?? null) : null
  const navigate = useNavigate()
  const router = useRouter()
  const prefetchPlayer = usePrefetchPlayer()
  const [isOpening, setIsOpening] = useState(false)
  const [preselectedLogin] = useState(() => preselected?.[0]?.login)
  const [left, setLeft] = useState<ListPlayer | null>(() => preselected?.[0] ?? null)
  const [right, setRight] = useState<ListPlayer | null>(null)
  const openTimer = useRef<number | undefined>(undefined)
  const isStarted = left !== null || right !== null
  const own = viewerPlayers?.[0]
  // Until the challenger is swapped out, the page only waits for the visitor's own card.
  const isChallenge = challenger !== null && left?.login === challenger.login
  const ownLogin = own?.login.toLowerCase()
  const canPickOwn =
    own !== undefined &&
    left?.login.toLowerCase() !== ownLogin &&
    right?.login.toLowerCase() !== ownLogin &&
    !isOpening

  // Counts who opens a challenge link, which the page view can't: its query string is never recorded.
  const challengerLogin = challenger?.login
  useEffect(() => {
    if (challengerLogin) trackEvent({ name: "challenge_opened", login: challengerLogin })
  }, [challengerLogin])

  // Going anywhere else while the cards are being revealed cancels the jump to the duel.
  useEffect(() => {
    const unsubscribe = router.subscribe("onBeforeNavigate", ({ fromLocation, toLocation }) => {
      if (openTimer.current === undefined) return
      window.clearTimeout(openTimer.current)
      openTimer.current = undefined
      // The menu's own link keeps this page mounted, so it starts over instead of staying locked.
      if (fromLocation?.pathname === toLocation.pathname) {
        setLeft(null)
        setRight(null)
        setIsOpening(false)
      }
    })
    return () => {
      unsubscribe()
      window.clearTimeout(openTimer.current)
      openTimer.current = undefined
    }
  }, [router])

  // Arriving with one side picked, the search moves to the other one.
  useEffect(() => {
    if (preselectedLogin !== undefined) focusSearch("right")
  }, [preselectedLogin])

  /** `via` is how the pick that completes the pair was made. */
  const open = (nextLeft: ListPlayer | null, nextRight: ListPlayer | null, via: DuelStartVia) => {
    setLeft(nextLeft)
    setRight(nextRight)
    if (!nextLeft || !nextRight || sameLogin(nextLeft.login, nextRight.login)) {
      return false
    }
    const target = {
      to: "/{-$lang}/vs/$left/$right",
      params: { lang: getLangParam(), left: nextLeft.login, right: nextRight.login }
    } as const
    // Loading starts right away but the jump does not wait for it: the card turns, its stats stay
    // readable for a moment, then the page opens. A failed load opens too; that page shows the error.
    setIsOpening(true)
    trackEvent({ name: "duel_started", left: nextLeft.login, right: nextRight.login, via })
    void router
      .preloadRoute(target)
      .catch((error: unknown) => console.error("Could not preload the duel", error))
    openTimer.current = window.setTimeout(() => {
      openTimer.current = undefined
      void navigate({
        ...target,
        viewTransition: true,
        state: (previous) => ({ ...previous, duelTransition: true })
      })
    }, flipDuration() + DUEL_REVEAL_HOLD_MS)
    return true
  }

  const choose = (side: DuelSide, player: ListPlayer | null, via: DuelStartVia) => {
    // A card being prepared or drawn lands on the sides as they were; a pick meanwhile would be lost.
    if (isOpening || addPlayer.isPending || randomPlayer.isPending) return
    if (player && sameLogin(player.login, (side === "left" ? right : left)?.login)) {
      toast.error(m.duel_already_picked())
      return
    }
    const nextLeft = side === "left" ? player : left
    const nextRight = side === "right" ? player : right
    if (player) prefetchPlayer(player.login)
    if (open(nextLeft, nextRight, via)) return
    const missing = nextLeft ? (nextRight ? null : "right") : "left"
    if (player && missing) focusSearch(missing)
  }

  /** Someone not on the list yet gets their card first, then joins the duel. */
  const createAndChoose = (side: DuelSide, username: string) => {
    addPlayer.mutate(username, {
      onSuccess: (player) => {
        choose(side, toListPlayer(player), "new_card")
      },
      onError: (error) => toast.error(errorText(error))
    })
  }

  /** Fills the empty sides with random players from the server; a picked side stays. */
  const pickRandom = async () => {
    const draw = (other: ListPlayer | null) =>
      randomPlayer.mutateAsync(
        other ? { exclude: [other.login], ovr: other.ovrExact } : { exclude: [] }
      )
    try {
      const nextLeft = left ?? (await draw(right))
      const nextRight = right ?? (await draw(nextLeft))
      open(nextLeft, nextRight, "random")
    } catch (error) {
      reportAndToast(error, m.error_generic(), "Could not draw a random rival")
    }
  }

  const renderSearch = (side: DuelSide) => {
    const other = side === "left" ? right : left
    return (
      <DuelSideSearch
        id={INPUT_IDS[side]}
        side={side}
        label={side === "left" ? m.duel_home() : m.duel_away()}
        player={side === "left" ? left : right}
        exclude={other ? [other.login] : []}
        onChange={(player) => choose(side, player, "search")}
        onCreate={(username) => createAndChoose(side, username)}
        isCreating={addPlayer.isPending}
      />
    )
  }

  const actions = (className?: string) => (
    <div className={cn("flex flex-wrap justify-center gap-2", className)}>
      {canPickOwn ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => choose(left ? "right" : "left", own, "own")}
        >
          {m.duel_own_card()}
        </Button>
      ) : null}
      {isChallenge ? null : (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void pickRandom()}
          disabled={isOpening || randomPlayer.isPending || addPlayer.isPending}
        >
          <Dices aria-hidden />
          {isStarted ? m.duel_random_rival() : m.duel_random()}
        </Button>
      )}
    </div>
  )

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 overflow-x-clip px-4 pt-6 pb-20 outline-none sm:px-6"
    >
      <PageBackdrop />
      {/* One line, like the duel page: searches and cards start at the same height on both. As there, phones
          keep it for screen readers only, unless a challenge link has to say who is asking. */}
      <PageHeader
        className={cn(!challenger && "max-lg:sr-only")}
        title={challenger ? m.challenge_title({ name: challenger.name }) : m.duel_lead()}
        align="center"
      />

      <div className="flex flex-col gap-2 lg:gap-3">
        <div className="grid grid-cols-2 items-end gap-3 lg:grid-cols-[20rem_8rem_20rem] lg:justify-center lg:gap-4">
          {renderSearch("left")}
          <span aria-hidden className="flex justify-center max-lg:hidden">
            <Swords
              strokeWidth={1.75}
              className={cn(
                "size-8 text-foreground",
                isOpening && "animate-pulse motion-reduce:animate-none"
              )}
            />
          </span>
          {renderSearch("right")}
        </div>

        {isStarted ? (
          <DuelStage
            left={left}
            right={right}
            preselectedLogin={preselectedLogin}
            inputIds={INPUT_IDS}
            onPick={(side, player) => choose(side, player, "rival")}
            action={actions()}
          />
        ) : null}

        <div className="mt-2 flex flex-col items-center gap-3">
          {actions(isStarted ? "lg:hidden" : undefined)}
          <p className="text-center text-sm text-balance text-muted-foreground" aria-live="polite">
            {addPlayer.isPending
              ? m.add_preparing()
              : isOpening
                ? m.duel_preparing()
                : isStarted
                  ? m.duel_rivals_hint()
                  : m.duel_missing()}
          </p>
        </div>
      </div>

      <DuelPresets />
    </main>
  )
}

/** Not on touch: the keyboard would cover the suggested rivals. */
function focusSearch(side: DuelSide) {
  if (
    typeof window.matchMedia !== "function" ||
    !window.matchMedia("(hover: hover) and (pointer: fine)").matches
  ) {
    return
  }
  requestAnimationFrame(() =>
    document.getElementById(INPUT_IDS[side])?.focus({ preventScroll: true })
  )
}

/** Reduced motion shows the card face up at once, so there is nothing to wait for. */
function flipDuration() {
  return prefersReducedMotion() ? 0 : DUEL_FLIP_MS
}
