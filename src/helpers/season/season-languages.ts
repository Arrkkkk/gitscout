/** One repo the player committed to over the year: its languages by size and the player's commits to it. */
export type SeasonRepo = { languages: { name: string; size: number }[]; commits: number }

/** A language's share of the code the player wrote (0-1). */
export type LanguageShare = { name: string; share: number }

/**
 * The languages of the code the player wrote over the year, largest first. Each repo brings its own
 * language mix, weighted by the square root of the player's commits to it: raw size would let a single fix
 * in a huge repo (the Linux kernel) decide the whole year, and plain commits would let one busy repo do the
 * same (a prompt library of MDX and HTML hiding a year of JavaScript and Swift); the square root keeps the
 * busiest repos ahead without letting one of them stand for all. An old project untouched this year counts
 * for nothing.
 */
export function seasonLanguages(repos: readonly SeasonRepo[]): LanguageShare[] {
  const weights = new Map<string, number>()
  for (const repo of repos) {
    const size = repo.languages.reduce((sum, language) => sum + language.size, 0)
    if (size === 0 || repo.commits <= 0) continue
    for (const language of repo.languages) {
      if (language.size <= 0) continue
      weights.set(
        language.name,
        (weights.get(language.name) ?? 0) + (language.size / size) * Math.sqrt(repo.commits)
      )
    }
  }
  const total = [...weights.values()].reduce((sum, weight) => sum + weight, 0)
  if (total === 0) return []
  return [...weights.entries()]
    .map(([name, weight]) => ({ name, share: weight / total }))
    .sort((a, b) => b.share - a.share)
}
