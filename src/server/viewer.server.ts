import { createServerOnlyFn } from "@tanstack/react-start"
import { getCookie } from "@tanstack/react-start/server"

import { findViewer, sessionCookie } from "@/server/session.server"
import type { Viewer } from "@/server/session.server"

/**
 * The person in the request's session. Every permission check calls this on the server; no identity info from the browser is trusted.
 * `createServerOnlyFn`: keeps the database client out of the browser bundle.
 */
export const getCurrentViewer = createServerOnlyFn(async (): Promise<Viewer | null> =>
  findViewer(getCookie(sessionCookie.name))
)
