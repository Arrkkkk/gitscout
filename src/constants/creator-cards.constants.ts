import type { Position, StatKey, TitleRef } from "@/types/player.types"

/**
 * Creators honored on `/hall-of-fame` and across their profile/showcase cards.
 * Keys are lowercase CSS-safe identifiers mapped case-insensitively from GitHub logins.
 */
export const CREATOR_IDS = [
  "josevalim",
  "torvalds",
  "yyx990803",
  "rich-harris",
  "gvanrossum",
  "robpike",
  "tannerlinsley",
  "shadcn",
  "taylorotwell",
  "tiangolo",
  "bagder",
  "nzakas",
  "adamwathan",
  "mitchellh",
  "mjackson",
  "fchollet",
  "antirez",
  "ryanflorence",
  "evanw",
  "ahejlsberg",
  "ry",
  "jarred-sumner",
  "rauchg",
  "brendaneich",
  "dhh",
  "tj",
  "gaearon",
  "matz",
  "graydon",
  "lattner",
  "rlerdorf",
  "jordwalke",
  "jeresig",
  "andrewrk",
  "shykes",
  "vjeux",
  "sokra",
  "antfu",
  "ggerganov",
  "bcherny"
] as const

export type CreatorId = (typeof CREATOR_IDS)[number]

/** Single color palette shared by CSS card themes and Satori OG/badge images. */
type CreatorTheme = {
  frame: readonly [string, string]
  face: readonly [string, string]
  frameGradient: string
  ink: string
  muted: string
  accent: string
  line: string
}

export type CreatorCardSpec = {
  id: CreatorId
  /** Exact GitHub login (preserves upstream casing for profile URLs). */
  login: string
  name: string
  /** Numeric GitHub account id used to build reliable avatar URLs when fallback data is needed. */
  githubId: number
  /** Short proper-noun project badge on the top-right chip; never translated. */
  chip: string
  /** Proper-noun work title embedded inside localized creator honor lines; never translated. */
  work: string
  /** Fallback sample metadata used only when a creator is not yet cached in the live database. */
  position: Position
  ovr: number
  title: TitleRef
  stats: Record<StatKey, number>
  theme: CreatorTheme
}

const DARK_FACE_INK = "#f8f6fc"
const DARK_FACE_MUTED = "rgba(248, 246, 252, 0.72)"

