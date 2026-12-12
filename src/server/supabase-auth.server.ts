import { createServerClient, parseCookieHeader } from "@supabase/ssr"
import type { CookieOptions } from "@supabase/ssr"
import type { UserIdentity } from "@supabase/supabase-js"

import { serverEnv } from "@/env.server"

/**
 * Supabase Auth is only a GitHub OAuth broker and runs on the server only. The browser has no Supabase client,
 * key or session: the code is exchanged for a session on the server, the identity is read and the Supabase session is closed right away.
 * The app's own session lives in `lib/session.ts`.
 */

export type CookieWrite = { name: string; value: string; options: CookieOptions }

/** The PKCE verifier lives only for the duration of the sign-in flow. */
const FLOW_COOKIE_MAX_AGE = 10 * 60

/** Supabase's cookie default is `httpOnly: false`; here every cookie is written closed to JavaScript. */
function hardenCookie({ name, value, options }: CookieWrite): CookieWrite {
  const removing = options.maxAge === 0 || value === ""
  return {
    name,
    value,
    options: {
      ...options,
      path: "/",
      httpOnly: true,
      secure: !import.meta.env.DEV,
      sameSite: "lax",
      maxAge: removing ? 0 : FLOW_COOKIE_MAX_AGE
    }
  }
}

export const isGithubLoginConfigured = () =>
  Boolean(serverEnv.SUPABASE_URL && serverEnv.SUPABASE_PUBLISHABLE_KEY)

/**
 * A single-request Supabase client that works with the request's cookies. Written cookies are first kept in memory
 * (so they can be read again within the same request), then handed to `onWrite` to be added to the response.
 */
function createAuthClient(cookieHeader: string, onWrite: (cookie: CookieWrite) => void) {
  const { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } = serverEnv
  if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) {
    throw new Error("GitHub ile giriş yapılandırılmamış")
  }
  const jar = new Map(parseCookieHeader(cookieHeader).map((cookie) => [cookie.name, cookie.value]))
  return createServerClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: { flowType: "pkce", autoRefreshToken: false, detectSessionInUrl: false },
    cookies: {
      getAll: () => [...jar].map(([name, value]) => ({ name, value })),
      setAll: (cookies) => {
        for (const cookie of cookies) {
          const hardened = hardenCookie(cookie)
          if (hardened.options.maxAge === 0) jar.delete(hardened.name)
          else jar.set(hardened.name, hardened.value)
          onWrite(hardened)
        }
      }
    }
  })
}

/**
 * Builds the GitHub authorization address. The PKCE verifier is written to an httpOnly cookie via `onWrite`;
 * on return only the same browser can exchange the code for a session (against login CSRF).
 */
export async function createGithubAuthorizeUrl(
  cookieHeader: string,
  redirectTo: string,
  onWrite: (cookie: CookieWrite) => void
): Promise<string> {
  const supabase = createAuthClient(cookieHeader, onWrite)
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "github",
    options: { redirectTo, skipBrowserRedirect: true }
  })
  if (error) throw new Error("GitHub yetkilendirme adresi üretilemedi", { cause: error })
  const url = new URL(data.url)
  // We only redirect the user to our own Supabase project.
  if (url.origin !== new URL(serverEnv.SUPABASE_URL ?? "").origin) {
    throw new Error("Beklenmeyen yetkilendirme adresi")
  }
  return url.toString()
}

/**
 * The result of sign-in. `providerToken` is the short-lived access token GitHub issued for this sign-in; it is used only
 * to ask GitHub which account signed in, and is never stored anywhere.
 */
export type GithubIdentity = {
  authUserId: string
  githubIds: number[]
  providerToken: string | null
}

const NUMERIC_ID = /^\d{1,15}$/

/**
 * GitHub's numeric user id. `user_metadata` is not read because the user can change it;
 * the identity record's fields come from GitHub on every sign-in. All the filled-in candidates must show the same number.
 */
export function githubIdFromIdentity(identity: UserIdentity): number | null {
  const data = identity.identity_data ?? {}
  const candidates = [identity.id, data.provider_id, data.sub]
    .filter(
      (value): value is string | number => typeof value === "string" || typeof value === "number"
    )
    .map(String)
    .filter((value) => NUMERIC_ID.test(value))
  const [first] = candidates
  if (!first || candidates.some((value) => value !== first)) return null
  const id = Number(first)
  return Number.isSafeInteger(id) && id > 0 ? id : null
}

/**
 * Exchanges the return code for a session on the server, reads the GitHub identity and closes the Supabase session right away.
 * Supabase's access and refresh tokens are never written to the browser.
 */
export async function exchangeGithubCode(
  cookieHeader: string,
  code: string
): Promise<GithubIdentity> {
  const supabase = createAuthClient(cookieHeader, () => {
    // No Supabase cookie is sent to the browser in this request; the flow cookies are deleted separately in the response.
  })
  const { data, error } = await supabase.auth.exchangeCodeForSession(code)
  if (error) throw new Error("GitHub kodu oturuma çevrilemedi", { cause: error })

  try {
    // Several GitHub accounts may be linked to the same Supabase user; which one signed in
    // is determined by asking GitHub with `providerToken`, not by order.
    const githubIds = (data.user.identities ?? [])
      .filter((item) => item.provider === "github")
      .map(githubIdFromIdentity)
    if (githubIds.length === 0 || githubIds.some((id) => id === null)) {
      throw new Error("GitHub kimliği okunamadı")
    }
    return {
      authUserId: data.user.id,
      githubIds: githubIds.filter((id): id is number => id !== null),
      providerToken: data.session.provider_token ?? null
    }
  } finally {
    // The refresh tokens are revoked; the Supabase session is never used again.
    const { error: signOutError } = await supabase.auth.signOut({ scope: "global" })
    if (signOutError) console.error("[auth] Supabase oturumu kapatılamadı", signOutError.message)
  }
}

/** Names for the `Set-Cookie` values that delete the Supabase flow cookies in the request. */
export function supabaseCookieNames(cookieHeader: string): string[] {
  return parseCookieHeader(cookieHeader)
    .map((cookie) => cookie.name)
    .filter((name) => name.startsWith("sb-"))
}
