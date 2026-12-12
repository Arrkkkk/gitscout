import * as m from "@/paraglide/messages.js"

const ERROR_MESSAGES = {
  "github:not-found": m.error_github_not_found,
  "github:rate-limit": m.error_github_rate_limit,
  "github:missing-token": m.error_github_token,
  "github:request": m.error_github_request,
  "limit:too-many-requests": m.error_too_many_requests,
  "limit:ip-lookups": m.error_ip_lookups,
  "bot:blocked": m.error_bot_blocked,
  "sample:read-only": m.error_sample_read_only,
  "account:signed-out": m.error_signed_out,
  "account:not-eligible": m.owner_not_eligible,
  "league:not-found": m.error_league_not_found,
  "league:full": m.error_league_full,
  "league:too-many": m.error_league_too_many,
  "league:has-members": m.error_league_has_members
} as const satisfies Record<string, () => string>

const isKnownCode = (code: string): code is keyof typeof ERROR_MESSAGES => code in ERROR_MESSAGES

/** Turns a server error code into a sentence in the reader's language; unknown codes get `fallback`. */
export function errorText(error: unknown, fallback: () => string = m.error_generic): string {
  const code = error instanceof Error ? error.message : ""
  return isKnownCode(code) ? ERROR_MESSAGES[code]() : fallback()
}
