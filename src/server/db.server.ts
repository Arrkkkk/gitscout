import postgres from "postgres"

import { serverEnv } from "@/env.server"

let client: postgres.Sql | null = null

/**
 * Server only. The `gitscout_app` role can only read and insert in the `gitscout` schema.
 * `prepare: false` because the transaction pooler does not support prepared statements.
 * `fetch_types: false` skips a ~370 row type lookup on every new connection, which added up to tens of megabytes a
 * day. The price: array parameters and array columns aren't converted, so pass lists as `in ${sql(list)}` and
 * return them with `jsonb_agg`, never `array_agg`.
 * The connection opens on the first query; without `DATABASE_URL` tests and builds keep working.
 */
export function getDb(): postgres.Sql {
  if (!serverEnv.DATABASE_URL) throw new Error("DATABASE_URL tanımlı değil")
  client ??= postgres(serverEnv.DATABASE_URL, {
    prepare: false,
    fetch_types: false,
    max: 3,
    idle_timeout: 20,
    connect_timeout: 10
  })
  return client
}

let refreshClient: postgres.Sql | null = null

/**
 * Used only by the refresh job (`/api/cron/refresh`). The `gitscout_refresher` role can read and update the raw data;
 * it has no insert or delete rights. The site's normal requests never touch this connection.
 */
export function getRefreshDb(): postgres.Sql {
  if (!serverEnv.REFRESH_DATABASE_URL) throw new Error("REFRESH_DATABASE_URL tanımlı değil")
  refreshClient ??= postgres(serverEnv.REFRESH_DATABASE_URL, {
    prepare: false,
    fetch_types: false,
    max: 1,
    idle_timeout: 20,
    connect_timeout: 10
  })
  return refreshClient
}
