import { useEffect } from "react"

import { useLocation } from "@tanstack/react-router"

import { pagePathSchema } from "@/schemas/analytics.schema"

import { analyticsPath } from "@/helpers/analytics-path"

import { recordPageView } from "@/api/site-analytics.functions"

/**
 * Writes the path to Supabase on every page load and client-side navigation. Only the path is sent,
 * not the query string (search text); paths the site does not recognise are not recorded.
 */
export function usePageViewLogging() {
  const pathname = useLocation({ select: (location) => location.pathname })

  useEffect(() => {
    const path = pagePathSchema.safeParse(analyticsPath(pathname))
    if (!path.success) return
    recordPageView({ data: { path: path.data } }).catch((error: unknown) => {
      console.error("Could not record page view", error)
    })
  }, [pathname])
}
