import { createServerFn } from "@tanstack/react-start"
import {
  deleteCookie,
  getCookie,
  getRequestHeader,
  setCookie,
  setResponseHeader
} from "@tanstack/react-start/server"
import { z } from "zod"

import {
  LOGIN_LOCALE_COOKIE,
  LOGIN_PLACEMENT_COOKIE,
  LOGIN_RETURN_COOKIE,
  LOGIN_STATE_COOKIE
} from "@/constants/account.constants"
import { SIGN_IN_PLACEMENTS } from "@/schemas/analytics.schema"
import { siteConfig } from "@/config/site.config"

import { isLoginReturn } from "@/helpers/login-return"

import { usesSampleData } from "@/env.server"
import { locales } from "@/paraglide/runtime.js"
import {
  createGithubAuthorizeUrl as createDirectAuthorizeUrl,
  createOAuthState,
  isGithubOAuthConfigured
} from "@/server/github-oauth.server"
import { deleteSession, recordActiveDay, sessionCookie } from "@/server/session.server"
import type { Viewer } from "@/server/session.server"
import { createGithubAuthorizeUrl, isGithubLoginConfigured } from "@/server/supabase-auth.server"
import { getCurrentViewer } from "@/server/viewer.server"

/** The only info sent to the browser: just what the header and profile show. No id number or key goes out. */
export type PublicViewer = Omit<Viewer, "githubId" | "playerLogin">

/** For the account button in the header. Without a cookie the database is not queried. */
export const getViewer = createServerFn({ method: "GET" }).handler(
  async (): Promise<PublicViewer | null> => {
    // A person-specific response must not be kept in any intermediate cache.
    setResponseHeader("Cache-Control", "private, no-store")
    const viewer = await getCurrentViewer()
    if (!viewer) return null
    await recordActiveDay(viewer.githubId)
    const { githubId: _githubId, playerLogin: _playerLogin, ...publicViewer } = viewer
    return publicViewer
  }
)

/**
 * Starts GitHub sign-in and returns the address the browser should go to. It is a POST, so it passes through the CSRF middleware.
 * The return address is built from the site's own config, not the request (so the Host header cannot be used to redirect).
 */
export const startGithubLogin = createServerFn({ method: "POST" })
  .validator(
    z.object({
      locale: z.enum(locales),
      returnTo: z.string().refine(isLoginReturn).optional(),
      placement: z.enum(SIGN_IN_PLACEMENTS).optional()
    })
  )
  .handler(async ({ data }): Promise<{ url: string }> => {
    if (usesSampleData) throw new Error("sample:read-only")
    const direct = isGithubOAuthConfigured()
    if (!direct && !isGithubLoginConfigured()) throw new Error("auth:not-configured")
    // A page to come back to rides along in its own short-lived cookie; a stale one is cleared.
    if (data.returnTo) {
      setCookie(LOGIN_RETURN_COOKIE.name, data.returnTo, {
        path: "/",
        httpOnly: true,
        secure: !import.meta.env.DEV,
        sameSite: "lax",
        maxAge: LOGIN_RETURN_COOKIE.maxAgeSeconds
      })
    } else {
      deleteCookie(LOGIN_RETURN_COOKIE.name, { path: "/" })
    }
    // The button that started it, so the way back can count how this sign-in ended for that button.
    if (data.placement) {
      setCookie(LOGIN_PLACEMENT_COOKIE.name, data.placement, {
        path: "/",
        httpOnly: true,
        secure: !import.meta.env.DEV,
        sameSite: "lax",
        maxAge: LOGIN_PLACEMENT_COOKIE.maxAgeSeconds
      })
    } else {
      deleteCookie(LOGIN_PLACEMENT_COOKIE.name, { path: "/" })
    }
    // The server function's address has no language; the language comes from the page that started sign-in.
    setCookie(LOGIN_LOCALE_COOKIE.name, data.locale, {
      path: "/",
      httpOnly: true,
      secure: !import.meta.env.DEV,
      sameSite: "lax",
      maxAge: LOGIN_LOCALE_COOKIE.maxAgeSeconds
    })
    const redirectTo = new URL("/auth/callback", siteConfig.url).toString()
    if (direct) {
      const state = createOAuthState()
      setCookie(LOGIN_STATE_COOKIE.name, state, {
        path: "/",
        httpOnly: true,
        secure: !import.meta.env.DEV,
        sameSite: "lax",
        maxAge: LOGIN_STATE_COOKIE.maxAgeSeconds
      })
      return { url: createDirectAuthorizeUrl(redirectTo, state) }
    }
    try {
      const url = await createGithubAuthorizeUrl(
        getRequestHeader("cookie") ?? "",
        redirectTo,
        ({ name, value, options }) => setCookie(name, value, options)
      )
      return { url }
    } catch (error) {
      console.error("[auth] giriş başlatılamadı", error)
      throw new Error("auth:start-failed", { cause: error })
    }
  })

/** Deletes the session from the database and the browser. */
export const logout = createServerFn({ method: "POST" }).handler(async (): Promise<void> => {
  await deleteSession(getCookie(sessionCookie.name))
  deleteCookie(sessionCookie.name, { path: sessionCookie.options.path })
})
