import { createFileRoute } from "@tanstack/react-router"

import { pageMeta } from "@/config/seo.config"

import { hreflangLinks } from "@/helpers/localized-url"

import { PrivacyPage } from "@/features/content/components/PrivacyPage"
import * as m from "@/paraglide/messages.js"

export const Route = createFileRoute("/{-$lang}/privacy")({
  head: () => ({
    meta: pageMeta(m.meta_privacy(), m.meta_privacy_description(), "about"),
    links: hreflangLinks("/privacy")
  }),
  component: PrivacyPage
})
