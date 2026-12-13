import { useState } from "react"

import { Link, useHydrated } from "@tanstack/react-router"
import { ArrowRight } from "lucide-react"

import type { ListPlayer } from "@/types/player.types"
import type { CardRequestSource } from "@/schemas/analytics.schema"

import { trackEvent } from "@/lib/analytics"
import { getLangParam } from "@/helpers/localized-url"

import { usePlayersByLogin } from "@/hooks/use-players-by-login"
import { useViewer } from "@/hooks/use-viewer"

import { AddPlayerForm } from "@/components/shared/AddPlayerForm"
import { OwnCardBar } from "@/components/shared/OwnCardBar"
import { buttonVariants } from "@/components/ui/button"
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
    <OwnCardBar
      player={player}
      onLookUp={onLookUp}
      action={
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
      }
    />
  )
}
