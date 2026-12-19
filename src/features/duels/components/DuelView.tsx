import { useState } from "react"
import type { ReactNode } from "react"

import { Link, useLocation, useNavigate } from "@tanstack/react-router"
import { ArrowLeftRight, Link2, Share2 } from "lucide-react"
import { cn } from "cn"
import { toast } from "sonner"

import type { ListPlayer } from "@/types/player.types"
import { STAT_TIER_TEXT } from "@/constants/stat-tier.constants"

import { trackEvent } from "@/lib/analytics"
import { reportAndToast } from "@/lib/report-error"
import { computeDuel } from "@/helpers/duel"
import type { Duel, DuelSide } from "@/helpers/duel"
import { errorText } from "@/helpers/error-text"
import { shareOnLinkedIn } from "@/helpers/linkedin-share-url"
import { toListPlayer } from "@/helpers/list-player"
import { getLangParam } from "@/helpers/localized-url"
import { number, statLabel } from "@/helpers/player-text"
import { statTier } from "@/helpers/scoring/stat-tier"
import { tiebreakRatings } from "@/helpers/scoring/tiebreak-ratings"
import { whatsappShareUrl, xIntentUrl } from "@/helpers/share-urls"

import { useAddPlayer } from "@/hooks/use-add-player"
import { usePlayer } from "@/hooks/use-player"

import { GithubStarLink } from "@/components/shared/GithubStarLink"
import { PageHeader } from "@/components/shared/PageHeader"
import { CardTilt } from "@/components/shared/player/CardTilt"
import { PlayerCard } from "@/components/shared/player/PlayerCard"
import { PlayerCardMedium } from "@/components/shared/player/PlayerCardMedium"
import { PlayerCombobox } from "@/components/shared/PlayerCombobox"
import { SocialLinks } from "@/components/shared/SocialLinks"
import { buttonVariants } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu"
import { Linkedin } from "@/components/ui/svgs/linkedin"
import { Whatsapp } from "@/components/ui/svgs/whatsapp"
import { X } from "@/components/ui/svgs/x"
import { XDark } from "@/components/ui/svgs/xDark"
import { DuelMore } from "@/features/duels/components/DuelMore"
import { DuelRadar } from "@/features/duels/components/DuelRadar"
import { duelShareText } from "@/features/duels/helpers/duel-share-text"
import { useCountUp } from "@/features/duels/hooks/use-count-up"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

type DuelViewProps = {
  left: string
  right: string
}

