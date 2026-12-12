import { localizedUrl } from "@/helpers/localized-url"

import { locales } from "@/paraglide/runtime.js"
import { getCompanyLeagueSlugs } from "@/server/company-leagues.server"
import { cachedPlayers } from "@/server/list-cache.server"
import { getTopPageSlugs } from "@/server/top-pages.server"

const PATHS = [
  "/",
  "/recap",
  "/leaderboard",
  "/risers",
  "/top",
  "/vs",
  "/league",
  "/special-cards",
  "/hall-of-fame",
  "/github-stars",
  "/about",
  "/privacy",
  "/rating",
  "/thanks"
]

type Entry = { path: string; lastmod: string; priority: string }

const toUrls = (entries: Entry[]) =>
  entries.flatMap((entry) =>
    locales.map(
      (locale) => `  <url>
    <loc>${localizedUrl(entry.path, locale)}</loc>
    <lastmod>${entry.lastmod}</lastmod>
    <priority>${entry.priority}</priority>
  </url>`
    )
  )

/**
 * Static pages, company leagues and every player's profile page; a profile's date is the day its data was fetched. Players come
 * from the shared cached list and leagues from the league pages' own 30-minute cache, so a crawler reads the database only
 * when that cache has run out, and the sitemap itself stays at the CDN for hours.
 */
export async function sitemapResponse(): Promise<Response> {
  const now = new Date().toISOString()
  const pages: Entry[] = PATHS.map((path) => ({
    path,
    lastmod: now,
    priority: path === "/" ? "1.0" : "0.5"
  }))
  const tops: Entry[] = (await getTopPageSlugs()).map((slug) => ({
    path: `/top/${slug}`,
    lastmod: now,
    priority: "0.6"
  }))
  const leagues: Entry[] = (await getCompanyLeagueSlugs()).map((slug) => ({
    path: `/league/c/${slug}`,
    lastmod: now,
    priority: "0.5"
  }))
  const players: Entry[] = (await cachedPlayers()).map((player) => {
    const fetched = new Date(player.fetchedAt)
    return {
      // The list keeps GitHub's casing; profile URLs are canonical in lowercase.
      path: `/u/${player.login.toLowerCase()}`,
      lastmod: Number.isNaN(fetched.getTime()) ? now : fetched.toISOString(),
      priority: "0.7"
    }
  })
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${toUrls([...pages, ...tops, ...leagues, ...players]).join("\n")}
</urlset>
`

  return new Response(body, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=21600, stale-while-revalidate=86400"
    }
  })
}
