/** How one sample developer's GitHub year looks; the real formulas turn it into a card. */
export type SamplePlayer = {
  login: string
  name: string
  githubId: number
  color: string
  location: string
  company: string
  languages: readonly string[]
  followers: number
  stars: number
  forks: number
  externalPrs: number
  reviews: number
  /** Chance of contributing on a day, and the most contributions such a day can have. */
  activity: { chance: number; max: number }
  /** Contributions in each past year, and how many years there are. */
  career: { years: number; yearly: number }
  verified?: true
  /** Points in the sample league for this month and the last one. */
  leaguePoints: { current: number; last: number }
}

/** Made-up developers, one per card tier plus a verified account. None of them is a real person. */
export const SAMPLE_PLAYERS: readonly SamplePlayer[] = [
  {
    login: "sample-icon",
    name: "Ida Icon",
    githubId: 1,
    color: "#7c3aed",
    location: "Oslo, Norway",
    company: "Sample Labs",
    languages: ["TypeScript", "JavaScript", "CSS"],
    followers: 90_000,
    stars: 240_000,
    forks: 30_000,
    externalPrs: 1_500,
    reviews: 6_000,
    activity: { chance: 0.98, max: 34 },
    career: { years: 14, yearly: 6_000 },
    leaguePoints: { current: 190, last: 240 }
  },
  {
    login: "sample-verified",
    name: "Vera Verified",
    githubId: 2,
    color: "#0284c7",
    location: "Istanbul, Turkey",
    company: "Sample Labs",
    languages: ["Go", "Rust"],
    followers: 2_500,
    stars: 9_000,
    forks: 900,
    externalPrs: 220,
    reviews: 700,
    activity: { chance: 0.85, max: 16 },
    career: { years: 9, yearly: 2_200 },
    verified: true,
    leaguePoints: { current: 160, last: 210 }
  },
  {
    login: "sample-gold",
    name: "Gus Gold",
    githubId: 3,
    color: "#ca8a04",
    location: "Berlin, Germany",
    company: "Sample Works",
    languages: ["Python", "Jupyter Notebook"],
    followers: 900,
    stars: 3_000,
    forks: 400,
    externalPrs: 120,
    reviews: 300,
    activity: { chance: 0.75, max: 12 },
    career: { years: 8, yearly: 1_500 },
    leaguePoints: { current: 120, last: 180 }
  },
  {
    login: "sample-silver",
    name: "Sil Silver",
    githubId: 4,
    color: "#64748b",
    location: "Ankara, Turkey",
    company: "Sample Works",
    languages: ["Kotlin", "Swift"],
    followers: 120,
    stars: 150,
    forks: 25,
    externalPrs: 20,
    reviews: 60,
    activity: { chance: 0.5, max: 8 },
    career: { years: 5, yearly: 700 },
    leaguePoints: { current: 70, last: 110 }
  },
  {
    login: "sample-bronze",
    name: "Bo Bronze",
    githubId: 5,
    color: "#b45309",
    location: "Toronto, Canada",
    company: "Sample Studio",
    languages: ["HTML", "JavaScript"],
    followers: 8,
    stars: 4,
    forks: 1,
    externalPrs: 1,
    reviews: 1,
    activity: { chance: 0.15, max: 4 },
    career: { years: 2, yearly: 120 },
    leaguePoints: { current: 25, last: 40 }
  }
]

/** The sample league's address is `/league/<code>`; the code follows the same rules as a real one. */
export const SAMPLE_LEAGUE = {
  code: "testteam22",
  name: "Sample League",
  ownerLogin: "sample-verified"
} as const