export function DuelView({ left: leftLogin, right: rightLogin }: DuelViewProps) {
  const { data: left } = usePlayer(leftLogin)
  const { data: right } = usePlayer(rightLogin)
  const duel = computeDuel(left, right)
  const winner = duel.winner === "left" ? left : duel.winner === "right" ? right : null
  const navigate = useNavigate()
  const addPlayer = useAddPlayer({ source: "duel_swap" })
  // The picker closes its popup on create, so the side being filled shows the wait under its own search box.
  const [creatingSide, setCreatingSide] = useState<DuelSide | null>(null)
  // If we arrived via a transition from the picker page, the cards are already in place; the entrance animation doesn't play twice.
  const fromPicker = useLocation({ select: (location) => location.state.duelTransition === true })

  /** Replaces one side; the other side stays in place. */
  const replace = (side: DuelSide, login: string) => {
    trackEvent({
      name: "duel_started",
      left: side === "left" ? login : left.login,
      right: side === "right" ? login : right.login,
      via: "swap"
    })
    void navigate({
      to: "/{-$lang}/vs/$left/$right",
      params: {
        lang: getLangParam(),
        left: side === "left" ? login : left.login,
        right: side === "right" ? login : right.login
      }
    })
  }

  /** If someone not in the list is typed, their card is created first, then they enter the duel. */
  const createAndReplace = (side: DuelSide, username: string) => {
    setCreatingSide(side)
    addPlayer.mutate(username, {
      onSuccess: (player) => {
        replace(side, player.login)
      },
      onError: (error) => toast.error(errorText(error)),
      onSettled: () => setCreatingSide(null)
    })
  }

  const picker = (side: DuelSide, idSuffix = "") => {
    const current = side === "left" ? left : right
    const other = side === "left" ? right : left
    const id = `duel-${side}${idSuffix}`
    return (
      <div className="w-full max-w-80">
        <label htmlFor={id} className="sr-only">
          {side === "left" ? m.duel_home() : m.duel_away()}
        </label>
        <PlayerCombobox
          id={id}
          exclude={[other.login]}
          value={toListPlayer(current)}
          onChange={(player) => {
            if (player && player.login !== current.login) replace(side, player.login)
          }}
          placeholder={m.duel_change_placeholder()}
          onCreate={(username) => createAndReplace(side, username)}
          isCreating={addPlayer.isPending}
          align={side === "right" ? "end" : "start"}
        />
        <p
          aria-live="polite"
          className="text-xs text-balance text-muted-foreground not-empty:mt-1.5"
        >
          {creatingSide === side ? m.add_preparing() : null}
        </p>
      </div>
    )
  }

  const socialLinks = (side: DuelSide) => {
    const player = side === "left" ? left : right
    return (
      <div className="flex justify-center">
        <SocialLinks login={player.login} links={player.socialLinks} />
      </div>
    )
  }

  const duelEvent = (via: "link" | "x" | "linkedin" | "whatsapp") =>
    trackEvent({ name: "duel_shared", left: left.login, right: right.login, via })

  const copyLink = () => {
    duelEvent("link")
    navigator.clipboard
      .writeText(window.location.href)
      .then(() => toast.success(m.duel_link_copied()))
      .catch((error: unknown) =>
        reportAndToast(error, m.duel_link_failed(), "Could not copy the duel link")
      )
  }

  const shareOnX = () => {
    duelEvent("x")
    // The text already tags @gitscoutio and ends with the duel link, so no via or url parameter.
    const text = duelShareText(left, right, duel, "x", getLocale())
    window.open(xIntentUrl({ text }), "_blank", "noopener,noreferrer")
  }

  // The duel link inside the text becomes LinkedIn's OG image preview.
  const shareOnLinkedin = () => {
    void shareOnLinkedIn(duelShareText(left, right, duel, "linkedin", getLocale())).then(
      (result) => {
        if (result === "opened") duelEvent("linkedin")
      }
    )
  }

  // The duel link at the end of the text becomes the chat's OG image preview.
  const shareOnWhatsapp = () => {
    duelEvent("whatsapp")
    window.open(
      whatsappShareUrl(duelShareText(left, right, duel, "whatsapp", getLocale())),
      "_blank",
      "noopener,noreferrer"
    )
  }

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 overflow-x-clip px-4 pt-6 pb-20 outline-none sm:px-6"
    >
      {/* On mobile the names show in both the search and the cards: the title is hidden so it doesn't push the score down,
              but stays on the page as the H1 (SEO and screen readers). */}
      <PageHeader
        className="max-lg:sr-only"
        title={
          <>
            {left.name} <span className="text-muted-foreground">{m.duel_vs()}</span> {right.name}
          </>
        }
        align="center"
      />

      {/* On mobile the two sides sit side by side at the top: mid-size cards with score and stats instead of large cards. */}
      <div className="grid grid-cols-2 gap-3 lg:hidden">
        <MiniCorner
          player={left}
          picker={picker("left", "-mobile")}
          socialLinks={socialLinks("left")}
        />
        <MiniCorner
          player={right}
          picker={picker("right", "-mobile")}
          socialLinks={socialLinks("right")}
        />
      </div>

      <div className="grid items-start gap-8 lg:grid-cols-[20rem_1fr_20rem]">
        <DuelCorner
          player={left}
          isWinner={duel.winner === "left"}
          side="left"
          picker={picker("left")}
          socialLinks={socialLinks("left")}
          animateIn={!fromPicker}
        />

        <section
          aria-label={m.duel_summary()}
          className="flex flex-col gap-6 lg:order-none lg:[view-transition-name:duel-middle]"
        >
          <Scoreboard
            key={`${left.login}-${right.login}`}
            duel={duel}
            winner={winner}
            leftOvr={left.ovrExact}
            rightOvr={right.ovrExact}
          />
          <DuelRadar left={left} right={right} />
          <Rounds duel={duel} />
          <Receipts left={left} right={right} />
          <div className="flex flex-wrap justify-center gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger className={buttonVariants({ variant: "default", size: "sm" })}>
                <Share2 aria-hidden />
                {m.share()}
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="center"
                className="w-auto overscroll-contain whitespace-nowrap"
              >
                <DropdownMenuItem onClick={shareOnX}>
                  <X aria-hidden className="dark:hidden" />
                  <XDark aria-hidden className="hidden dark:block" />
                  {m.share_on_x()}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={shareOnLinkedin}>
                  <Linkedin aria-hidden />
                  {m.share_on_linkedin()}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={shareOnWhatsapp}>
                  <Whatsapp aria-hidden />
                  {m.share_on_whatsapp()}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={copyLink}>
                  <Link2 aria-hidden />
                  {m.duel_copy_link()}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Link
              to="/{-$lang}/vs/$left/$right"
              params={{ lang: getLangParam(), left: right.login, right: left.login }}
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              <ArrowLeftRight aria-hidden />
              {m.duel_swap()}
            </Link>
          </div>
          <div className="-mt-3 flex justify-center">
            <GithubStarLink placement="duel" />
          </div>
        </section>

        <DuelCorner
          player={right}
          isWinner={duel.winner === "right"}
          side="right"
          picker={picker("right")}
          socialLinks={socialLinks("right")}
          animateIn={!fromPicker}
        />
      </div>

      {/* 80px under the star link on wide screens: the main gap (32px) plus this margin. */}
      <div className="lg:mt-12">
        <DuelMore total={left.ranking.total} rarity={left.rarity} />
      </div>
    </main>
  )
}

