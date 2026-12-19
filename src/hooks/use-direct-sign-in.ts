import { useEffect } from "react"
import type { MouseEvent } from "react"

import { useNavigate } from "@tanstack/react-router"

import type { SignInPlacement } from "@/schemas/analytics.schema"

import { getLangParam } from "@/helpers/localized-url"
import { hasSignedInBefore } from "@/helpers/signed-in-hint"

import { useStartGithubLogin } from "@/hooks/use-viewer"

/**
 * Click handler for a link to the login page. A browser that has signed in before skips the page and goes
 * straight to GitHub, which returns at once while the app is still authorized. First-timers, new tabs and
 * modified clicks keep the plain link; if starting fails, the login page opens instead.
 * `busy` stays true from the click until the page leaves for GitHub, so the button can say it is working.
 */
export function useDirectSignIn(placement: SignInPlacement) {
  const signIn = useStartGithubLogin(placement)
  const navigate = useNavigate()
  const lang = getLangParam()
  const busy = signIn.isPending || signIn.isSuccess
  const { reset } = signIn

  // Back from GitHub can restore this page from the back/forward cache, still busy; start over then.
  useEffect(() => {
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) reset()
    }
    window.addEventListener("pageshow", onPageShow)
    return () => window.removeEventListener("pageshow", onPageShow)
  }, [reset])

  const onClick = (event: MouseEvent<HTMLAnchorElement>) => {
    const plainClick =
      event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey
    if (!plainClick || !hasSignedInBefore()) return
    event.preventDefault()
    if (busy) return
    signIn.mutate(undefined, {
      onError: () => void navigate({ to: "/{-$lang}/login", params: { lang } })
    })
  }

  return { onClick, busy }
}
