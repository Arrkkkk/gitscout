import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useRouter } from "@tanstack/react-router"

import type { LoginReturn } from "@/constants/account.constants"
import type { SignInPlacement } from "@/schemas/analytics.schema"

import { trackEvent } from "@/lib/analytics"
import { rememberSignedIn } from "@/helpers/signed-in-hint"

import { logout, startGithubLogin } from "@/api/auth.functions"
import { viewerQueryOptions } from "@/api/auth.queries"
import { getLocale } from "@/paraglide/runtime.js"

/** The signed-in person; for the UI only. Every permission check is redone on the server. */
export function useViewer() {
  return useQuery(viewerQueryOptions())
}

/**
 * Starts the GitHub sign-in and goes to the address the server gives. `placement` is where the button is, for the
 * analytics event; `returnTo` brings the person back to that page after sign-in instead of their profile.
 */
export function useStartGithubLogin(placement: SignInPlacement, returnTo?: LoginReturn) {
  return useMutation({
    // The page's language is sent so the return opens in the same language.
    mutationFn: () => startGithubLogin({ data: { locale: getLocale(), returnTo, placement } }),
    onMutate: () => trackEvent({ name: "sign_in_started", placement }),
    onSuccess: ({ url }) => {
      // The page GitHub comes back to draws the avatar's place from the start. A cancelled sign-in corrects itself there.
      rememberSignedIn(true)
      window.location.assign(url)
    }
  })
}

/**
 * Signs out without reloading the page. Everything drawn for the signed-in person is refreshed in place: every
 * query (the viewer, their leagues, their settings) and every route's loader, as the recap page picks its version
 * there. Signing in needs no such step: it leaves for GitHub and comes back with a full page load.
 */
export function useLogout() {
  const queryClient = useQueryClient()
  const router = useRouter()
  return useMutation({
    mutationFn: () => logout(),
    onSettled: async () => {
      await queryClient.invalidateQueries()
      await router.invalidate()
    }
  })
}
