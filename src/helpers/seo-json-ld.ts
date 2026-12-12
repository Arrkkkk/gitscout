import type { ScoredPlayer } from "@/types/player.types"
import { siteConfig } from "@/config/site.config"

import { localizedUrl } from "@/helpers/localized-url"

import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

// `<` is escaped so a value can never close the surrounding script tag.
const serialize = (data: object) => JSON.stringify(data).replace(/</g, "\\u003c")

/** The site and its profile search, for the home page. */
export function websiteJsonLd(): string {
  return serialize({
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: siteConfig.name,
    url: localizedUrl("/", getLocale()),
    description: m.site_description(),
    inLanguage: getLocale(),
    potentialAction: {
      "@type": "SearchAction",
      target: { "@type": "EntryPoint", urlTemplate: `${siteConfig.url}/u/{login}` },
      "query-input": "required name=login"
    }
  })
}

/** A player's profile page and the GitHub account it is about. */
export function profileJsonLd(
  player: Pick<ScoredPlayer, "login" | "name" | "avatarUrl" | "fetchedAt">,
  path: string
): string {
  return serialize({
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    url: localizedUrl(path, getLocale()),
    dateModified: player.fetchedAt,
    inLanguage: getLocale(),
    mainEntity: {
      "@type": "Person",
      name: player.name,
      alternateName: player.login,
      image: player.avatarUrl,
      sameAs: [`https://github.com/${player.login}`]
    }
  })
}
