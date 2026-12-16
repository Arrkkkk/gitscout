import {
  companyDisplayName,
  companyNames,
  handleRoot,
  pickCompanyOrg
} from "@/helpers/company/company-name"

export type CompanyGroup<TPlayer> = {
  slug: string
  name: string
  org: string
  /** Slugs of plain names (`Acme`) whose people joined this `@org` league. */
  aliases: string[]
  players: TPlayer[]
}

/**
 * Groups people by every company their GitHub field names (`@homeruntech @armutcom` puts them in both), the same
 * companies their profile shows. Only companies linked to a GitHub account come out: a name alone can be a guess
 * ("Red Hat") or a firm no one would recognise, and the account gives the league a logo and a page to check.
 */
export function groupCompanies<TPlayer>(
  rows: readonly { company: string | null; player: TPlayer }[]
): CompanyGroup<TPlayer>[] {
  const groups = new Map<
    string,
    { labels: string[]; orgs: (string | null)[]; players: TPlayer[] }
  >()
  for (const { company: field, player } of rows) {
    for (const company of companyNames(field)) {
      const group = groups.get(company.slug) ?? { labels: [], orgs: [], players: [] }
      group.labels.push(company.label)
      group.orgs.push(company.org)
      group.players.push(player)
      groups.set(company.slug, group)
    }
  }
  const linked = [...groups].flatMap(([slug, group]) => {
    const org = pickCompanyOrg(group.orgs)
    const aliases: string[] = []
    return org ? [{ slug, org, group, aliases }] : []
  })
  const byRoot = new Map(
    linked.flatMap((company) => {
      const root = handleRoot(company.slug)
      return root ? [[root, company] as const] : []
    })
  )
  // People who forgot the @ (`Acme` beside `@acmecom`) join that league, unless their name has an account of its own.
  for (const [slug, group] of groups) {
    const company = byRoot.get(slug.replace(/-/g, ""))
    if (!company || company.slug === slug || group.orgs.some((org) => org !== null)) continue
    company.group.labels.push(...group.labels)
    company.group.players.push(...group.players)
    company.aliases.push(slug)
  }
  return linked.map(({ slug, org, group, aliases }) => ({
    slug,
    name: companyDisplayName(slug, group.labels),
    org,
    aliases,
    players: group.players
  }))
}
