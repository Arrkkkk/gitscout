import { createFileRoute } from "@tanstack/react-router"

import { pageMeta } from "@/config/seo.config"

import { hreflangLinks } from "@/helpers/localized-url"

import { ThanksPage } from "@/features/content/components/ThanksPage"
import * as m from "@/paraglide/messages.js"

export const Route = createFileRoute("/{-$lang}/thanks")({
  head: () => ({
    meta: pageMeta(m.meta_thanks(), m.meta_thanks_description(), "thanks"),
    links: hreflangLinks("/thanks")
  }),
  component: ThanksPage
})
