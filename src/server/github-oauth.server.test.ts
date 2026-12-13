import { http, HttpResponse } from "msw"
import { describe, expect, it, vi } from "vitest"

import {
  createGithubAuthorizeUrl,
  createOAuthState,
  exchangeGithubCode,
  fetchPrimaryEmail,
  isSameOAuthState
} from "@/server/github-oauth.server"
import { server } from "@/test/server"

vi.mock("@/env.server", () => ({
  serverEnv: { GITHUB_CLIENT_ID: "client-id", GITHUB_CLIENT_SECRET: "client-secret" }
}))

const TOKEN = "https://github.com/login/oauth/access_token"
const EMAILS = "https://api.github.com/user/emails"

describe("OAuth state", () => {
  it("is random and long enough", () => {
    const a = createOAuthState()
    expect(a).toMatch(/^[\w-]{43}$/)
    expect(createOAuthState()).not.toBe(a)
  })

  it("matches only the same value", () => {
    expect(isSameOAuthState("abc", "abc")).toBe(true)
    expect(isSameOAuthState("abc", "abd")).toBe(false)
    expect(isSameOAuthState("abc", "abcd")).toBe(false)
    expect(isSameOAuthState(undefined, "abc")).toBe(false)
    expect(isSameOAuthState("abc", null)).toBe(false)
  })
})

describe("createGithubAuthorizeUrl", () => {
  it("asks only for the email scope and returns to the given address", () => {
    const url = new URL(createGithubAuthorizeUrl("https://gitscout.io/auth/callback", "s1"))
    expect(url.origin + url.pathname).toBe("https://github.com/login/oauth/authorize")
    expect(url.searchParams.get("client_id")).toBe("client-id")
    expect(url.searchParams.get("redirect_uri")).toBe("https://gitscout.io/auth/callback")
    expect(url.searchParams.get("scope")).toBe("user:email")
    expect(url.searchParams.get("state")).toBe("s1")
  })
})

describe("exchangeGithubCode", () => {
  it("returns the access token", async () => {
    server.use(
      http.post(TOKEN, () => HttpResponse.json({ access_token: "tok", token_type: "bearer" }))
    )
    await expect(exchangeGithubCode("code", "https://gitscout.io/auth/callback")).resolves.toBe(
      "tok"
    )
  })

  it("fails on GitHub's 200 response that carries an error", async () => {
    server.use(http.post(TOKEN, () => HttpResponse.json({ error: "bad_verification_code" })))
    await expect(exchangeGithubCode("code", "https://gitscout.io/auth/callback")).rejects.toThrow(
      "bad_verification_code"
    )
  })
})

describe("fetchPrimaryEmail", () => {
  it("returns the primary verified email in lower case", async () => {
    server.use(
      http.get(EMAILS, () =>
        HttpResponse.json([
          { email: "old@example.com", primary: false, verified: true },
          { email: "Me@Example.com", primary: true, verified: true }
        ])
      )
    )
    await expect(fetchPrimaryEmail("tok")).resolves.toBe("me@example.com")
  })

  it("returns null when the primary email is not verified", async () => {
    server.use(
      http.get(EMAILS, () =>
        HttpResponse.json([{ email: "me@example.com", primary: true, verified: false }])
      )
    )
    await expect(fetchPrimaryEmail("tok")).resolves.toBeNull()
  })
})
