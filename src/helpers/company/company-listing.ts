import {
  COMPANY_LEAGUE_MIN,
  LEAGUE_ACTIVE_MIN,
  LISTED_COMPANY_ORGS
} from "@/constants/league.constants"

/**
 * Whether a company is on the league board and in the sitemap: once enough people name it, or once it has as
 * many verified members as an active league. A single verified member isn't enough: people write their own
 * handle as a company, and listing it would advertise one person. `LISTED_COMPANY_ORGS` are always listed.
 */
export function isListedCompany(
  company: { org: string | null; members: readonly { login: string }[] },
  isVerified: (login: string) => boolean
): boolean {
  if (company.org && LISTED_COMPANY_ORGS.includes(company.org.toLowerCase())) return true
  if (company.members.length >= COMPANY_LEAGUE_MIN) return true
  return company.members.filter((member) => isVerified(member.login)).length >= LEAGUE_ACTIVE_MIN
}
