import { useEffect } from "react"

import { useLocation } from "@tanstack/react-router"

import { pagePathSchema } from "@/schemas/analytics.schema"

import { analyticsPath } from "@/helpers/analytics-path"
import { referrerChannel } from "@/helpers/referrer-channel"

import { recordPageView } from "@/api/site-analytics.functions"

// `document.referrer` stays the same across client-side navigations, so only the page that opened the visit sends it.
let referrerSent = false

/**
 * Writes the path to Supabase on every page load and client-side navigation. Only the path is sent,
 * not the query string (search text); paths the site does not recognise are not recorded. The first page view
 * also carries the channel the visit came from (`referrerChannel`), never the referring address itself.
 */
export function usePageViewLogging() {
  const pathname = useLocation({ select: (location) => location.pathname })

  useEffect(() => {
    const path = pagePathSchema.safeParse(analyticsPath(pathname))
    if (!path.success) return
    const referrer = referrerSent
      ? null
      : referrerChannel(document.referrer, window.location.hostname)
    referrerSent = true
    recordPageView({
      data: { path: path.data, ...(referrer ? { referrer } : {}) }
    }).catch((error: unknown) => {
      console.error("Could not record page view", error)
    })
  }, [pathname])
}
