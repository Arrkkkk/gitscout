import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"

import { pageMeta } from "@/config/seo.config"

import { hreflangLinks } from "@/helpers/localized-url"

import { LoginPage } from "@/features/accounts/components/LoginPage"
import { specialCardsSampleQueryOptions, verifiedProofQueryOptions } from "@/api/players.queries"
import * as m from "@/paraglide/messages.js"

const searchSchema = z.object({
  error: z.enum(["failed", "cancelled"]).optional().catch(undefined)
})

export const Route = createFileRoute("/{-$lang}/login")({
  validateSearch: searchSchema,
  // The sign-in panel shows the sample card and the verified count; both come from the cached list.
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(specialCardsSampleQueryOptions()),
      context.queryClient.ensureQueryData(verifiedProofQueryOptions())
    ]),
  head: () => ({
    meta: [
      ...pageMeta(m.meta_login(), m.meta_login_description(), "login"),
      { name: "robots", content: "noindex" }
    ],
    links: hreflangLinks("/login")
  }),
  component: LoginRoute
})

function LoginRoute() {
  const { error } = Route.useSearch()
  return <LoginPage returnError={error} />
}
