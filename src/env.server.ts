import { z } from "zod"

/**
 * Secret variables read only on the server. This file is kept separate so it stays out of the client bundle:
 * only server code (`lib/github.ts`, `lib/db.ts`, `lib/supabase-auth.ts`) imports it.
 */
const serverSecretsSchema = z.object({
  GITHUB_TOKEN: z.string().optional(),
  DATABASE_URL: z.url().optional(),
  REFRESH_DATABASE_URL: z.url().optional(),
  CRON_SECRET: z.string().min(24).optional(),
  // Set by Vercel: production, preview or development.
  VERCEL_ENV: z.string().optional(),
  // Direct GitHub sign-in: GitHub returns to gitscout.io itself. When both are set they take over from Supabase.
  GITHUB_CLIENT_ID: z.string().min(1).optional(),
  GITHUB_CLIENT_SECRET: z.string().min(1).optional(),
  // The older path: Supabase Auth as an OAuth broker. Used only while the two above are missing.
  SUPABASE_URL: z.url().optional(),
  SUPABASE_PUBLISHABLE_KEY: z.string().min(20).optional()
})

const parsed = serverSecretsSchema.safeParse({
  GITHUB_TOKEN: process.env.GITHUB_TOKEN || undefined,
  DATABASE_URL: process.env.DATABASE_URL || undefined,
  REFRESH_DATABASE_URL: process.env.REFRESH_DATABASE_URL || undefined,
  CRON_SECRET: process.env.CRON_SECRET || undefined,
  VERCEL_ENV: process.env.VERCEL_ENV || undefined,
  GITHUB_CLIENT_ID: process.env.GITHUB_CLIENT_ID || undefined,
  GITHUB_CLIENT_SECRET: process.env.GITHUB_CLIENT_SECRET || undefined,
  SUPABASE_URL: process.env.SUPABASE_URL || undefined,
  SUPABASE_PUBLISHABLE_KEY: process.env.SUPABASE_PUBLISHABLE_KEY || undefined
})

if (!parsed.success) {
  // Values are not logged; only which field is invalid is written.
  console.error("❌ Invalid server env:", Object.keys(z.flattenError(parsed.error).fieldErrors))
  throw new Error("Invalid server environment variables. Check src/env.server.ts")
}

export const serverEnv = parsed.data

/**
 * Without a database address the pages show made-up players, so anyone can run the project. Only a missing
 * address counts: a database that fails still fails, and production never shows samples in place of real cards.
 */
export const usesSampleData = !serverEnv.DATABASE_URL && serverEnv.VERCEL_ENV !== "production"
