import { sameLogin } from "@/helpers/same-login"

/**
 * Whether someone may see a company's monthly race: a verified account whose GitHub profile names the company.
 * A visitor, an unverified account or anyone from elsewhere gets only the public list.
 */
export function canSeeCompanyRace(
  viewer: { playerLogin: string | null; eligible: boolean } | null,
  members: readonly { login: string }[]
): boolean {
  if (!viewer?.eligible) return false
  return members.some((member) => sameLogin(member.login, viewer.playerLogin))
}
