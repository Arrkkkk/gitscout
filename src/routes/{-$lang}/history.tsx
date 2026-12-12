import { createFileRoute } from "@tanstack/react-router"

import { pageMeta } from "@/config/seo.config"

import { hreflangLinks } from "@/helpers/localized-url"

import { SignInPanel } from "@/features/accounts/components/SignInPanel"
import { CardHistoryPage } from "@/features/players/components/CardHistoryPage"
import { specialCardsSampleQueryOptions, verifiedProofQueryOptions } from "@/api/players.queries"
import * as m from "@/paraglide/messages.js"

export const Route = createFileRoute("/{-$lang}/history")({
  // The signed-out view is the sign-in panel: it shows the sample card and the verified count.
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(specialCardsSampleQueryOptions()),
      context.queryClient.ensureQueryData(verifiedProofQueryOptions())
    ]),
  head: () => ({
    meta: [
      ...pageMeta(m.meta_history(), m.meta_history_description()),
      { name: "robots", content: "noindex" }
    ],
    links: hreflangLinks("/history")
  }),
  component: HistoryPage
})

function HistoryPage() {
  return (
    <CardHistoryPage
      signIn={
        // The sign-in page's panel, coming back here after GitHub rather than to the profile.
        <SignInPanel
          placement="history"
          returnTo="history"
          headingLevel="h1"
          title={m.history_signed_out_title()}
          lead={m.history_signed_out_lead()}
        />
      }
    />
  )
}
