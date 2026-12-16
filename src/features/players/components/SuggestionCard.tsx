import type { ReactNode } from "react"

import { Link } from "@tanstack/react-router"
import { cn } from "cn"

import type { ListPlayer } from "@/types/player.types"

import { avatarSrc } from "@/helpers/avatar-src"
import { getLangParam } from "@/helpers/localized-url"
import { titleText } from "@/helpers/player-text"

import { LanguageIcon } from "@/components/shared/icons/LanguageIcon"
import { RarityChip } from "@/components/shared/player/RarityChip"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

export const SUGGESTION_FOCUS_RING = "outline-none focus-visible:ring-[3px] focus-visible:ring-ring"

/**
 * The sideways-scrolling row on phones, four columns on wide screens. A scrolling row clips on every side, so
 * the top padding keeps the cards' outline (drawn as a shadow) from being cut off.
 */
export const SUGGESTION_ROW =
  "relative -mx-4 -mt-2 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pt-2 pb-2 sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:mx-0 lg:mt-0 lg:grid lg:grid-cols-4 lg:overflow-visible lg:px-0 lg:pt-0 lg:pb-0"

export const SUGGESTION_BUTTON =
  "inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-md border px-3 text-sm font-medium transition-colors hover:bg-muted"

type SuggestionCardProps = {
  player: ListPlayer
  /** Extra lines under the name, such as why they were suggested. */
  children?: ReactNode
  /** The button at the bottom right, next to the login, or the whole width without it. */
  action: ReactNode
  /** The login next to the action; left out when the action already names them. */
  showLogin?: boolean
}

/** One suggested developer on a profile: photo, name, title and rating linking to their card, then an action. */
export function SuggestionCard({
  player,
  children,
  action,
  showLogin = true
}: SuggestionCardProps) {
  return (
    // Narrow enough on phones that about half of the next card shows, so the row reads as one to scroll.
    <li className="surface flex w-56 shrink-0 snap-start flex-col gap-3 p-3 sm:w-72 lg:w-auto">
      <Link
        to="/{-$lang}/u/$username"
        params={{ lang: getLangParam(), username: player.login }}
        className={cn("flex min-w-0 items-center gap-3 rounded-md", SUGGESTION_FOCUS_RING)}
      >
        <img
          src={avatarSrc(player.avatarUrl, 40)}
          alt=""
          width={40}
          height={40}
          loading="lazy"
          className="size-10 shrink-0 rounded-full bg-muted"
        />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-sm font-medium">{player.name}</span>
          <span className="truncate text-xs text-muted-foreground">{titleText(player.title)}</span>
        </span>
        <RarityChip ovr={player.ovr} rarity={player.rarity} />
      </Link>
      {children}
      <div className="mt-auto flex items-center justify-between gap-2 border-t pt-3">
        {showLogin ? (
          <span className="truncate text-xs text-muted-foreground">{player.login}</span>
        ) : null}
        {action}
      </div>
    </li>
  )
}

/** The languages both developers write, as chips that wrap; nothing when there are none. */
export function SuggestionLanguages({ languages }: { languages: string[] }) {
  if (languages.length === 0) return null
  return (
    <ul aria-label={m.suggestion_languages()} className="flex min-w-0 flex-wrap gap-1">
      {languages.map((language) => (
        <li
          key={language}
          className="inline-flex shrink-0 items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs font-medium whitespace-nowrap"
        >
          <LanguageIcon name={language} className="size-3.5 text-[8px]" />
          {language}
        </li>
      ))}
    </ul>
  )
}

/** The match share next to a card's button, the share over its label so the button keeps the width. */
export function SuggestionMatch({ match }: { match: number }) {
  const percent = new Intl.NumberFormat(getLocale(), { style: "percent" }).format(match)
  return (
    <span className="flex shrink-0 flex-col items-end leading-tight">
      <span className="text-sm font-semibold tabular-nums">{percent}</span>
      <span className="text-xs text-muted-foreground">{m.suggestion_match()}</span>
    </span>
  )
}
