import { useEffect, useState } from "react"

import { useLocation, useNavigate } from "@tanstack/react-router"

import { hasSeenLookupNudge, rememberLookupNudge } from "@/helpers/lookup-nudge"

/**
 * Whether an existing card was just opened from the home page's form and this browser hasn't been offered to
 * verify it yet. Someone typing a username is often looking themselves up; when the card already exists there
 * is no reveal, so this is the only moment to ask. The flag lives in the history entry and is removed once read,
 * like the reveal's; the offer is remembered per card so a repeat lookup doesn't ask again.
 */
export function useCardLookup(login: string): boolean {
  const fromLookup = useLocation({ select: (location) => location.state.cardLookup === true })
  const [show] = useState(() => fromLookup && !hasSeenLookupNudge(login))
  const navigate = useNavigate()

  useEffect(() => {
    if (!fromLookup) return
    if (show) rememberLookupNudge(login)
    void navigate({
      to: ".",
      replace: true,
      resetScroll: false,
      state: (previous) => ({ ...previous, cardLookup: undefined })
    })
  }, [fromLookup, show, login, navigate])

  return show
}
