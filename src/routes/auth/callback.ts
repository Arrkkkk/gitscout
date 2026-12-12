import { createFileRoute } from "@tanstack/react-router"
import { parseCookieHeader } from "@supabase/ssr"
import { z } from "zod"

import {
  LOGIN_LOCALE_COOKIE,
  LOGIN_PLACEMENT_COOKIE,
  LOGIN_RETURN_COOKIE
} from "@/constants/account.constants"
import { SIGN_IN_PLACEMENTS } from "@/schemas/analytics.schema"
import type { SignInFailureReason, SignInOutcomeEvent } from "@/schemas/analytics.schema"

import { localizedUrl } from "@/helpers/localized-url"
import { loginReturnPath } from "@/helpers/login-return"
import { loginErrorFor, readCallback } from "@/helpers/sign-in-outcome"

import {
  NotPersonalAccountError,
  syncGithubAccount
} from "@/features/account/server/sync-account.server"
import { recordServerEvent } from "@/api/site-analytics.functions"
import { baseLocale, locales } from "@/paraglide/runtime.js"
import { createSession, sessionCookie } from "@/server/session.server"
import { exchangeGithubCode, supabaseCookieNames } from "@/server/supabase-auth.server"

const placementSchema = z.enum(SIGN_IN_PLACEMENTS).optional().catch(undefined)

/** Counting must never cost the person their sign-in: a failed write is logged and the redirect goes on. */
async function recordOutcome(event: SignInOutcomeEvent) {
  try {
    await recordServerEvent(event)
  } catch (error) {
    console.error("[auth] giriş sonucu kaydedilemedi", error)
  }
}

/**
 * The return from GitHub sign-in. The code is exchanged for a session on the server, the account is verified with GitHub and saved, and
 * the app's own httpOnly session cookie is written. Supabase's flow cookies are always deleted.
 * The redirect target is fixed: nothing is redirected to an address from outside. If a page started sign-in
 * (`LOGIN_RETURNS`), it returns there, otherwise to the player's profile. Every way back is counted as completed or
 * failed with its reason, under the button that started it.
 */
export const Route = createFileRoute("/auth/callback")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const cookieHeader = request.headers.get("cookie") ?? ""
        const cookies = parseCookieHeader(cookieHeader)
        const cookie = (name: string) => cookies.find((item) => item.name === name)?.value
        const headers = new Headers({ "Cache-Control": "no-store" })
        for (const name of supabaseCookieNames(cookieHeader)) {
          headers.append("Set-Cookie", sessionCookie.serializeRemoval(name))
        }

        // The language of the page that started sign-in; the default language if the cookie is missing or invalid.
        const locale =
          locales.find((item) => item === cookie(LOGIN_LOCALE_COOKIE.name)) ?? baseLocale
        headers.append("Set-Cookie", sessionCookie.serializeRemoval(LOGIN_LOCALE_COOKIE.name))

        // The page that started the sign-in, as a key into a fixed list; anything else is ignored.
        const returnPath = loginReturnPath(cookie(LOGIN_RETURN_COOKIE.name))
        headers.append("Set-Cookie", sessionCookie.serializeRemoval(LOGIN_RETURN_COOKIE.name))

        const placement = placementSchema.parse(cookie(LOGIN_PLACEMENT_COOKIE.name))
        headers.append("Set-Cookie", sessionCookie.serializeRemoval(LOGIN_PLACEMENT_COOKIE.name))

        const redirect = (path: string) => {
          headers.set("Location", localizedUrl(path, locale))
          return new Response(null, { status: 303, headers })
        }
        const fail = async (reason: SignInFailureReason) => {
          await recordOutcome({ name: "sign_in_failed", placement, reason })
          return redirect(`/login?error=${loginErrorFor(reason)}`)
        }

        const start = readCallback(new URL(request.url).searchParams)
        if ("reason" in start) return fail(start.reason)

        let stage: Extract<SignInFailureReason, "exchange" | "sync" | "session"> = "exchange"
        try {
          const identity = await exchangeGithubCode(cookieHeader, start.code)
          stage = "sync"
          const account = await syncGithubAccount(identity)
          stage = "session"
          const token = await createSession(account.githubId)
          headers.append("Set-Cookie", sessionCookie.serialize(token))
          await recordOutcome({ name: "sign_in_completed", placement, new: account.isNew })
          return redirect(returnPath ?? `/u/${account.login}`)
        } catch (error) {
          console.error("[auth] GitHub girişi tamamlanamadı", error)
          return fail(error instanceof NotPersonalAccountError ? "not_personal" : stage)
        }
      }
    }
  }
})
