import {
  createRouter as createTanStackRouter,
  defaultParseSearch,
  defaultStringifySearch
} from "@tanstack/react-router"
import { setupRouterSsrQueryIntegration } from "@tanstack/react-router-ssr-query"

import type { CardFromState, RecapLandingEntry, RecapStorySource } from "@/schemas/analytics.schema"

import { DefaultCatchBoundary } from "@/components/shared/DefaultCatchBoundary"

import { getContext } from "./providers/root-provider"
import { routeTree } from "./routeTree.gen"

export function getRouter() {
  const context = getContext()

  const router = createTanStackRouter({
    routeTree,
    context,
    scrollRestoration: true,
    // A page's error stays inside the page: without it the error climbs to the root and takes the header and footer.
    defaultErrorComponent: DefaultCatchBoundary,
    defaultPreload: "intent",
    defaultPreloadStaleTime: 0,
    // A comma is safe in a query string; it is left unencoded so filters read as `?pos=frontend,backend`.
    stringifySearch: (search) => defaultStringifySearch(search).replace(/%2C/gi, ","),
    parseSearch: defaultParseSearch
  })

  setupRouterSsrQueryIntegration({ router, queryClient: context.queryClient })

  return router
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>
  }

  interface HistoryState {
    /** Arrived by transition from the duel picker: the cards already slid into place, so no entrance animation plays. */
    duelTransition?: boolean
    /** The card was just created: the profile plays its reveal once. */
    cardReveal?: boolean
    /** An existing card was opened from the home page's form: the profile may offer to verify it once. */
    cardLookup?: boolean
    /** Local-only replay of the reveal: a new value remounts the profile so the reveal starts over. */
    revealReplay?: number
    /** Local-only: the profile plays its owner's level-up moment, as if the card had just reached its tier. */
    levelUpPreview?: boolean
    /** Which link opened a recap story; a recap opened without one came from its address. */
    recapFrom?: RecapStorySource
    /** How the recap's home page was reached; its links hand it on to the story. */
    recapEntry?: RecapLandingEntry
    /** A profile's "get your card" box sent the visitor to the home page's form. */
    cardFrom?: CardFromState
  }
}
