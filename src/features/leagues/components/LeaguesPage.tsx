import { useState } from "react"

import { useSuspenseQuery } from "@tanstack/react-query"
import { Link, useHydrated } from "@tanstack/react-router"
import { ChevronRight, Plus, Trophy } from "lucide-react"
import { toast } from "sonner"

import type { MyLeague } from "@/types/league.types"
import { FRIEND_LEAGUE_PUBLIC_MIN, LEAGUE_LIMITS } from "@/constants/league.constants"

import { avatarSrc } from "@/helpers/avatar-src"
import { errorText } from "@/helpers/error-text"
import { getLangParam } from "@/helpers/localized-url"
import { number } from "@/helpers/player-text"
import { prefersReducedMotion } from "@/helpers/prefers-reduced-motion"

import { useMyLeagues } from "@/hooks/use-league"
import { useStartGithubLogin, useViewer } from "@/hooks/use-viewer"

import { GithubMark } from "@/components/shared/GithubMark"
import { PageBackdrop } from "@/components/shared/PageBackdrop"
import { PageHeader } from "@/components/shared/PageHeader"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { LeagueBoardTable } from "@/features/leagues/components/LeagueBoardTable"
import { LeagueDraftRow } from "@/features/leagues/components/LeagueDraftRow"
import { leagueBoardQueryOptions } from "@/api/league.queries"
import * as m from "@/paraglide/messages.js"

/**
 * Every league ranked against the others, with the person's own leagues above. The ranking is the same for
 * everyone and comes with the page; the person's own leagues are asked for in the browser.
 */
export function LeaguesPage() {
  const { data: board } = useSuspenseQuery(leagueBoardQueryOptions())
  const { data: leagues } = useMyLeagues()
  // The person's leagues can be in the cache before this page's code hydrates (the loader starts them on link
  // intent); the rows match the server's until then.
  const hydrated = useHydrated()
  const mine = hydrated ? (leagues ?? []) : []
  const codes = new Map(mine.map((league) => [league.boardKey, league.code]))
  // The person's own leagues still too small for the public ranking: drawn under it for them alone, so a new
  // league doesn't seem to vanish.
  const forming = mine.filter((league) => league.members < FRIEND_LEAGUE_PUBLIC_MIN)
  // The new league row lives in "Your leagues"; the ranking's open place opens that same row, or the sign-in first.
  const [isDrafting, setIsDrafting] = useState(false)
  const viewerQuery = useViewer()
  const viewer = hydrated ? viewerQuery.data : undefined
  const signIn = useStartGithubLogin("league", "league")
  const canCreate = !viewer || mine.length < LEAGUE_LIMITS.perAccount
  const startLeague = () => {
    if (!hydrated || viewerQuery.isPending) return
    if (!viewer) {
      signIn.mutate(undefined, {
        onError: (error) => toast.error(errorText(error, m.login_failed))
      })
      return
    }
    setIsDrafting(true)
    document
      .getElementById("own-leagues-heading")
      ?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" })
  }

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-4 pt-6 pb-20 outline-none sm:px-6"
    >
      <PageBackdrop />
      <PageHeader title={m.league_board_title()}>
        <p className="max-w-prose font-mono text-balance text-muted-foreground">
          {m.league_board_lead()}
        </p>
      </PageHeader>
      <OwnLeagues isDrafting={isDrafting} onDraftingChange={setIsDrafting} />
      <LeagueBoardTable
        board={board}
        codes={codes}
        forming={forming}
        onStartLeague={canCreate ? startLeague : undefined}
      />
    </main>
  )
}

type DraftProps = { isDrafting: boolean; onDraftingChange: (drafting: boolean) => void }

/** The person's leagues and the row for a new one; a visitor gets the way in instead. */
function OwnLeagues({ isDrafting, onDraftingChange }: DraftProps) {
  const viewerQuery = useViewer()
  // This page's code loads on its own, so it can hydrate after the header's session request has answered. Until
  // it has hydrated it renders as the server did, with the viewer unknown, so the markup matches.
  const hydrated = useHydrated()
  const viewer = hydrated ? viewerQuery.data : undefined
  const isPending = !hydrated || viewerQuery.isPending
  return (
    <section aria-labelledby="own-leagues-heading" className="flex flex-col gap-3">
      <h2
        id="own-leagues-heading"
        className="scroll-mt-[calc(var(--site-header-h)+--spacing(4))] text-lg font-semibold"
      >
        {m.league_board_yours()}
      </h2>
      {isPending ? (
        <Skeleton className="h-14 w-full rounded-xl" />
      ) : viewer ? (
        <MyLeagues isDrafting={isDrafting} onDraftingChange={onDraftingChange} />
      ) : (
        <SignIn />
      )}
    </section>
  )
}

