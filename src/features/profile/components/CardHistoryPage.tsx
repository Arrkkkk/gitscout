import { useQuery } from "@tanstack/react-query"
import { History } from "lucide-react"
import { cn } from "cn"

import type { PlayerDetail } from "@/types/player.types"
import type { YearCard } from "@/types/year-card.types"

import { historyYears, yearCardPending } from "@/helpers/year-end"

import { useViewer } from "@/hooks/use-viewer"

import { SignInPanel } from "@/components/shared/account/SignInPanel"
import { PageHeader } from "@/components/shared/PageHeader"
import { PlayerCard } from "@/components/shared/player/PlayerCard"
import { Skeleton } from "@/components/ui/skeleton"
import { useMyYearCards } from "@/features/profile/hooks/use-year-cards"
import { playerQueryOptions } from "@/api/players.queries"
import * as m from "@/paraglide/messages.js"

/**
 * The signed-in person's card, one per year, as it stood when each year ended. The live card leads, so the
 * page is never empty; until the first year is kept, an empty slot of the card's size stands next to it.
 */
export function CardHistoryPage() {
  const { data: viewer, isPending } = useViewer()

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-4 pt-6 pb-20 outline-none sm:px-6"
    >
      {isPending ? (
        <>
          <PageHeader title={m.history_title()} />
          <Skeleton className="h-120 w-80 rounded-[28px]" />
        </>
      ) : viewer ? (
        <>
          <PageHeader title={m.history_title()}>
            <p className="max-w-md text-balance text-muted-foreground">{m.history_lead()}</p>
          </PageHeader>
          <Shelf login={viewer.login} />
        </>
      ) : (
        // The sign-in page's panel, coming back here after GitHub rather than to the profile.
        <SignInPanel
          placement="history"
          returnTo="history"
          headingLevel="h1"
          title={m.history_signed_out_title()}
          lead={m.history_signed_out_lead()}
        />
      )}
    </main>
  )
}

function Shelf({ login }: { login: string }) {
  const { data: cards, isPending } = useMyYearCards()
  const live = useQuery(playerQueryOptions(login))

  if (isPending || live.isPending) return <Skeleton className="h-120 w-80 rounded-[28px]" />

  const byYear = new Map((cards ?? []).map((card) => [card.year, card]))
  const now = new Date()
  return (
    <ol className="flex flex-wrap justify-center gap-x-8 gap-y-10 sm:justify-start">
      {live.data ? (
        <li className="flex flex-col items-center gap-3">
          <LiveCard player={live.data} />
        </li>
      ) : null}
      {historyYears(now).map((year) => {
        const kept = byYear.get(year)
        // A year that ended without a card (the account joined later) is left out rather than shown empty.
        if (!kept && !yearCardPending(year, now)) return null
        return (
          <li key={year} className="flex flex-col items-center gap-3">
            {kept ? <KeptCard card={kept} /> : <EmptySlot year={year} />}
          </li>
        )
      })}
    </ol>
  )
}

/** Today's card, drawn as it will be kept: without the special-day looks or a chosen team face. */
function LiveCard({ player }: { player: PlayerDetail }) {
  const {
    birthdayToday: _birthday,
    womensDayToday: _womensDay,
    cardFace: _cardFace,
    ...card
  } = player
  return (
    <>
      <PlayerCard player={card} />
      <p className="flex items-center gap-2 font-mono text-sm">
        <span aria-hidden className="size-2 rounded-full bg-emerald-500" />
        <span className="font-semibold">{m.history_live()}</span>
        <span className="text-muted-foreground">
          {m.history_rank({ rank: player.ranking.overall })}
        </span>
      </p>
    </>
  )
}

function KeptCard({ card }: { card: YearCard }) {
  return (
    <>
      <PlayerCard player={card.card} />
      <p className="flex items-baseline gap-2 font-mono text-sm">
        <span className="font-semibold">{card.year}</span>
        <span className="text-muted-foreground">{m.history_rank({ rank: card.rank })}</span>
      </p>
    </>
  )
}

function EmptySlot({ year }: { year: number }) {
  return (
    <>
      <div
        className={cn(
          "flex h-120 w-80 flex-col items-center justify-center gap-4 rounded-[28px] border-2 border-dashed border-border p-8 text-center",
          "max-[351px]:[zoom:0.9]"
        )}
      >
        <History aria-hidden className="size-8 text-muted-foreground" />
        <p className="font-mono text-5xl font-semibold tracking-tight text-muted-foreground/70">
          {year}
        </p>
        <p className="text-sm text-balance text-muted-foreground">
          {m.history_slot_pending({ year: String(year) })}
        </p>
      </div>
    </>
  )
}
