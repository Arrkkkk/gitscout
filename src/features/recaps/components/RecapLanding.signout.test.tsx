import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
  useLoaderData
} from "@tanstack/react-router"
import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import type { ListPlayer } from "@/types/player.types"

import { useLogout } from "@/hooks/use-viewer"

import type { SeasonEntry } from "@/features/recaps/api/season-entry.functions"
import { RecapLanding } from "@/features/recaps/components/RecapLanding"
import type { RecapLandingData } from "@/api/recap-landing.functions"

const { logout } = vi.hoisted(() => ({ logout: vi.fn() }))

vi.mock("@/api/auth.functions", () => ({ getViewer: vi.fn(), logout, startGithubLogin: vi.fn() }))
vi.mock("@/lib/analytics", () => ({ trackEvent: vi.fn(), trackFeatureOnce: vi.fn() }))

const OWN = { login: "octocat", name: "The Octocat", rarity: "gold" } as ListPlayer
const LANDING: RecapLandingData = {
  featured: { world: [OWN], tr: [OWN] },
  examples: [],
  total: 1,
  countries: { top: [], total: 0 }
}

vi.mock("@tanstack/react-query", async (original) => ({
  ...(await original<Record<string, unknown>>()),
  useSuspenseQuery: () => ({ data: LANDING })
}))
vi.mock("@/features/recaps/components/SeasonSnow", () => ({ SeasonSnow: () => null }))
vi.mock("@/features/recaps/components/SnowyCard", () => ({ SnowyCard: () => null }))
vi.mock("@/components/shared/AddPlayerForm", () => ({ AddPlayerForm: () => null }))
vi.mock("@/components/shared/GithubStarLink", () => ({ GithubStarLink: () => null }))

describe("RecapLanding after signing out", () => {
  it("refreshes the page's data in place, so the recap page turns to its signed-out version", async () => {
    // The server's answer, as the recap route's loader reads it: signed in until the logout goes through.
    let entry: SeasonEntry = { login: "octocat", card: OWN }
    logout.mockImplementation(() => {
      entry = null
      return Promise.resolve()
    })

    function Page() {
      // Read loosely: the route is declared below and refers back to this component.
      const loaded: unknown = useLoaderData({ strict: false })
      const data = loaded as { entry: SeasonEntry }
      const signOut = useLogout()
      return (
        <>
          <button type="button" onClick={() => signOut.mutate()}>
            Sign out
          </button>
          <RecapLanding entry={data.entry} />
        </>
      )
    }

    const rootRoute = createRootRoute()
    const recapRoute = createRoute({
      getParentRoute: () => rootRoute,
      path: "/recap",
      loader: (): { entry: SeasonEntry } => ({ entry }),
      component: Page
    })
    window.scrollTo = () => {}
    const router = createRouter({
      routeTree: rootRoute.addChildren([recapRoute]),
      history: createMemoryHistory({ initialEntries: ["/recap"] })
    })
    render(
      <QueryClientProvider client={new QueryClient()}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    )

    expect(await screen.findByRole("link", { name: "Watch my recap" })).toBeInTheDocument()
    await userEvent.setup().click(screen.getByRole("button", { name: "Sign out" }))

    await waitFor(() => expect(screen.queryByRole("link", { name: "Watch my recap" })).toBeNull())
  })
})
