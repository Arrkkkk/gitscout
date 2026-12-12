import { useEffect, useState } from "react"

import { Link } from "@tanstack/react-router"
import { ArrowRight, BadgeCheck, Lock, ShieldHalf } from "lucide-react"
import { cn } from "cn"

import type { CardOccasion } from "@/types/card-preview.types"
import type { ListPlayer } from "@/types/player.types"
import type { LoginReturn } from "@/constants/account.constants"
import { CARD_OCCASIONS } from "@/constants/card-occasion.constants"
import { TEAMS } from "@/constants/team.constants"
import type { SignInPlacement } from "@/schemas/analytics.schema"

import { avatarSrc } from "@/helpers/avatar-src"
import { errorText } from "@/helpers/error-text"
import { getLangParam } from "@/helpers/localized-url"
import { number } from "@/helpers/player-text"
import { prefersReducedMotion } from "@/helpers/prefers-reduced-motion"

import { useSpecialCardsSample } from "@/hooks/use-special-cards-sample"
import { useVerifiedProof } from "@/hooks/use-verified-proof"
import { useStartGithubLogin, useViewer } from "@/hooks/use-viewer"

import { GithubMark } from "@/components/shared/GithubMark"
import { PlayerCard } from "@/components/shared/player/PlayerCard"
import { Button, buttonVariants } from "@/components/ui/button"
import { VerifiedBenefitList } from "@/features/accounts/components/VerifiedBenefitList"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"
import type { Locale } from "@/paraglide/runtime.js"

/**
 * The signed-in card first plain, then dressed as each special card in turn. One club only, one that doesn't
 * read as the site taking sides. The last holiday follows the page language: Republic Day means little to an
 * English reader, Halloween is the closer one there.
 */
function cardCycle(locale: Locale): (CardOccasion | undefined)[] {
  return [
    undefined,
    "birthday",
    "barcelona",
    "new-year",
    "programmers-day",
    locale === "tr" ? "republic-day" : "halloween"
  ]
}
const CYCLE_MS = 2600

function useCardCycle() {
  const cycle = cardCycle(getLocale())
  const [index, setIndex] = useState(0)
  useEffect(() => {
    // People who asked for less motion get the verified card standing still.
    if (prefersReducedMotion()) return
    const timer = window.setInterval(
      () => setIndex((current) => (current + 1) % cycle.length),
      CYCLE_MS
    )
    return () => window.clearInterval(timer)
  }, [cycle.length])
  return cycle[index]
}

function CardLabel({ children, on = false }: { children: React.ReactNode; on?: boolean }) {
  return (
    <span
      className={cn(
        "flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-xs font-medium",
        on ? "bg-success/15 text-success" : "bg-muted text-muted-foreground"
      )}
    >
      {children}
    </span>
  )
}

/**
 * The same card before and after signing in: no check or flag on the left; on the right both, then the
 * special cards it unlocks one after another. Uses the sample card, so nothing personal is cached.
 */
function BeforeAfterCards({ player }: { player: ListPlayer }) {
  const occasion = useCardCycle()
  const before: ListPlayer = {
    ...player,
    verified: false,
    country: undefined,
    claimedCountry: undefined
  }
  const after: ListPlayer = {
    ...player,
    verified: true,
    claimedCountry: player.claimedCountry ?? player.country ?? "TR"
  }
  // A club's name would point at one team; the label speaks for every team card.
  const isTeam = TEAMS.some((team) => team === occasion)
  const special = occasion ? CARD_OCCASIONS[occasion] : undefined
  const LabelIcon = isTeam ? ShieldHalf : (special?.icon ?? BadgeCheck)
  const label = isTeam ? m.login_card_team() : special ? special.card() : m.login_card_after()

  // `overflow-x-clip`: the verified card's glow reaches past a phone's edge and would widen the page.
  return (
    <div aria-hidden className="flex items-center justify-center gap-3 overflow-x-clip sm:gap-6">
      <div className="flex flex-col items-center gap-4">
        <div className="[zoom:0.42] opacity-80 sm:[zoom:0.58]">
          <PlayerCard player={before} />
        </div>
        <CardLabel>{m.login_card_before()}</CardLabel>
      </div>

      <ArrowRight className="size-5 shrink-0 text-muted-foreground sm:size-6" />

      <div className="flex flex-col items-center gap-4">
        <div data-rarity={after.rarity} className="relative [zoom:0.52] sm:[zoom:0.72]">
          <div className="scout-card-glow pointer-events-none absolute -inset-10" />
          <div key={occasion ?? "plain"} className="card-swap relative">
            <PlayerCard player={after} occasion={occasion} />
          </div>
        </div>
        <CardLabel on>
          <LabelIcon className="size-3.5" />
          {label}
        </CardLabel>
      </div>
    </div>
  )
}

