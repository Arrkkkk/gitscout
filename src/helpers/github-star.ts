import { GITHUB_STARS } from "@/constants/github-star.constants"

/** Whether in the GitHub Stars program; usernames are case-insensitive. */
export function isGithubStar(login: string): boolean {
  return GITHUB_STARS.has(login.toLowerCase())
}
