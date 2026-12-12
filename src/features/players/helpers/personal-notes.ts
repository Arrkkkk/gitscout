import type { WorkStyle } from "@/types/player.types"

/** One plain fact about how the player works, from their own last year. */
export type PersonalNote =
  | { kind: "private"; pct: number }
  | {
      kind: "tempo"
      direction: "up" | "down"
      from: number
      to: number
      /** How many times the pace grew, when it at least tripled; null otherwise. */
      times: number | null
    }
  | { kind: "focus"; repo: string; pct: number }
  | { kind: "spread"; repos: number; atLeast: boolean }
  | { kind: "own"; pct: number }
  | { kind: "team"; pct: number }

/** Weeks counted as "the last three months"; the current, unfinished week is left out. */
const RECENT_WEEKS = 13
/**
 * A change of pace is worth a line only when it is big in both ways: half as much again (or half as little),
 * and at least 15 contributions a week. 5 → 13 is ordinary ups and downs; 86 → 711 is a different year.
 */
const TEMPO_CHANGE = 0.5
const TEMPO_MIN_WEEKLY = 15
/** From this many times faster, the note says how many times. */
const TEMPO_TIMES_FROM = 3
/** Below this many public commits, shares say little. */
const MIN_COMMITS = 20
const PRIVATE_SHARE = 0.5
const FOCUS_SHARE = 0.5
/** Commits spread over this many repos say the player works on many projects at once; fewer say little. */
const SPREAD_REPOS = 25
const OWN_SHARE = 0.8
const TEAM_SHARE = 0.3

const pctOf = (part: number, whole: number) => Math.round((part / whole) * 100)
const average = (values: number[]) =>
  values.length === 0 ? 0 : values.reduce((sum, value) => sum + value, 0) / values.length

/** The weekly average of the last three full months against the rest of the year, when it moved. */
function tempoNote(weeklyTotals: number[]): PersonalNote | null {
  const full = weeklyTotals.slice(0, -1)
  if (full.length < RECENT_WEEKS * 2) return null
  const from = Math.round(average(full.slice(0, -RECENT_WEEKS)))
  const to = Math.round(average(full.slice(-RECENT_WEEKS)))
  if (Math.abs(to - from) < TEMPO_MIN_WEEKLY) return null
  // The larger side at least 1.5 times the smaller, in either direction.
  if (Math.max(from, to) < Math.min(from, to) * (1 + TEMPO_CHANGE)) return null
  const ratio = from === 0 ? null : to / from
  return {
    kind: "tempo",
    direction: to > from ? "up" : "down",
    from,
    to,
    times: ratio !== null && ratio >= TEMPO_TIMES_FROM ? Math.floor(ratio) : null
  }
}

/** The busiest repo as shown: the name alone when it's the player's own, "owner/name" otherwise. */
function repoLabel(repo: string, login: string): string {
  const [owner, name] = repo.split("/")
  return owner?.toLowerCase() === login.toLowerCase() && name ? name : repo
}

/**
 * Notes on how the player works, most telling first: how much of the year was private (only when GitHub
 * reports it), a change of pace in the last three months, how focused the public commits are, and whose
 * repos they went to. Each is a plain count from the card's data; one that the numbers don't clearly show
 * is left out.
 */
export function personalNotes(
  login: string,
  weeklyTotals: number[],
  style: WorkStyle | undefined
): PersonalNote[] {
  const notes: PersonalNote[] = []
  const yearTotal = weeklyTotals.reduce((sum, value) => sum + value, 0)

  if (style && yearTotal > 0 && style.private / yearTotal >= PRIVATE_SHARE) {
    notes.push({ kind: "private", pct: Math.min(100, pctOf(style.private, yearTotal)) })
  }

  const tempo = tempoNote(weeklyTotals)
  if (tempo) notes.push(tempo)

  if (style && style.commits >= MIN_COMMITS) {
    if (style.top && style.repos >= 2 && style.topCommits / style.commits >= FOCUS_SHARE) {
      notes.push({
        kind: "focus",
        repo: repoLabel(style.top, login),
        pct: pctOf(style.topCommits, style.commits)
      })
    } else if (style.repos >= SPREAD_REPOS) {
      notes.push({ kind: "spread", repos: style.repos, atLeast: style.capped })
    }
    const own = style.own / style.commits
    if (own >= OWN_SHARE) notes.push({ kind: "own", pct: pctOf(style.own, style.commits) })
    else if (own <= TEAM_SHARE) {
      notes.push({ kind: "team", pct: pctOf(style.commits - style.own, style.commits) })
    }
  }

  return notes
}
