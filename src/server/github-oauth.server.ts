import { randomBytes, timingSafeEqual } from "node:crypto"

import { z } from "zod"

import { createApi } from "@/lib/api"

import { serverEnv } from "@/env.server"

/**
 * GitHub sign-in without a broker: GitHub returns straight to `gitscout.io/auth/callback`, so its consent screen shows
 * Gitscout's own address. The code is exchanged on the server with the client secret; the access token is used only to
 * read who signed in and their email, then revoked. It is never stored or sent to the browser.
 */

const AUTHORIZE_URL = "https://github.com/login/oauth/authorize"
const TOKEN_URL = "https://github.com/login/oauth/access_token"

/** Only the email address, read-only. Public profile data comes with every token. */
const SCOPE = "user:email"

export const isGithubOAuthConfigured = () =>
  Boolean(serverEnv.GITHUB_CLIENT_ID && serverEnv.GITHUB_CLIENT_SECRET)

function credentials() {
  const { GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET } = serverEnv
  if (!GITHUB_CLIENT_ID || !GITHUB_CLIENT_SECRET) {
    throw new Error("GitHub OAuth is not configured")
  }
  return { clientId: GITHUB_CLIENT_ID, clientSecret: GITHUB_CLIENT_SECRET }
}

/** A one-time value tying GitHub's way back to the browser that started sign-in (against login CSRF). */
export const createOAuthState = () => randomBytes(32).toString("base64url")

/** Compares the state GitHub returned with the one in the browser's cookie, in constant time. */
export function isSameOAuthState(expected: string | undefined, received: string | null): boolean {
  if (!expected || !received) return false
  const a = Buffer.from(expected)
  const b = Buffer.from(received)
  return a.length === b.length && timingSafeEqual(a, b)
}

export function createGithubAuthorizeUrl(redirectUri: string, state: string): string {
  const url = new URL(AUTHORIZE_URL)
  url.searchParams.set("client_id", credentials().clientId)
  url.searchParams.set("redirect_uri", redirectUri)
  url.searchParams.set("scope", SCOPE)
  url.searchParams.set("state", state)
  return url.toString()
}

// GitHub answers a bad code with HTTP 200 and an `error` field, so the body decides, not the status.
const tokenResponseSchema = z.union([
  z.object({ access_token: z.string().min(1) }),
  z.object({ error: z.string(), error_description: z.string().optional() })
])

const githubAuth = createApi({
  baseUrl: "https://github.com",
  getHeaders: () => ({ Accept: "application/json", "User-Agent": "gitscout" })
})

/** Exchanges GitHub's return code for a short-lived access token. */
export async function exchangeGithubCode(code: string, redirectUri: string): Promise<string> {
  const { clientId, clientSecret } = credentials()
  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    code,
    redirect_uri: redirectUri
  })
  const result = await githubAuth.post(new URL(TOKEN_URL).pathname, body, {
    schema: tokenResponseSchema,
    timeoutMs: 10_000
  })
  if ("error" in result) {
    throw new Error(`GitHub code exchange failed: ${result.error}`)
  }
  return result.access_token
}

const emailsSchema = z.array(
  z.object({ email: z.string(), primary: z.boolean(), verified: z.boolean() })
)

const EMAIL = z.email().max(320)

/** The primary, verified email of the token's owner; null when GitHub has none or the scope was not granted. */
export async function fetchPrimaryEmail(accessToken: string): Promise<string | null> {
  const emails = await createApi({
    baseUrl: "https://api.github.com",
    getHeaders: () => ({ Authorization: `bearer ${accessToken}`, "User-Agent": "gitscout" })
  }).get("/user/emails", { schema: emailsSchema, timeoutMs: 10_000 })
  const primary = emails.find((item) => item.primary && item.verified)
  const parsed = EMAIL.safeParse(primary?.email.toLowerCase())
  return parsed.success ? parsed.data : null
}

/**
 * Revokes the access token once the account is saved. The person's authorization stays, so their next sign-in
 * goes through without the consent screen. A failure is logged and never costs the sign-in.
 */
export async function revokeGithubToken(accessToken: string): Promise<void> {
  const { clientId, clientSecret } = credentials()
  try {
    const response = await fetch(`https://api.github.com/applications/${clientId}/token`, {
      method: "DELETE",
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString("base64")}`,
        "Content-Type": "application/json",
        "User-Agent": "gitscout"
      },
      body: JSON.stringify({ access_token: accessToken }),
      signal: AbortSignal.timeout(10_000)
    })
    if (!response.ok && response.status !== 404) {
      console.error("[auth] GitHub token could not be revoked", response.status)
    }
  } catch (error) {
    console.error("[auth] GitHub token could not be revoked", error)
  }
}