type DuelCornerProps = {
  player: ListPlayer
  isWinner: boolean
  side: DuelSide
  /** Search above the card: swaps this side for another developer. */
  picker: ReactNode
  socialLinks: ReactNode
  animateIn: boolean
}

function DuelCorner({ player, isWinner, side, picker, socialLinks, animateIn }: DuelCornerProps) {
  return (
    // On wide screens the cards stay in place and the match summary in the middle slides.
    <div
      className={cn(
        "flex-col items-center gap-3 max-lg:hidden lg:sticky lg:top-[calc(var(--site-header-h)+--spacing(6))] lg:flex",
        animateIn && (side === "left" ? "duel-enter-left" : "duel-enter-right")
      )}
    >
      {/* Transition names match the corners on the picker page: the cards slide in from there. */}
      <div
        className={cn(
          "flex w-full justify-center",
          side === "left"
            ? "[view-transition-name:duel-picker-left]"
            : "[view-transition-name:duel-picker-right]"
        )}
      >
        {picker}
      </div>
      <Link
        to="/{-$lang}/u/$username"
        params={{ lang: getLangParam(), username: player.login }}
        aria-label={m.duel_open_card({ name: player.name })}
        className={cn(
          "card-lift flex w-full max-w-80 justify-center rounded-[28px] outline-none focus-visible:ring-[3px] focus-visible:ring-ring",
          side === "left"
            ? "[view-transition-name:duel-card-left]"
            : "[view-transition-name:duel-card-right]",
          !isWinner && "opacity-90"
        )}
      >
        <CardTilt>
          <PlayerCard player={player} />
        </CardTilt>
      </Link>
      <div className="flex flex-col items-center gap-1">
        <p className="text-sm text-muted-foreground">@{player.login}</p>
        {socialLinks}
      </div>
    </div>
  )
}

/** Small card for mobile: the card type's color, photo and name. */
function MiniCorner({
  player,
  picker,
  socialLinks
}: Pick<DuelCornerProps, "player" | "picker" | "socialLinks">) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      {picker}
      <Link
        to="/{-$lang}/u/$username"
        params={{ lang: getLangParam(), username: player.login }}
        aria-label={m.duel_open_card({ name: player.name })}
        className="rounded-2xl outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
      >
        <PlayerCardMedium player={player} />
      </Link>
      {socialLinks}
    </div>
  )
}

type ScoreboardProps = {
  duel: Duel
  winner: ListPlayer | null
  leftOvr: number
  rightOvr: number
}

function Scoreboard({ duel, winner, leftOvr, rightOvr }: ScoreboardProps) {
  const left = useCountUp(duel.score.left)
  const right = useCountUp(duel.score.right)
  const done = left === duel.score.left && right === duel.score.right

  return (
    <div className="surface flex flex-col items-center gap-3 px-4 py-5 text-center">
      {/* Screen readers hear the final score; the count-up is visual only. */}
      <p className="sr-only">{m.duel_score({ left: duel.score.left, right: duel.score.right })}</p>
      <p
        aria-hidden
        className="flex font-mono text-6xl leading-none font-semibold tracking-tight tabular-nums"
      >
        <span key={`left-${left}`} className="score-tick">
          {left}
        </span>
        <span className="px-3 text-muted-foreground">–</span>
        <span key={`right-${right}`} className="score-tick">
          {right}
        </span>
      </p>
      {/* In overtime the tied score is read first; then the winner, then what won the overtime. */}
      <p
        className={cn(
          "score-result max-w-full text-lg font-semibold text-balance break-words",
          done && "is-done",
          duel.decidedBy === "ovr" && "delay-700"
        )}
      >
        {winner ? m.duel_winner({ name: winner.name }) : m.duel_draw()}
      </p>
      {/* The overall ratings that decide a level score; decimals only when the cards' whole numbers are equal. */}
      {duel.decidedBy === "ovr" ? (
        <p
          className={cn(
            "score-result -mt-2 font-mono text-sm text-balance text-muted-foreground tabular-nums delay-1300",
            done && "is-done"
          )}
        >
          {m.duel_overtime_note(tiebreakRatings(leftOvr, rightOvr, getLocale()))}
        </p>
      ) : null}
    </div>
  )
}