function SignIn() {
  const signIn = useStartGithubLogin("league", "league")
  return (
    <div className="surface flex flex-wrap items-center justify-between gap-3 px-4 py-3">
      <p className="text-sm text-balance text-muted-foreground">{m.league_sign_in()}</p>
      <Button
        size="sm"
        disabled={signIn.isPending || signIn.isSuccess}
        onClick={() =>
          signIn.mutate(undefined, {
            onError: (error) => toast.error(errorText(error, m.login_failed))
          })
        }
      >
        <GithubMark />
        {m.login_continue_github()}
      </Button>
    </div>
  )
}

function MyLeagues({ isDrafting, onDraftingChange }: DraftProps) {
  const { data: leagues, isPending, isError } = useMyLeagues()
  const lang = getLangParam()
  if (isPending) return <Skeleton className="h-14 w-full rounded-xl" />
  if (isError) {
    return (
      <p role="alert" className="text-sm text-destructive">
        {m.error_generic()}
      </p>
    )
  }

  const canCreate = leagues.length < LEAGUE_LIMITS.perAccount
  return (
    <div className="flex flex-col gap-3">
      {leagues.length > 0 || isDrafting ? (
        <ul className="surface flex flex-col divide-y overflow-hidden">
          {leagues.map((league) => (
            <li key={league.code}>
              <Link
                to="/{-$lang}/league/$code"
                params={{ lang, code: league.code }}
                className="flex items-center gap-3 px-4 py-3 transition-colors outline-none hover:bg-muted/50 focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-inset"
              >
                <Trophy aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate font-medium">{league.name}</span>
                  <span className="truncate text-xs text-muted-foreground">
                    {league.members < FRIEND_LEAGUE_PUBLIC_MIN
                      ? m.my_league_forming({
                          count: league.members,
                          min: FRIEND_LEAGUE_PUBLIC_MIN,
                          left: FRIEND_LEAGUE_PUBLIC_MIN - league.members
                        })
                      : league.standing
                        ? m.my_league_standing({
                            place: league.standing.place,
                            count: league.members,
                            points: number(league.standing.points)
                          })
                        : m.my_league_waiting({ count: league.members })}
                    {/* Wider screens show the days at the end of the row. */}
                    <span aria-hidden className="sm:hidden">
                      {" · "}
                      {m.my_league_days({ days: league.daysLeft })}
                    </span>
                  </span>
                </span>
                <LeagueFaces league={league} />
                <span className="shrink-0 text-sm text-muted-foreground max-sm:sr-only">
                  {m.my_league_days({ days: league.daysLeft })}
                </span>
                <ChevronRight aria-hidden className="size-4 shrink-0 text-muted-foreground" />
              </Link>
            </li>
          ))}
          {isDrafting ? <LeagueDraftRow onClose={() => onDraftingChange(false)} /> : null}
        </ul>
      ) : (
        <p className="text-sm text-balance text-muted-foreground">{m.league_create_hint()}</p>
      )}
      {!canCreate ? (
        <p className="text-sm text-muted-foreground">{m.error_league_too_many()}</p>
      ) : isDrafting ? (
        <p className="text-xs text-balance text-muted-foreground">
          {m.league_limits({
            members: LEAGUE_LIMITS.members,
            leagues: LEAGUE_LIMITS.perAccount,
            min: FRIEND_LEAGUE_PUBLIC_MIN
          })}
        </p>
      ) : (
        <Button
          variant="outline"
          size="sm"
          className="self-start"
          onClick={() => onDraftingChange(true)}
        >
          <Plus aria-hidden />
          {m.league_create_title()}
        </Button>
      )}
    </div>
  )
}

/** The first members' avatars, overlapping, with a count of the rest. */
function LeagueFaces({ league }: { league: MyLeague }) {
  const rest = league.members - league.faces.length
  return (
    <span aria-hidden className="flex shrink-0 items-center -space-x-2">
      {league.faces.map((face) => (
        <img
          key={face.login}
          src={avatarSrc(face.avatarUrl, 24)}
          alt=""
          width={24}
          height={24}
          loading="lazy"
          className="size-6 rounded-full bg-muted ring-2 ring-card"
        />
      ))}
      {rest > 0 ? (
        <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-muted px-1 text-[0.6875rem] font-medium text-muted-foreground tabular-nums ring-2 ring-card">
          +{rest}
        </span>
      ) : null}
    </span>
  )
}
