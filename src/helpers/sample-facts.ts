import type { StoredPlayer } from "@/types/player.types"
import type { SamplePlayer } from "@/constants/sample-players.constants"

import { seededRandom } from "@/helpers/seeded-random"

const DAY_MS = 24 * 60 * 60_000
const CALENDAR_DAYS = 371

/** Drawn inline, so the samples need no network and show nobody's picture. */
const avatar = ({ name, color }: SamplePlayer) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 280" width="280" height="280"><rect width="280" height="280" fill="${color}"/><circle cx="140" cy="110" r="52" fill="#fff"/><path d="M36 280a104 104 0 0 1 208 0z" fill="#fff"/><title>${name}</title></svg>`
  )}`

/** The sample as if it had just been fetched from GitHub; the same day always gives the same facts. */
export function sampleFacts(sample: SamplePlayer, now: Date): StoredPlayer {
  const random = seededRandom(sample.githubId)
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  const calendar = Array.from({ length: CALENDAR_DAYS }, (_, index) => ({
    date: new Date(today - (CALENDAR_DAYS - 1 - index) * DAY_MS).toISOString().slice(0, 10),
    count: random() < sample.activity.chance ? 1 + Math.floor(random() * sample.activity.max) : 0
  }))
  const year = now.getUTCFullYear()
  const total = calendar.reduce((sum, day) => sum + day.count, 0)
  const firstYear = year - sample.career.years + 1
  const reviewsPerYear = Math.round(sample.reviews / sample.career.years)

  return {
    login: sample.login,
    fetchedAt: new Date(today).toISOString(),
    facts: {
      login: sample.login,
      githubId: sample.githubId,
      name: sample.name,
      avatarUrl: avatar(sample),
      bio: null,
      company: sample.company,
      location: sample.location,
      followers: sample.followers,
      createdAt: `${firstYear}-03-01T00:00:00Z`,
      topOrg: null,
      mergedExternalPrs: sample.externalPrs,
      utcOffsetMinutes: 0,
      lastYear: {
        commits: Math.round(total * 0.7),
        prs: Math.round(total * 0.15),
        reviews: reviewsPerYear,
        issues: Math.round(total * 0.05),
        restricted: 0
      },
      // Each language leads one repo; the first repo holds most of the stars.
      ownedRepos: sample.languages.map((language, index) => ({
        name: `sample-project-${index + 1}`,
        isArchived: false,
        pushedAt: new Date(today).toISOString(),
        stars: Math.floor(sample.stars / (index + 1) ** 2),
        forks: Math.floor(sample.forks / (index + 1) ** 2),
        hasDescription: true,
        hasHomepage: index === 0,
        topicCount: 3,
        license: "MIT",
        readmeBytes: 2_000,
        languages: [{ name: language, size: 100_000 }]
      })),
      activeRepos: [],
      commits: [],
      calendar,
      yearly: Array.from({ length: sample.career.years }, (_, index) => ({
        year: year - index,
        total:
          index === 0
            ? calendar
                .filter((day) => day.date.startsWith(`${year}`))
                .reduce((sum, day) => sum + day.count, 0)
            : sample.career.yearly,
        reviews: reviewsPerYear
      })),
      socialLinks: sample.verified ? { website: "https://example.com" } : undefined
    }
  }
}