function Rounds({ duel }: { duel: Duel }) {
  return (
    <ul className="surface flex flex-col gap-3 px-4 py-4" aria-label={m.duel_rounds()}>
      {duel.rounds.map((round) => (
        <li
          key={round.key}
          className="grid grid-cols-[2.5rem_1fr_6.5rem_1fr_2.5rem] items-center gap-2 text-sm"
        >
          <RoundValue value={round.left} wins={round.winner === "left"} align="left" />
          <RoundBar value={round.left} wins={round.winner === "left"} side="left" />
          <span className="text-center text-xs font-medium text-muted-foreground">
            {statLabel(round.key)}
            <span className="sr-only">
              {" "}
              (
              {round.winner === "left"
                ? m.duel_left_won()
                : round.winner === "right"
                  ? m.duel_right_won()
                  : m.duel_tied()}
              )
            </span>
          </span>
          <RoundBar value={round.right} wins={round.winner === "right"} side="right" />
          <RoundValue value={round.right} wins={round.winner === "right"} align="right" />
        </li>
      ))}
    </ul>
  )
}

function RoundValue({ value, wins, align }: { value: number; wins: boolean; align: DuelSide }) {
  return (
    <span
      className={cn(
        "font-mono text-base",
        align === "left" ? "text-left" : "text-right",
        wins ? "font-semibold" : "opacity-60",
        STAT_TIER_TEXT[statTier(value)]
      )}
    >
      {value}
    </span>
  )
}

function RoundBar({ value, wins, side }: { value: number; wins: boolean; side: DuelSide }) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex h-1.5 overflow-hidden rounded-full bg-muted",
        side === "left" && "justify-end"
      )}
    >
      <span
        // Each side uses its own player color; the loser's tone stays faded.
        className={cn(
          "h-full rounded-full",
          side === "left" ? "bg-chart-home" : "bg-chart-away",
          !wins && "opacity-35"
        )}
        style={{ width: `${value}%` }}
      />
    </span>
  )
}

function Receipts({ left, right }: { left: ListPlayer; right: ListPlayer }) {
  const rows = [
    { label: m.duel_row_commits(), left: left.year.commits, right: right.year.commits },
    { label: m.duel_row_prs(), left: left.year.prs, right: right.year.prs },
    { label: m.duel_row_reviews(), left: left.year.reviews, right: right.year.reviews },
    {
      label: m.duel_row_active_days(),
      left: left.year.activeDays,
      right: right.year.activeDays
    },
    { label: m.duel_row_stars(), left: left.career.stars, right: right.career.stars },
    { label: m.duel_row_followers(), left: left.career.followers, right: right.career.followers },
    {
      label: m.duel_row_contributions(),
      left: left.career.contributions,
      right: right.career.contributions
    }
  ]

  return (
    <div className="surface overflow-hidden">
      <h2 className="px-4 pt-4 pb-2 text-center text-sm font-medium">{m.duel_numbers()}</h2>
      <table className="w-full text-sm">
        <caption className="sr-only">
          {m.duel_numbers_caption({ left: left.name, right: right.name })}
        </caption>
        <thead className="sr-only">
          <tr>
            <th scope="col">{left.name}</th>
            <th scope="col">{m.duel_metric()}</th>
            <th scope="col">{right.name}</th>
          </tr>
        </thead>
        <tbody className="divide-y border-t">
          {rows.map((row) => (
            <tr key={row.label}>
              <td
                className={cn(
                  "w-1/4 px-4 py-2 font-mono",
                  row.left > row.right ? "font-semibold" : "text-muted-foreground"
                )}
              >
                {number(row.left)}
              </td>
              <th
                scope="row"
                className="px-2 py-2 text-center text-xs font-normal text-muted-foreground"
              >
                {row.label}
              </th>
              <td
                className={cn(
                  "w-1/4 px-4 py-2 text-right font-mono",
                  row.right > row.left ? "font-semibold" : "text-muted-foreground"
                )}
              >
                {number(row.right)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
