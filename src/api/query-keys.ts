export const leagueKeys = {
  all: ["leagues"] as const,
  mine: () => [...leagueKeys.all, "mine"] as const,
  detail: (code: string) => [...leagueKeys.all, "detail", code] as const,
  board: () => [...leagueKeys.all, "board"] as const,
  company: (slug: string) => [...leagueKeys.all, "company", slug] as const,
  companyRace: (slug: string) => [...leagueKeys.all, "company-race", slug] as const,
  companyOf: (login: string) => [...leagueKeys.all, "company-of", login.toLowerCase()] as const
}

export const playerKeys = {
  all: ["players"] as const,
  home: () => [...playerKeys.all, "home"] as const,
  recentAdditions: () => [...playerKeys.all, "recent-additions"] as const,
  risers: (week?: string) => [...playerKeys.all, "risers", week ?? "latest"] as const,
  topHub: () => [...playerKeys.all, "top-hub"] as const,
  top: (slug: string) => [...playerKeys.all, "top", slug.toLowerCase()] as const,
  boards: () => [...playerKeys.all, "board"] as const,
  board: (params: object) => [...playerKeys.boards(), params] as const,
  search: (params: object) => [...playerKeys.all, "search", params] as const,
  byLogin: (logins: readonly string[]) => [...playerKeys.all, "by-login", logins] as const,
  presets: (seed: number | undefined) => [...playerKeys.all, "presets", seed ?? "hour"] as const,
  specialSample: () => [...playerKeys.all, "special-sample"] as const,
  verifiedProof: () => [...playerKeys.all, "verified-proof"] as const,
  thanksVerified: () => [...playerKeys.all, "thanks-verified"] as const,
  recapLanding: () => [...playerKeys.all, "recap-landing"] as const,
  season: (login: string, year: number | undefined, locale: string) =>
    [...playerKeys.all, "season", login.toLowerCase(), year ?? "current", locale] as const,
  details: () => [...playerKeys.all, "detail"] as const,
  detail: (login: string) => [...playerKeys.details(), login.toLowerCase()] as const
}

export const yearCardKeys = {
  all: ["year-cards"] as const,
  mine: () => [...yearCardKeys.all, "mine"] as const
}