export const CREATOR_CARD_BY_ID = {
  josevalim: {
    id: "josevalim",
    login: "josevalim",
    name: "José Valim",
    githubId: 9582,
    chip: "Elixir",
    work: "Elixir",
    position: "Backend",
    ovr: 94,
    title: { stat: "exp", rarity: "icon", variant: 0 },
    stats: { act: 92, imp: 96, com: 91, rep: 97, con: 89, exp: 98 },
    theme: {
      frame: ["#e9d5ff", "#6e2e9e"],
      face: ["#24103c", "#070312"],
      frameGradient:
        "linear-gradient(135deg, #f3e4ff, #a855f7 28%, #f6dc8c 52%, #6e2e9e 76%, #e9d5ff)",
      ink: DARK_FACE_INK,
      muted: DARK_FACE_MUTED,
      accent: "#e0b8ff",
      line: "#c084fc"
    }
  },
  torvalds: {
    id: "torvalds",
    login: "torvalds",
    name: "Linus Torvalds",
    githubId: 1024025,
    chip: "Linux & Git",
    work: "Linux & Git",
    position: "Systems",
    ovr: 97,
    title: { stat: "exp", rarity: "icon", variant: 1 },
    stats: { act: 99, imp: 99, com: 90, rep: 99, con: 98, exp: 99 },
    theme: {
      frame: ["#fed7aa", "#dc2626"],
      face: ["#1a1b22", "#050608"],
      frameGradient:
        "linear-gradient(135deg, #fde68a, #f05032 28%, #f8fafc 50%, #ea580c 74%, #fed7aa)",
      ink: DARK_FACE_INK,
      muted: DARK_FACE_MUTED,
      accent: "#ff7a59",
      line: "#f05032"
    }
  },
  yyx990803: {
    id: "yyx990803",
    login: "yyx990803",
    name: "Evan You",
    githubId: 499550,
    chip: "Vue & Vite",
    work: "Vue & Vite",
    position: "Frontend",
    ovr: 95,
    title: { stat: "rep", rarity: "icon", variant: 0 },
    stats: { act: 93, imp: 97, com: 95, rep: 98, con: 91, exp: 96 },
    theme: {
      frame: ["#a7f3d0", "#0f766e"],
      face: ["#0c2620", "#040d0c"],
      frameGradient:
        "linear-gradient(135deg, #d1fae5, #41b883 28%, #fde047 52%, #35495e 78%, #a7f3d0)",
      ink: DARK_FACE_INK,
      muted: DARK_FACE_MUTED,
      accent: "#4ade80",
      line: "#41b883"
    }
  },
  "rich-harris": {
    id: "rich-harris",
    login: "Rich-Harris",
    name: "Rich Harris",
    githubId: 1162160,
    chip: "Svelte",
    work: "Svelte",
    position: "Frontend",
    ovr: 93,
    title: { stat: "imp", rarity: "icon", variant: 0 },
    stats: { act: 90, imp: 95, com: 91, rep: 96, con: 88, exp: 95 },
    theme: {
      frame: ["#fed7aa", "#c2410c"],
      face: ["#2b130b", "#0a0403"],
      frameGradient:
        "linear-gradient(135deg, #ffedd5, #ff3e00 30%, #fbbf24 54%, #9a3412 78%, #fed7aa)",
      ink: DARK_FACE_INK,
      muted: DARK_FACE_MUTED,
      accent: "#ff7744",
      line: "#ff3e00"
    }
  },
  gvanrossum: {
    id: "gvanrossum",
    login: "gvanrossum",
    name: "Guido van Rossum",
    githubId: 2894642,
    chip: "Python",
    work: "Python",
    position: "Systems",
    ovr: 94,
    title: { stat: "exp", rarity: "icon", variant: 0 },
    stats: { act: 88, imp: 98, com: 90, rep: 99, con: 87, exp: 99 },
    theme: {
      frame: ["#fef08a", "#1d4ed8"],
      face: ["#11223d", "#050a14"],
      frameGradient:
        "linear-gradient(135deg, #bae6fd, #387eb8 26%, #ffd343 52%, #1e40af 78%, #fef08a)",
      ink: DARK_FACE_INK,
      muted: DARK_FACE_MUTED,
      accent: "#ffd343",
      line: "#60a5fa"
    }
  },
  robpike: {
    id: "robpike",
    login: "robpike",
    name: "Rob Pike",
    githubId: 4324516,
    chip: "Go",
    work: "Go & UTF-8",
    position: "Systems",
    ovr: 94,
    title: { stat: "exp", rarity: "icon", variant: 1 },
    stats: { act: 88, imp: 98, com: 91, rep: 99, con: 87, exp: 99 },
    theme: {
      frame: ["#a5f3fc", "#0e7490"],
      face: ["#0b2430", "#030a0f"],
      frameGradient:
        "linear-gradient(135deg, #cffafe, #00add8 28%, #f0f9ff 52%, #155e75 78%, #a5f3fc)",
      ink: DARK_FACE_INK,
      muted: DARK_FACE_MUTED,
      accent: "#22d3ee",
      line: "#06b6d4"
    }
  },
  tannerlinsley: {
    id: "tannerlinsley",
    login: "tannerlinsley",
    name: "Tanner Linsley",
    githubId: 5580297,
    chip: "TanStack",
    work: "TanStack",
    position: "Frontend",
    ovr: 89,
    title: { stat: "exp", rarity: "gold", variant: 0 },
    stats: { act: 89, imp: 89, com: 89, rep: 89, con: 89, exp: 89 },
    theme: {
      frame: ["#fde9b8", "#a8741c"],
      face: ["#231a0b", "#080603"],
      frameGradient:
        "linear-gradient(135deg, #fde9b8, #e0a43a 28%, #fff4d6 52%, #a8741c 76%, #fde9b8)",
      ink: DARK_FACE_INK,
      muted: DARK_FACE_MUTED,
      accent: "#f5c46b",
      line: "#e0a43a"
    }
  },
  shadcn: {
    id: "shadcn",
    login: "shadcn",
    name: "shadcn",
    githubId: 124599,
    chip: "shadcn/ui",
    work: "shadcn/ui",
    position: "Frontend",
    ovr: 90,
    title: { stat: "exp", rarity: "icon", variant: 0 },
    stats: { act: 90, imp: 90, com: 90, rep: 90, con: 90, exp: 90 },
    theme: {
      frame: ["#fafafa", "#52525b"],
      face: ["#1c1c1f", "#060607"],
      frameGradient:
        "linear-gradient(135deg, #fafafa, #a1a1aa 28%, #e4e4e7 52%, #52525b 76%, #fafafa)",
      ink: DARK_FACE_INK,
      muted: DARK_FACE_MUTED,
      accent: "#f4f4f5",
      line: "#a1a1aa"
    }
  },
  taylorotwell: {
    id: "taylorotwell",
    login: "taylorotwell",
    name: "Taylor Otwell",
    githubId: 463230,
    chip: "Laravel",
    work: "Laravel",
    position: "Backend",
    ovr: 93,
    title: { stat: "exp", rarity: "icon", variant: 0 },
    stats: { act: 93, imp: 93, com: 93, rep: 93, con: 93, exp: 93 },
    theme: {
      frame: ["#fecaca", "#b91c1c"],
      face: ["#2a0f0d", "#0a0403"],
      frameGradient:
        "linear-gradient(135deg, #fecaca, #ff2d20 28%, #fde68a 52%, #b91c1c 76%, #fecaca)",
      ink: DARK_FACE_INK,
      muted: DARK_FACE_MUTED,
      accent: "#ff6b5f",
      line: "#ff2d20"
    }
  },
  tiangolo: {
    id: "tiangolo",
    login: "tiangolo",
    name: "Sebastián Ramírez",
    githubId: 1326112,
    chip: "FastAPI",
    work: "FastAPI",
    position: "Backend",
    ovr: 91,
    title: { stat: "exp", rarity: "icon", variant: 0 },
    stats: { act: 91, imp: 91, com: 91, rep: 91, con: 91, exp: 91 },
    theme: {
      frame: ["#99f6e4", "#0f766e"],
      face: ["#0b2421", "#030b0a"],
      frameGradient:
        "linear-gradient(135deg, #99f6e4, #009688 28%, #f0fdfa 52%, #0f766e 76%, #99f6e4)",
      ink: DARK_FACE_INK,
      muted: DARK_FACE_MUTED,
      accent: "#2dd4bf",
      line: "#009688"
    }
  },
  bagder: {
    id: "bagder",
    login: "bagder",
    name: "Daniel Stenberg",
    githubId: 177011,
    chip: "curl",
    work: "curl",
    position: "Systems",
    ovr: 90,
    title: { stat: "exp", rarity: "icon", variant: 0 },
    stats: { act: 90, imp: 90, com: 90, rep: 90, con: 90, exp: 90 },
    theme: {
      frame: ["#bae6fd", "#073551"],
      face: ["#0b1d2b", "#03080d"],
      frameGradient:
        "linear-gradient(135deg, #bae6fd, #0e7490 28%, #e0f2fe 52%, #073551 76%, #bae6fd)",
      ink: DARK_FACE_INK,
      muted: DARK_FACE_MUTED,
      accent: "#38bdf8",
      line: "#0e7490"
    }
  },
  nzakas: {
    id: "nzakas",
    login: "nzakas",
    name: "Nicholas C. Zakas",
    githubId: 38546,
    chip: "ESLint",
    work: "ESLint",
    position: "Frontend",
    ovr: 87,
    title: { stat: "exp", rarity: "gold", variant: 0 },
    stats: { act: 87, imp: 87, com: 87, rep: 87, con: 87, exp: 87 },
    theme: {
      frame: ["#ddd6fe", "#4b32c3"],
      face: ["#191233", "#06040f"],
      frameGradient:
        "linear-gradient(135deg, #ddd6fe, #4b32c3 28%, #f5f3ff 52%, #4b32c3 76%, #ddd6fe)",
      ink: DARK_FACE_INK,
      muted: DARK_FACE_MUTED,
      accent: "#a78bfa",
      line: "#4b32c3"
    }
  },
  adamwathan: {
    id: "adamwathan",
    login: "adamwathan",
    name: "Adam Wathan",
    githubId: 4323180,
    chip: "Tailwind CSS",
    work: "Tailwind CSS",
    position: "Frontend",
    ovr: 87,
    title: { stat: "exp", rarity: "gold", variant: 0 },
    stats: { act: 87, imp: 87, com: 87, rep: 87, con: 87, exp: 87 },
    theme: {
      frame: ["#a5f3fc", "#0e7490"],
      face: ["#0a2230", "#030a0f"],
      frameGradient:
        "linear-gradient(135deg, #a5f3fc, #06b6d4 28%, #ecfeff 52%, #0e7490 76%, #a5f3fc)",
      ink: DARK_FACE_INK,
      muted: DARK_FACE_MUTED,
      accent: "#38bdf8",
      line: "#06b6d4"
    }
  },
  mitchellh: {
    id: "mitchellh",
    login: "mitchellh",
    name: "Mitchell Hashimoto",
    githubId: 1299,
    chip: "Ghostty",
    work: "Ghostty",
    position: "Systems",
    ovr: 95,
    title: { stat: "exp", rarity: "icon", variant: 0 },
    stats: { act: 95, imp: 95, com: 95, rep: 95, con: 95, exp: 95 },
    theme: {
      frame: ["#c7d2fe", "#3730a3"],
      face: ["#121633", "#04050f"],
      frameGradient:
        "linear-gradient(135deg, #c7d2fe, #3551f3 28%, #eef2ff 52%, #3730a3 76%, #c7d2fe)",
      ink: DARK_FACE_INK,
      muted: DARK_FACE_MUTED,
      accent: "#7c8cff",
      line: "#3551f3"
    }
  },
  mjackson: {
    id: "mjackson",
    login: "mjackson",
    name: "Michael Jackson",
    githubId: 92839,
    chip: "Remix",
    work: "React Router & Remix",
    position: "Full Stack",
    ovr: 86,
    title: { stat: "exp", rarity: "gold", variant: 0 },
    stats: { act: 86, imp: 86, com: 86, rep: 86, con: 86, exp: 86 },
    theme: {
      frame: ["#bfdbfe", "#1d4ed8"],
      face: ["#0d1a30", "#03070f"],
      frameGradient:
        "linear-gradient(135deg, #bfdbfe, #3992ff 28%, #fecc1b 52%, #1d4ed8 76%, #bfdbfe)",
      ink: DARK_FACE_INK,
      muted: DARK_FACE_MUTED,
      accent: "#60a5fa",
      line: "#3992ff"
    }
  },
  fchollet: {
    id: "fchollet",
    login: "fchollet",
    name: "François Chollet",
    githubId: 710255,
    chip: "Keras",
    work: "Keras",
    position: "Data",
    ovr: 87,
    title: { stat: "exp", rarity: "gold", variant: 0 },
    stats: { act: 87, imp: 87, com: 87, rep: 87, con: 87, exp: 87 },
    theme: {
      frame: ["#fecdd3", "#9f1239"],
      face: ["#2a0a0e", "#0a0304"],
      frameGradient:
        "linear-gradient(135deg, #fecdd3, #d00000 28%, #ffe4e6 52%, #9f1239 76%, #fecdd3)",
      ink: DARK_FACE_INK,
      muted: DARK_FACE_MUTED,
      accent: "#ff6b6b",
      line: "#d00000"
    }
  },
  antirez: {
    id: "antirez",
    login: "antirez",
    name: "Salvatore Sanfilippo",
    githubId: 65632,
    chip: "Redis",
    work: "Redis",
    position: "Backend",
    ovr: 85,
    title: { stat: "exp", rarity: "gold", variant: 0 },
    stats: { act: 85, imp: 85, com: 85, rep: 85, con: 85, exp: 85 },
    theme: {
      frame: ["#fed7d2", "#b42318"],
      face: ["#26100e", "#090404"],
      frameGradient:
        "linear-gradient(135deg, #fed7d2, #ff4438 28%, #fff1ef 52%, #b42318 76%, #fed7d2)",
      ink: DARK_FACE_INK,
      muted: DARK_FACE_MUTED,
      accent: "#ff7a6e",
      line: "#ff4438"
    }
  },
  ryanflorence: {
    id: "ryanflorence",
    login: "ryanflorence",
    name: "Ryan Florence",
    githubId: 100200,
    chip: "React Router",
    work: "React Router & Remix",
    position: "Full Stack",
    ovr: 84,
    title: { stat: "exp", rarity: "gold", variant: 0 },
    stats: { act: 84, imp: 84, com: 84, rep: 84, con: 84, exp: 84 },
    theme: {
      frame: ["#fecaca", "#991b1b"],
      face: ["#2a0d10", "#0a0304"],
      frameGradient:
        "linear-gradient(135deg, #fecaca, #ca4245 28%, #fde68a 52%, #991b1b 76%, #fecaca)",
      ink: DARK_FACE_INK,
      muted: DARK_FACE_MUTED,
      accent: "#f87171",
      line: "#ca4245"
    }
  },
  evanw: {
    id: "evanw",
    login: "evanw",
    name: "Evan Wallace",
    githubId: 406394,
    chip: "esbuild",
    work: "esbuild",
    position: "Systems",
    ovr: 82,
    title: { stat: "exp", rarity: "gold", variant: 0 },
    stats: { act: 82, imp: 82, com: 82, rep: 82, con: 82, exp: 82 },
    theme: {
      frame: ["#fef08a", "#a16207"],
      face: ["#262009", "#090802"],
      frameGradient:
        "linear-gradient(135deg, #fef08a, #ffcf00 28%, #fffbe6 52%, #a16207 76%, #fef08a)",
      ink: DARK_FACE_INK,
      muted: DARK_FACE_MUTED,
      accent: "#ffd84d",
      line: "#ffcf00"
    }
  },
  ahejlsberg: {
    id: "ahejlsberg",
    login: "ahejlsberg",
    name: "Anders Hejlsberg",
    githubId: 4226954,
    chip: "TypeScript",
    work: "TypeScript",
    position: "Full Stack",
    ovr: 86,
    title: { stat: "exp", rarity: "gold", variant: 0 },
    stats: { act: 86, imp: 86, com: 86, rep: 86, con: 86, exp: 86 },
    theme: {
      frame: ["#bfdbfe", "#1e40af"],
      face: ["#0c1a33", "#03070f"],
      frameGradient:
        "linear-gradient(135deg, #bfdbfe, #3178c6 28%, #eff6ff 52%, #1e40af 76%, #bfdbfe)",
      ink: DARK_FACE_INK,
      muted: DARK_FACE_MUTED,
      accent: "#60a5fa",
      line: "#3178c6"
    }
  },
  ry: {
    id: "ry",
    login: "ry",
    name: "Ryan Dahl",
    githubId: 80,
    chip: "Node.js",
    work: "Node.js & Deno",
    position: "Frontend",
    ovr: 90,
    title: { stat: "exp", rarity: "icon", variant: 0 },
    stats: { act: 90, imp: 90, com: 90, rep: 90, con: 90, exp: 90 },
    theme: {
      frame: ["#bbf7d0", "#166534"],
      face: ["#0d2214", "#030a05"],
      frameGradient:
        "linear-gradient(135deg, #bbf7d0, #5fa04e 28%, #f0fdf4 52%, #166534 76%, #bbf7d0)",
      ink: DARK_FACE_INK,
      muted: DARK_FACE_MUTED,
      accent: "#86efac",
      line: "#5fa04e"
    }
  },
  "jarred-sumner": {
    id: "jarred-sumner",
    login: "Jarred-Sumner",
    name: "Jarred Sumner",
    githubId: 709451,
    chip: "Bun",
    work: "Bun",
    position: "Systems",
    ovr: 91,
    title: { stat: "exp", rarity: "icon", variant: 0 },
    stats: { act: 91, imp: 91, com: 91, rep: 91, con: 91, exp: 91 },
    theme: {
      frame: ["#fbf0df", "#be185d"],
      face: ["#2a1820", "#0b0608"],
      frameGradient:
        "linear-gradient(135deg, #fbf0df, #f472b6 28%, #fff7ed 52%, #be185d 76%, #fbf0df)",
      ink: DARK_FACE_INK,
      muted: DARK_FACE_MUTED,
      accent: "#fbe3c4",
      line: "#f472b6"
    }
  },
  rauchg: {
    id: "rauchg",
    login: "rauchg",
    name: "Guillermo Rauch",
    githubId: 13041,
    chip: "Next.js",
    work: "Next.js",
    position: "Frontend",
    ovr: 83,
    title: { stat: "exp", rarity: "gold", variant: 0 },
    stats: { act: 83, imp: 83, com: 83, rep: 83, con: 83, exp: 83 },
    theme: {
      frame: ["#f3f4f6", "#4b5563"],
      face: ["#151821", "#05060a"],
      frameGradient:
        "linear-gradient(135deg, #f3f4f6, #9ca3af 28%, #ffffff 52%, #4b5563 76%, #f3f4f6)",
      ink: DARK_FACE_INK,
      muted: DARK_FACE_MUTED,
      accent: "#e5e7eb",
      line: "#9ca3af"
    }
  },
  brendaneich: {
    id: "brendaneich",
    login: "BrendanEich",
    name: "Brendan Eich",
    githubId: 313317,
    chip: "JavaScript",
    work: "JavaScript",
    position: "Frontend",
    ovr: 57,
    title: { stat: "exp", rarity: "bronze", variant: 0 },
    stats: { act: 57, imp: 57, com: 57, rep: 57, con: 57, exp: 57 },
    theme: {
      frame: ["#fef9c3", "#a16207"],
      face: ["#26230a", "#090802"],
      frameGradient:
        "linear-gradient(135deg, #fef9c3, #f7df1e 28%, #fffbe6 52%, #a16207 76%, #fef9c3)",
      ink: DARK_FACE_INK,
      muted: DARK_FACE_MUTED,
      accent: "#fde047",
      line: "#f7df1e"
    }
  },
  dhh: {
    id: "dhh",
    login: "dhh",
    name: "David Heinemeier Hansson",
    githubId: 2741,
    chip: "Rails",
    work: "Rails",
    position: "Backend",
    ovr: 91,
    title: { stat: "exp", rarity: "icon", variant: 0 },
    stats: { act: 91, imp: 91, com: 91, rep: 91, con: 91, exp: 91 },
    theme: {
      frame: ["#fecaca", "#991b1b"],
      face: ["#2a0b0b", "#0a0303"],
      frameGradient:
        "linear-gradient(135deg, #fecaca, #d30001 28%, #fff1f2 52%, #991b1b 76%, #fecaca)",
      ink: DARK_FACE_INK,
      muted: DARK_FACE_MUTED,
      accent: "#ff5a5f",
      line: "#d30001"
    }
  },
  tj: {
    id: "tj",
    login: "tj",
    name: "TJ Holowaychuk",
    githubId: 25254,
    chip: "Express",
    work: "Express",
    position: "Backend",
    ovr: 79,
    title: { stat: "exp", rarity: "gold", variant: 0 },
    stats: { act: 79, imp: 79, com: 79, rep: 79, con: 79, exp: 79 },
    theme: {
      frame: ["#f3f4f6", "#4b5563"],
      face: ["#16181d", "#050608"],
      frameGradient:
        "linear-gradient(135deg, #f3f4f6, #9ca3af 28%, #ffffff 52%, #4b5563 76%, #f3f4f6)",
      ink: DARK_FACE_INK,
      muted: DARK_FACE_MUTED,
      accent: "#e5e7eb",
      line: "#9ca3af"
    }
  },
  gaearon: {
    id: "gaearon",
    login: "gaearon",
    name: "Dan Abramov",
    githubId: 810438,
    chip: "Redux",
    work: "Redux",
    position: "Frontend",
    ovr: 90,
    title: { stat: "exp", rarity: "icon", variant: 0 },
    stats: { act: 90, imp: 90, com: 90, rep: 90, con: 90, exp: 90 },
    theme: {
      frame: ["#e9d5ff", "#5b21b6"],
      face: ["#1d1430", "#07040d"],
      frameGradient:
        "linear-gradient(135deg, #e9d5ff, #764abc 28%, #f5f3ff 52%, #5b21b6 76%, #e9d5ff)",
      ink: DARK_FACE_INK,
      muted: DARK_FACE_MUTED,
      accent: "#b794f4",
      line: "#764abc"
    }
  },
  matz: {
    id: "matz",
    login: "matz",
    name: "Yukihiro Matsumoto",
    githubId: 30733,
    chip: "Ruby",
    work: "Ruby",
    position: "Backend",
    ovr: 87,
    title: { stat: "exp", rarity: "gold", variant: 0 },
    stats: { act: 87, imp: 87, com: 87, rep: 87, con: 87, exp: 87 },
    theme: {
      frame: ["#fecaca", "#9b1c1c"],
      face: ["#2a0c0b", "#0a0303"],
      frameGradient:
        "linear-gradient(135deg, #fecaca, #cc342d 28%, #fff5f5 52%, #9b1c1c 76%, #fecaca)",
      ink: DARK_FACE_INK,
      muted: DARK_FACE_MUTED,
      accent: "#f87171",
      line: "#cc342d"
    }
  },
  graydon: {
    id: "graydon",
    login: "graydon",
    name: "Graydon Hoare",
    githubId: 14097,
    chip: "Rust",
    work: "Rust",
    position: "Systems",
    ovr: 86,
    title: { stat: "exp", rarity: "gold", variant: 0 },
    stats: { act: 86, imp: 86, com: 86, rep: 86, con: 86, exp: 86 },
    theme: {
      frame: ["#fed7aa", "#9a3412"],
      face: ["#28160d", "#0a0503"],
      frameGradient:
        "linear-gradient(135deg, #fed7aa, #ce422b 28%, #fff7ed 52%, #9a3412 76%, #fed7aa)",
      ink: DARK_FACE_INK,
      muted: DARK_FACE_MUTED,
      accent: "#f4a56a",
      line: "#ce422b"
    }
  },
  lattner: {
    id: "lattner",
    login: "lattner",
    name: "Chris Lattner",
    githubId: 15152540,
    chip: "Swift & LLVM",
    work: "Swift & LLVM",
    position: "Systems",
    ovr: 87,
    title: { stat: "exp", rarity: "gold", variant: 0 },
    stats: { act: 87, imp: 87, com: 87, rep: 87, con: 87, exp: 87 },
    theme: {
      frame: ["#fed7cc", "#c2410c"],
      face: ["#2a120c", "#0a0403"],
      frameGradient:
        "linear-gradient(135deg, #fed7cc, #f05138 28%, #fff4ef 52%, #c2410c 76%, #fed7cc)",
      ink: DARK_FACE_INK,
      muted: DARK_FACE_MUTED,
      accent: "#ff8a65",
      line: "#f05138"
    }
  },
  rlerdorf: {
    id: "rlerdorf",
    login: "rlerdorf",
    name: "Rasmus Lerdorf",
    githubId: 54641,
    chip: "PHP",
    work: "PHP",
    position: "Backend",
    ovr: 86,
    title: { stat: "exp", rarity: "gold", variant: 0 },
    stats: { act: 86, imp: 86, com: 86, rep: 86, con: 86, exp: 86 },
    theme: {
      frame: ["#e0e7ff", "#4f46a5"],
      face: ["#17172b", "#05050d"],
      frameGradient:
        "linear-gradient(135deg, #e0e7ff, #777bb4 28%, #eef2ff 52%, #4f46a5 76%, #e0e7ff)",
      ink: DARK_FACE_INK,
      muted: DARK_FACE_MUTED,
      accent: "#a5a8e6",
      line: "#777bb4"
    }
  },
  jordwalke: {
    id: "jordwalke",
    login: "jordwalke",
    name: "Jordan Walke",
    githubId: 977348,
    chip: "React",
    work: "React",
    position: "Frontend",
    ovr: 74,
    title: { stat: "exp", rarity: "silver", variant: 0 },
    stats: { act: 74, imp: 74, com: 74, rep: 74, con: 74, exp: 74 },
    theme: {
      frame: ["#cffafe", "#0e7490"],
      face: ["#0a2129", "#03090c"],
      frameGradient:
        "linear-gradient(135deg, #cffafe, #61dafb 28%, #ecfeff 52%, #0e7490 76%, #cffafe)",
      ink: DARK_FACE_INK,
      muted: DARK_FACE_MUTED,
      accent: "#7ee3fb",
      line: "#61dafb"
    }
  },
  jeresig: {
    id: "jeresig",
    login: "jeresig",
    name: "John Resig",
    githubId: 1615,
    chip: "jQuery",
    work: "jQuery",
    position: "Frontend",
    ovr: 89,
    title: { stat: "exp", rarity: "gold", variant: 0 },
    stats: { act: 89, imp: 89, com: 89, rep: 89, con: 89, exp: 89 },
    theme: {
      frame: ["#bfdbfe", "#075985"],
      face: ["#0a1a2b", "#03070d"],
      frameGradient:
        "linear-gradient(135deg, #bfdbfe, #0769ad 28%, #e0f2fe 52%, #075985 76%, #bfdbfe)",
      ink: DARK_FACE_INK,
      muted: DARK_FACE_MUTED,
      accent: "#60a5e8",
      line: "#0769ad"
    }
  },
  andrewrk: {
    id: "andrewrk",
    login: "andrewrk",
    name: "Andrew Kelley",
    githubId: 106511,
    chip: "Zig",
    work: "Zig",
    position: "Systems",
    ovr: 85,
    title: { stat: "exp", rarity: "gold", variant: 0 },
    stats: { act: 85, imp: 85, com: 85, rep: 85, con: 85, exp: 85 },
    theme: {
      frame: ["#fde9b8", "#b45309"],
      face: ["#271c0a", "#0a0703"],
      frameGradient:
        "linear-gradient(135deg, #fde9b8, #f7a41d 28%, #fffbeb 52%, #b45309 76%, #fde9b8)",
      ink: DARK_FACE_INK,
      muted: DARK_FACE_MUTED,
      accent: "#fbbf5a",
      line: "#f7a41d"
    }
  },
  shykes: {
    id: "shykes",
    login: "shykes",
    name: "Solomon Hykes",
    githubId: 29565,
    chip: "Docker",
    work: "Docker",
    position: "DevOps",
    ovr: 85,
    title: { stat: "exp", rarity: "gold", variant: 0 },
    stats: { act: 85, imp: 85, com: 85, rep: 85, con: 85, exp: 85 },
    theme: {
      frame: ["#bae6fd", "#0369a1"],
      face: ["#0a1c2c", "#03080d"],
      frameGradient:
        "linear-gradient(135deg, #bae6fd, #2496ed 28%, #f0f9ff 52%, #0369a1 76%, #bae6fd)",
      ink: DARK_FACE_INK,
      muted: DARK_FACE_MUTED,
      accent: "#5fb4f5",
      line: "#2496ed"
    }
  },
  vjeux: {
    id: "vjeux",
    login: "vjeux",
    name: "Christopher Chedeau",
    githubId: 197597,
    chip: "Prettier",
    work: "Prettier",
    position: "Frontend",
    ovr: 87,
    title: { stat: "exp", rarity: "gold", variant: 0 },
    stats: { act: 87, imp: 87, com: 87, rep: 87, con: 87, exp: 87 },
    theme: {
      frame: ["#fde9b8", "#b7791f"],
      face: ["#26200f", "#090703"],
      frameGradient:
        "linear-gradient(135deg, #fde9b8, #f7b93e 28%, #fff8eb 52%, #b7791f 76%, #fde9b8)",
      ink: DARK_FACE_INK,
      muted: DARK_FACE_MUTED,
      accent: "#f7c873",
      line: "#f7b93e"
    }
  },
  sokra: {
    id: "sokra",
    login: "sokra",
    name: "Tobias Koppers",
    githubId: 1365881,
    chip: "webpack",
    work: "webpack",
    position: "Frontend",
    ovr: 92,
    title: { stat: "exp", rarity: "icon", variant: 0 },
    stats: { act: 92, imp: 92, com: 92, rep: 92, con: 92, exp: 92 },
    theme: {
      frame: ["#c8ecfc", "#0b5394"],
      face: ["#0b1b2b", "#03070d"],
      frameGradient:
        "linear-gradient(135deg, #c8ecfc, #1c78c0 28%, #eff9ff 52%, #0b5394 76%, #c8ecfc)",
      ink: DARK_FACE_INK,
      muted: DARK_FACE_MUTED,
      accent: "#8dd6f9",
      line: "#1c78c0"
    }
  },
  antfu: {
    id: "antfu",
    login: "antfu",
    name: "Anthony Fu",
    githubId: 11247099,
    chip: "Vitest",
    work: "Vitest",
    position: "Frontend",
    ovr: 92,
    title: { stat: "exp", rarity: "icon", variant: 0 },
    stats: { act: 92, imp: 92, com: 92, rep: 92, con: 92, exp: 92 },
    theme: {
      frame: ["#d9f99d", "#4d7c0f"],
      face: ["#15200a", "#050803"],
      frameGradient:
        "linear-gradient(135deg, #d9f99d, #6e9f18 28%, #f7fee7 52%, #4d7c0f 76%, #d9f99d)",
      ink: DARK_FACE_INK,
      muted: DARK_FACE_MUTED,
      accent: "#a5d65a",
      line: "#6e9f18"
    }
  },
  ggerganov: {
    id: "ggerganov",
    login: "ggerganov",
    name: "Georgi Gerganov",
    githubId: 1991296,
    chip: "llama.cpp",
    work: "llama.cpp",
    position: "Systems",
    ovr: 91,
    title: { stat: "exp", rarity: "icon", variant: 0 },
    stats: { act: 91, imp: 91, com: 91, rep: 91, con: 91, exp: 91 },
    theme: {
      frame: ["#f5e6cf", "#7c5326"],
      face: ["#211a12", "#080604"],
      frameGradient:
        "linear-gradient(135deg, #f5e6cf, #c08a4a 28%, #fffaf2 52%, #7c5326 76%, #f5e6cf)",
      ink: DARK_FACE_INK,
      muted: DARK_FACE_MUTED,
      accent: "#f3d9b1",
      line: "#c08a4a"
    }
  },
  bcherny: {
    id: "bcherny",
    login: "bcherny",
    name: "Boris Cherny",
    githubId: 1761758,
    chip: "Claude Code",
    work: "Claude Code",
    position: "Frontend",
    ovr: 82,
    title: { stat: "exp", rarity: "icon", variant: 0 },
    stats: { act: 82, imp: 82, com: 82, rep: 82, con: 82, exp: 82 },
    theme: {
      frame: ["#f6d3c4", "#9a4a2f"],
      face: ["#24140e", "#090504"],
      frameGradient:
        "linear-gradient(135deg, #f6d3c4, #d97757 28%, #fff4ef 52%, #9a4a2f 76%, #f6d3c4)",
      ink: DARK_FACE_INK,
      muted: DARK_FACE_MUTED,
      accent: "#e8a183",
      line: "#d97757"
    }
  }
} as const satisfies Record<CreatorId, CreatorCardSpec>

/** Sorted by technology name: visitors look for "the Vue card" more often than for a person's name. */
export const CREATOR_CARDS: readonly CreatorCardSpec[] = CREATOR_IDS.map(
  (id) => CREATOR_CARD_BY_ID[id]
).sort((a, b) => a.chip.localeCompare(b.chip, "en", { sensitivity: "base" }))

export const CREATOR_LOGINS: readonly string[] = CREATOR_CARDS.map((card) => card.login)

// `getPlayersByLogin` accepts at most 10 logins per call.
const LOGIN_BATCH_SIZE = 10

/** Creator logins split into batches the players-by-login server function accepts. */
export const CREATOR_LOGIN_BATCHES: readonly (readonly string[])[] = Array.from(
  { length: Math.ceil(CREATOR_LOGINS.length / LOGIN_BATCH_SIZE) },
  (_, index) => CREATOR_LOGINS.slice(index * LOGIN_BATCH_SIZE, (index + 1) * LOGIN_BATCH_SIZE)
)
