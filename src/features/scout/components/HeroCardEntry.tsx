import { useState } from "react"

import { Link, useHydrated } from "@tanstack/react-router"
import { ArrowRight, Search } from "lucide-react"

import type { CardRequestSource } from "@/schemas/analytics.schema"

import { trackEvent } from "@/lib/analytics"
import { avatarSrc } from "@/helpers/avatar-src"
import { getLangParam } from "@/helpers/localized-url"

import { useViewer } from "@/hooks/use-viewer"

import { Button, buttonVariants } from "@/components/ui/button"
import { AddPlayerForm } from "@/features/scout/components/AddPlayerForm"
import { RarityChip } from "@/features/scout/components/RarityChip"
import { usePlayersByLogin } from "@/features/scout/hooks/use-players-by-login"
import type { ListPlayer } from "@/features/scout/types/player.types"
import * as m from "@/paraglide/messages.js"

/**
 * The hero's card box: the form for everyone, and for a signed-in person who already has a card, a bar with that
 * card and the way to it. The bar has the form's height, so the swap after the session answers doesn't move the page.
 */
export function HeroCardEntry({ source }: { source: CardRequestSource }) {
  // The home page is the same cached HTML for everyone; who is signed in is only known after hydration.
  const hydrated = useHydrated()
  const { data: viewer } = useViewer()
  const login = hydrated ? viewer?.login : undefined
  const { data: players } = usePlayersByLogin(login ? [login] : [])
  const [lookingUp, setLookingUp] = useState(false)
  const own = players?.[0]

  if (own && !lookingUp) return <MyCardBar player={own} onLookUp={() => setLookingUp(true)} />
  // Someone who has their card and opened the search is looking up another person, not themselves.
  return (
    <AddPlayerForm
      source={source}
      variant="command"
      submitLabel={own ? m.home_other_card_submit() : undefined}
      autoFocus={lookingUp}
    />
  )
}

function MyCardBar({ player, onLookUp }: { player: ListPlayer; onLookUp: () => void }) {
  return (
    <div className="flex w-full max-w-xl flex-col">
      <div className="flex h-14 items-center gap-3 rounded-xl bg-card py-1.5 ps-2 pe-1.5 ring-1 ring-input md:h-12 md:py-1 md:pe-1">
        <img
          src={avatarSrc(player.avatarUrl, 36)}
          alt=""
          width={36}
          height={36}
          className="size-9 shrink-0 rounded-full bg-muted outline outline-1 -outline-offset-1 outline-black/10 md:size-8 dark:outline-white/10"
        />
        <span className="flex min-w-0 flex-1 flex-col leading-tight">
          <span className="text-xs text-muted-foreground">{m.home_my_card_label()}</span>
          <span className="truncate font-medium">{player.name}</span>
        </span>
        <RarityChip ovr={player.ovr} rarity={player.rarity} />
        {/* Inside the bar, so it keeps the form's height exactly. */}
        <Button
          variant="ghost"
          size="icon"
          onClick={onLookUp}
          aria-label={m.home_my_card_other()}
          title={m.home_my_card_other()}
          className="shrink-0 text-muted-foreground"
        >
          <Search aria-hidden />
        </Button>
        <Link
          to="/{-$lang}/u/$username"
          params={{ lang: getLangParam(), username: player.login }}
          onClick={() => trackEvent({ name: "cta_clicked", placement: "home_my_card" })}
          className={buttonVariants({
            size: "lg",
            className: "h-11 shrink-0 rounded-lg px-4 md:h-10"
          })}
        >
          <span className="max-sm:sr-only">{m.home_my_card_open()}</span>
          <ArrowRight aria-hidden />
        </Link>
      </div>
    </div>
  )
}
