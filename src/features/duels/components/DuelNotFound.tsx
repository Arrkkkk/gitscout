import { useState } from "react"

import { Link, useRouter } from "@tanstack/react-router"
import { LoaderCircle } from "lucide-react"

import { errorText } from "@/helpers/error-text"
import { getLangParam } from "@/helpers/localized-url"

import { useAddPlayer } from "@/hooks/use-add-player"

import { LostCard } from "@/components/shared/LostCard"
import { Button } from "@/components/ui/button"
import { useMissingPlayers } from "@/features/duels/hooks/use-missing-players"
import * as m from "@/paraglide/messages.js"

type DuelNotFoundProps = {
  left: string
  right: string
}

/**
 * A duel link where one or both developers have no card yet. Names who is missing and creates the missing cards
 * in place, so the duel opens without a detour through the profile page.
 */
export function DuelNotFound({ left, right }: DuelNotFoundProps) {
  const lang = getLangParam()
  const router = useRouter()
  const missing = useMissingPlayers([left, right])
  const addPlayer = useAddPlayer({ source: "duel" })
  const [error, setError] = useState<string | null>(null)
  const [first] = missing
  const both = missing.length > 1

  const create = async () => {
    setError(null)
    try {
      for (const login of missing) await addPlayer.mutateAsync(login)
      // The loader runs again with both cards in the cache, and the duel replaces this page.
      await router.invalidate()
    } catch (createError) {
      setError(errorText(createError))
    }
  }

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto grid w-full max-w-5xl flex-1 items-center gap-12 px-4 py-16 outline-none sm:px-6 md:grid-cols-[auto_1fr] md:gap-16 md:py-24"
    >
      <meta name="robots" content="noindex" />
      <div className="flex justify-center">
        <LostCard
          name={first && !both ? `@${first}` : m.lost_card_page_name()}
          subtitle={m.lost_card_player_subtitle()}
        />
      </div>
      <div className="flex min-w-0 flex-col gap-4">
        <p className="font-mono text-xs font-semibold tracking-widest text-muted-foreground">404</p>
        <h1 className="text-3xl font-semibold tracking-tight text-balance break-words sm:text-4xl">
          {both
            ? m.duel_not_found_both()
            : first
              ? m.duel_not_found_one({ login: first })
              : m.duel_not_found_title()}
        </h1>
        <p className="max-w-lg font-mono text-balance text-muted-foreground">
          {first ? m.duel_not_found_create_lead() : m.duel_not_found_description()}
        </p>
        <div className="mt-2 flex flex-wrap gap-3">
          {first ? (
            <Button onClick={() => void create()} disabled={addPlayer.isPending}>
              {addPlayer.isPending ? (
                <>
                  <LoaderCircle aria-hidden className="animate-spin motion-reduce:animate-none" />
                  {m.duel_not_found_creating()}
                </>
              ) : both ? (
                m.duel_not_found_create_both()
              ) : (
                m.duel_not_found_create_one()
              )}
            </Button>
          ) : null}
          <Button
            variant={first ? "outline" : "default"}
            nativeButton={false}
            render={<Link to="/{-$lang}/vs" params={{ lang }} />}
          >
            {m.duel_pick_players()}
          </Button>
        </div>
        {error ? (
          <p role="alert" className="text-sm text-balance text-destructive">
            {error}
          </p>
        ) : null}
      </div>
    </main>
  )
}
