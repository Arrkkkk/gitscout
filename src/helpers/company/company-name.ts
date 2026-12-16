import type { ProfileCompany } from "@/types/league.types"
import { COMPANY_ALIASES, COMPANY_DISPLAY_NAMES } from "@/constants/company-aliases.constants"

/**
 * A company as one league: the address part, the name shown and, when the field mentions one, the GitHub
 * account it links to.
 */
export type CompanyName = { slug: string; label: string; org: string | null }

/** Not an employer: schools, working alone and filler answers never form a league. */
const NOT_A_COMPANY =
  /universit|üniversite|college|school|student|öğrenci|freelanc|self[\s-]?employ|^self$|^myself$|consultant|working for|^none$|^n\/?a$|^-+$|\bnda\b|^yes\b|^home$|personal|open source/i

/** The first `@org` mentioned: GitHub turns these into links, so it is the most deliberate answer. */
const HANDLE = /(?:^|[\s(])@([a-z0-9][\w.-]*)/i

/** Several employers or a role after the name: only the first part counts. */
const SEPARATOR = /\s*(?:[,|·/;&]|\s-\s|\s\.\s)\s*/

const TRAILING_WORDS =
  /\s+(?:group|tech|technology|technologies|inc|corp|corporation|llc|ltd|limited|gmbh|co|company|a\.?\s?ş|as)\.?$/i

const DOMAIN_END = /\.(?:com\.tr|com|io|net|org|dev|co|ai|app)$/i

const TURKISH: Record<string, string> = {
  ı: "i",
  İ: "i",
  ş: "s",
  Ş: "s",
  ğ: "g",
  Ğ: "g",
  ü: "u",
  Ü: "u",
  ö: "o",
  Ö: "o",
  ç: "c",
  Ç: "c"
}

const fromUrl = (text: string): string | null => {
  try {
    const url = new URL(text)
    // A page on a site (github.com/someone) names the site, not the employer.
    if (url.pathname.replace(/\/+$/, "") !== "") return null
    return url.hostname.replace(/^www\./, "")
  } catch {
    // Not a URL after all: nothing usable in it.
    return null
  }
}

/** Removes words and endings that don't tell companies apart, keeping the original casing. */
function clean(text: string): string {
  let name = text
    .replace(/\(.*?\)/g, " ")
    .replace(/[^\p{L}\p{N}\s.-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
  name = name.replace(DOMAIN_END, "")
  let previous = ""
  while (previous !== name) {
    previous = name
    name = name.replace(TRAILING_WORDS, "").replace(/[\s.-]+$/, "")
  }
  return name
}

/**
 * The company a GitHub profile's "company" field names, or null when it names none. Different spellings of one
 * employer (`@trendyol`, `Trendyol Group`, `Trendyol Tech`, `trendyol.com`) share a slug.
 */
export function companyName(raw: string | null | undefined): CompanyName | null {
  const text = raw?.trim() ?? ""
  if (text === "" || NOT_A_COMPANY.test(text)) return null
  const handle = HANDLE.exec(text)?.[1]
  // A link is read whole, before its slashes could pass for separators.
  const candidate = /^https?:\/\//i.test(text)
    ? fromUrl(text.split(/\s/)[0] ?? "")
    : (handle ?? text.split(SEPARATOR)[0] ?? "")
  if (!candidate) return null
  const label = clean(candidate)
  const slug = label
    .replace(/[ıİşŞğĞüÜöÖçÇ]/g, (letter) => TURKISH[letter] ?? letter)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
  if (slug.length < 2 || slug.length > 40 || label.length > 40) return null
  const org = handle && candidate === handle ? handle : null
  const canonical = COMPANY_ALIASES[slug]
  // An alias handle (`@anthropic`) may be someone else's account, so the league's own account takes its place.
  if (canonical) return { slug: canonical, label, org: org ? canonical : null }
  return { slug, label, org }
}

/** Words a GitHub account name often ends in after the company's name (`acmecom`, `acmetech`, `acme-ai`). */
const HANDLE_ENDING =
  /(?:com|tech|hq|app|io|inc|tr|dev|labs|group|co|ai|team|software|technologies|global|official)$/

/**
 * The company name inside an `@org` slug, so people who write the plain name (`Acme`) can join the league of
 * those who link `@acmecom`; null when the handle has no such ending or too little is left to be sure.
 */
export function handleRoot(slug: string): string | null {
  const joined = slug.replace(/-/g, "")
  const root = joined.replace(HANDLE_ENDING, "")
  return root !== joined && root.length >= 3 ? root : null
}

const HANDLES = /(?:^|[\s(,|/;&])@([a-z0-9][\w.-]*)/gi

/**
 * Every company a GitHub profile's "company" field names, for the profile: each `@org` in order, or the one
 * name when there is no handle. Several employers often sit in one field (`@homeruntech @armutcom`).
 */
export function companyNames(raw: string | null | undefined, max = 3): CompanyName[] {
  const text = raw?.trim() ?? ""
  if (text === "" || NOT_A_COMPANY.test(text)) return []
  const handles = [...text.matchAll(HANDLES)].flatMap((match) => (match[1] ? [match[1]] : []))
  if (handles.length === 0) {
    const single = companyName(text)
    return single ? [single] : []
  }
  const names = new Map<string, CompanyName>()
  for (const handle of handles) {
    const name = companyName(`@${handle}`)
    if (name && !names.has(name.slug)) names.set(name.slug, name)
  }
  return [...names.values()].slice(0, max)
}

/**
 * The GitHub account most people in a company link to with `@org`, or null when nobody links one: a guess from
 * the name could be someone else's account. One person's handle is enough for a page; the league board has its own
 * rule (`isListedCompany`).
 */
export function pickCompanyOrg(orgs: readonly (string | null)[]): string | null {
  const counts = new Map<string, { org: string; count: number }>()
  for (const org of orgs) {
    if (!org) continue
    const key = org.toLowerCase()
    const entry = counts.get(key) ?? { org, count: 0 }
    entry.count += 1
    counts.set(key, entry)
  }
  const [best] = [...counts.values()].sort((a, b) => b.count - a.count)
  return best?.org ?? null
}

/**
 * The account's avatar. `avatars.githubusercontent.com/<login>` answers organisations with a default picture,
 * while `github.com/<login>.png` redirects to the real one; `size` is added where it is shown.
 */
export const companyLogo = (org: string | null) =>
  org ? `https://github.com/${encodeURIComponent(org)}.png` : null

/**
 * The name to show for a company: the spelling most people use, counting `trendyol` and `Trendyol` as one and
 * showing a capitalised form of it; an all-lowercase handle gets a capital first letter.
 */
export function pickCompanyLabel(labels: readonly string[]): string {
  const counts = new Map<string, number>()
  for (const label of labels) counts.set(label, (counts.get(label) ?? 0) + 1)
  const groups = new Map<string, number>()
  for (const [label, count] of counts) {
    groups.set(label.toLowerCase(), (groups.get(label.toLowerCase()) ?? 0) + count)
  }
  const [group] = [...groups].sort(
    ([a, aCount], [b, bCount]) => bCount - aCount || a.localeCompare(b)
  )[0] ?? [""]
  const capitalised = [...counts]
    .filter(([label]) => label.toLowerCase() === group && label !== label.toLowerCase())
    .sort(([, a], [, b]) => b - a)[0]?.[0]
  return capitalised ?? group.charAt(0).toLocaleUpperCase("en") + group.slice(1)
}

/** The name a league shows: a fixed one for renamed companies, otherwise the spelling most people use. */
export const companyDisplayName = (slug: string, labels: readonly string[]) =>
  COMPANY_DISPLAY_NAMES[slug] ?? pickCompanyLabel(labels)

/**
 * The companies a GitHub profile's company field names, as the profile shows them before the league data
 * arrives: an `@org` points to its league page and its GitHub account, a plain name is only text.
 */
export function profileCompanies(raw: string | null | undefined): ProfileCompany[] {
  return companyNames(raw).map((company) => ({
    name: companyDisplayName(company.slug, [company.label]),
    org: company.org,
    logo: companyLogo(company.org),
    slug: company.org ? company.slug : null
  }))
}
