import type { ListPlayer } from "@/types/player.types"

export type LeagueMember = {
  login: string
  player: ListPlayer
  /** This month's points, from the stored card's calendar; null when the member has no stored card. */
  points: number | null
  rank: number
  /**
   * A friend league's member only: each day of the month so far, capped like the points and read from the same
   * calendar, so the days add up to the points.
   */
  days?: number[]
}

/** A league as anyone with its link sees it; nothing here depends on who is looking. */
export type League = {
  code: string
  name: string
  ownerLogin: string
  /** The oldest member after the founder, who takes over if they leave; null when they are alone. */
  successor: { login: string; name: string } | null
  /** First day of the current month, YYYY-MM-DD. */
  month: string
  daysLeft: number
  full: boolean
  members: LeagueMember[]
  /** Names of last month's winners. */
  champions: string[]
  /** Recorded titles before last month, newest first; a month is YYYY-MM-DD. */
  pastChampions: { month: string; names: string[] }[]
}

/** A member's face in the league list. */
export type LeagueFace = { login: string; avatarUrl: string }

export type MyLeague = {
  code: string
  /** Matches the league's row in the public ranking. */
  boardKey: string
  name: string
  members: number
  /** The first members to join, oldest first; at most `LEAGUE_FACES`. */
  faces: LeagueFace[]
  /** The viewer's place and points this month, as last fetched; `null` until their points are in. */
  standing: { place: number; points: number } | null
  /** Days left in the month, today included. */
  daysLeft: number
}

/** One row of the public league ranking. */
export type LeagueBoardEntry = {
  kind: "company" | "friend"
  /** The company's slug, or for a friend league a key that only its members' own list can match. */
  id: string
  name: string
  members: number
  /** Members with a verified account: how many people are really taking part. */
  verified: number
  /**
   * The average of the best `LEAGUE_SCORE_TOP` taking part this month; null for a company league with fewer than
   * `LEAGUE_ACTIVE_MIN` verified members, whose people never chose to race.
   */
  score: number | null
  /** Null with the score: those leagues are listed alphabetically after the ranked ones. */
  rank: number | null
  /** The highest-rated members' faces; empty for a friend league. */
  faces: LeagueFace[]
  /** A friend league's top members as one letter each, so the row isn't empty without giving them away. */
  initials: string[]
  /** A company league's GitHub avatar, when its people link to one account. */
  logo: string | null
}

export type LeagueBoard = {
  month: string
  daysLeft: number
  entries: LeagueBoardEntry[]
}

/** One person on a company's public list: who they are and their card, never their monthly points. */
export type CompanyMember = {
  login: string
  player: ListPlayer
}

/** A company's league as anyone sees it: its people by card rating, with no monthly points or places. */
export type CompanyLeague = {
  slug: string
  name: string
  /** The company's GitHub avatar when its people link to one account; null otherwise. */
  logo: string | null
  /** That GitHub account's login. */
  org: string | null
  month: string
  verified: number
  /** Whether it has enough people for the league board and the sitemap; smaller ones are reached from profiles. */
  listed: boolean
  members: CompanyMember[]
}

/** The monthly race among a company's verified members, only for one of them. */
export type CompanyRace = {
  month: string
  daysLeft: number
  members: LeagueMember[]
}

/** One company on a player's profile; `slug` is set when the company has a league page to link to. */
export type ProfileCompany = {
  name: string
  org: string | null
  logo: string | null
  slug: string | null
}

/** The companies a player's GitHub profile names, and the league the first one puts them in. */
export type PlayerCompanies = {
  league: PlayerCompanyLeague | null
  companies: ProfileCompany[]
}

/** The company league a player's GitHub profile puts them in, for their profile. */
export type PlayerCompanyLeague = {
  slug: string
  name: string
  logo: string | null
  /** Their place among the company's verified members; only the person themselves gets it. */
  rank: number | null
  members: number
  /** How many verified members race this month; counted only for the person themselves, else 0. */
  racers: number
}
