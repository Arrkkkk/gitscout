import { createFileRoute } from "@tanstack/react-router"

import { pageMeta } from "@/config/seo.config"

import { hreflangLinks } from "@/helpers/localized-url"

import { SettingsPage } from "@/features/accounts/components/SettingsPage"
import { specialCardsSampleQueryOptions, verifiedProofQueryOptions } from "@/api/players.queries"
import * as m from "@/paraglide/messages.js"

export const Route = createFileRoute("/{-$lang}/settings")({
  // The sign-in panel shows the sample card and the verified count; both come from the cached list.
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(specialCardsSampleQueryOptions()),
      context.queryClient.ensureQueryData(verifiedProofQueryOptions())
    ]),
  head: () => ({
    meta: [
      ...pageMeta(m.meta_settings(), m.meta_settings_description(), "settings"),
      { name: "robots", content: "noindex" }
    ],
    links: hreflangLinks("/settings")
  }),
  component: SettingsPage
})