/** Right under the button: others already did it, and the list of them is one click away. */
function VerifiedProof() {
  const { data } = useVerifiedProof()
  const lang = getLangParam()
  if (data.count === 0) return null

  return (
    <Link
      to="/{-$lang}/leaderboard"
      params={{ lang }}
      search={{ verified: 1 }}
      className="group flex w-fit items-center gap-3 text-sm text-muted-foreground transition-colors hover:text-foreground"
    >
      <span className="flex -space-x-2">
        {data.avatars.map(({ login, avatarUrl }) => (
          <img
            key={login}
            src={avatarSrc(avatarUrl, 24)}
            alt=""
            width={24}
            height={24}
            className="size-6 rounded-full bg-muted ring-2 ring-background"
          />
        ))}
      </span>
      <span>
        {m.login_proof({ count: number(data.count) })}{" "}
        <span className="underline-offset-4 group-hover:underline">· {m.login_proof_link()}</span>
      </span>
    </Link>
  )
}

type SignInPanelProps = {
  placement: Extract<SignInPlacement, "login" | "settings" | "history">
  title: string
  /** `h1` if it is the page's main heading; `h2` if the page has its own heading. */
  headingLevel?: "h1" | "h2"
  lead: string
  /** How the way back from GitHub ended: a failure, or the person's own Cancel on GitHub's screen. */
  returnError?: "failed" | "cancelled"
  /** The page to come back to after sign-in; the person's profile without one. */
  returnTo?: LoginReturn
}

/**
 * Area showing a signed-out person what signing in gives them: used by the sign-in page and the signed-out settings and card history pages.
 * The route must prefetch the sample card and the verified count.
 */
export function SignInPanel({
  placement,
  title,
  headingLevel = "h2",
  lead,
  returnError,
  returnTo
}: SignInPanelProps) {
  const Heading = headingLevel
  const lang = getLangParam()
  const { data: viewer } = useViewer()
  const { data: sample } = useSpecialCardsSample()
  const start = useStartGithubLogin(placement, returnTo)
  const showError = returnError === "failed" || start.isError
  // A Cancel is the person's own choice, so it reads as a note rather than an error.
  const showCancelled = returnError === "cancelled" && !start.isError

  return (
    <div className="grid items-center gap-x-12 gap-y-3 lg:grid-cols-[minmax(0,24rem)_1fr]">
      {/* The heading spans both columns so it stays on one line above the text and the cards. */}
      <Heading className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl lg:col-span-2">
        {title}
      </Heading>

      <div className="flex flex-col gap-8 self-start">
        <div className="flex flex-col gap-4">
          <p className="font-mono text-balance text-muted-foreground">{lead}</p>

          {showError ? (
            <p role="alert" className="text-sm text-destructive">
              {errorText(start.error, m.login_failed)}
            </p>
          ) : null}

          {showCancelled ? (
            <p role="status" className="text-sm text-muted-foreground">
              {m.login_cancelled()}
            </p>
          ) : null}

          {viewer ? (
            <Link
              to="/{-$lang}/u/$username"
              params={{ lang, username: viewer.login }}
              className={buttonVariants({ size: "lg", className: "w-full sm:w-fit" })}
            >
              {m.login_go_to_profile()}
            </Link>
          ) : (
            <Button
              size="lg"
              className="w-full sm:w-fit"
              disabled={start.isPending || start.isSuccess}
              onClick={() => start.mutate()}
            >
              <GithubMark />
              {m.login_continue_github()}
            </Button>
          )}

          <VerifiedProof />
        </div>

        <VerifiedBenefitList />

        {/* Balanced so no line ends with a lone word. */}
        <p className="flex items-start gap-2.5 border-t pt-5 text-xs text-muted-foreground">
          <Lock aria-hidden className="mt-px size-3.5 shrink-0" />
          <span className="text-balance">{m.login_privacy()}</span>
        </p>
      </div>

      {sample ? <BeforeAfterCards player={sample} /> : null}
    </div>
  )
}
