import { createFileRoute } from "@tanstack/react-router"

import { sitemapResponse } from "@/api/sitemap.api"

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: () => sitemapResponse()
    }
  }
})
