import { z } from "zod"

import type { ListPlayer } from "@/types/player.types"
import { SCORE_VERSION } from "@/constants/scoring.constants"
import { scoredPlayerSchema } from "@/schemas/player.schema"

import { specialDayFlags } from "@/helpers/card/special-days"
import { createKeyedCache } from "@/helpers/keyed-cache"

import { usesSampleData } from "@/env.server"
import { getCacheableProfiles, getChangedAt, getProfile } from "@/server/player-store.server"
import type { Profile } from "@/server/player-store.server"
import { readShared, writeShared } from "@/server/shared-cache.server"

/**
 * Profiles are kept in groups rather than one by one: the shared cache is metered per read, and a crawler
 * walking every profile would otherwise cost a read each.
 */
const GROUPS = 8
const DAY_MS = 24 * 60 * 60_000
const HOUR_MS = 60 * 60_000
/** Keeps the longest life under `CHANGED_HOURS`, so no change is forgotten while a group still lives. */
const SPREAD_MS = 4 * HOUR_MS
/** How long the list reports a change (`CHANGED_HOURS` in the player store); a shared changed profile lives as long. */
const CHANGED_TTL_SECONDS = 30 * 60 * 60
/** The list's clock is the database's, a group's is the server's; changes this close to a read count as missed. */
const CLOCK_MARGIN_MS = 2 * 60_000

/** Raise when the stored shape of a profile changes without `SCORE_VERSION`; the cache outlives deployments. */
const FORMAT = 6

const groupSchema = z.object({
  at: z.number(),
  expires: z.number(),
  profiles: z.record(
    z.string(),
    z.object({
      player: scoredPlayerSchema,
      dreamTeam: z.array(z.string()),
      seasons: z.array(z.number()),
      day: z
        .object({
          birthMonthDay: z.string().nullable(),
          utcOffsetMinutes: z.number().nullable(),
          female: z.boolean()
        })
        .optional()
    })
  )
})

type Group = z.infer<typeof groupSchema>

/** Changed players wait here until their group is read again; a profile is ~4 KB. */
const CHANGED_MAX = 500

type Kept = { at: number; stored: Group["profiles"][string] }

type ListState = { fullAt: number; players: ListPlayer[]; changedAt: Record<string, number> }

const groups = new Map<number, Group>()
const loading = new Map<number, Promise<Group>>()
/** A card waiting to be rescored has no stored profile yet; asking again each minute is enough to see it arrive. */
const MISSING_MS = 60_000
const changed = createKeyedCache<Kept | null>({
  max: CHANGED_MAX,
  ttlMs: DAY_MS,
  ttlFor: (kept) => (kept ? DAY_MS : MISSING_MS)
})

function groupOf(login: string): number {
  let hash = 0
  for (const char of login) hash = (hash * 31 + (char.codePointAt(0) ?? 0)) % 1_000_003
  return hash % GROUPS
}

async function loadGroup(index: number, players: ListPlayer[]): Promise<Group> {
  const key = `profiles:${SCORE_VERSION}.${FORMAT}:${index}`
  const shared = await readShared(key, groupSchema)
  if (shared && shared.expires > Date.now()) return shared

  // Taken before the query: what changes while it runs is treated as newer than the group.
  const at = Date.now()
  const logins = players
    .map((player) => player.login.toLowerCase())
    .filter((login) => groupOf(login) === index)
  const { profiles, complete } =
    logins.length > 0 ? await getCacheableProfiles(logins) : { profiles: {}, complete: false }
  // Cards waiting to be rescored are missing from the group, so it is read again soon. The spread keeps the
  // groups from all being read at once.
  const life = complete ? DAY_MS + Math.random() * SPREAD_MS : HOUR_MS
  const group = { at, expires: at + life, profiles }
  await writeShared(key, group, Math.ceil(life / 1000))
  return group
}

async function cachedGroup(index: number, players: ListPlayer[]): Promise<Group> {
  const known = groups.get(index)
  if (known && known.expires > Date.now()) return known
  let pending = loading.get(index)
  if (!pending) {
    pending = loadGroup(index, players).finally(() => loading.delete(index))
    loading.set(index, pending)
  }
  const group = await pending
  groups.set(index, group)
  return group
}

const keptSchema = z.object({ at: z.number(), stored: groupSchema.shape.profiles.valueType })

/**
 * A player the group is too old for, read on its own and kept until the list reports another change. The read
 * is shared too, keyed by the change: servers start cold often, and each would otherwise read the same changed
 * card from the database again. One read per change instead of one per view or per server. A card waiting to
 * be rescored is remembered as missing for a minute, so it costs one such read a minute while each view still
 * reads it live.
 */
const changedProfile = (key: string, changedAt: number) =>
  changed.get(key, String(changedAt), async () => {
    const sharedKey = `profile:${SCORE_VERSION}.${FORMAT}:${key}:${changedAt}`
    const shared = await readShared(sharedKey, keptSchema)
    if (shared) return shared
    // Taken before the query, like a group's.
    const at = Date.now()
    const { profiles } = await getCacheableProfiles([key])
    const stored = profiles[key]
    if (!stored) return null
    const kept = { at, stored }
    // A newer change gets a new key, so this one only has to outlive the window the list reports changes in.
    await writeShared(sharedKey, kept, CHANGED_TTL_SECONDS)
    return kept
  })

/**
 * A profile for any visitor: up to a day old, but read again once the list says the player changed; that single
 * read is kept per server until the next change. Country and verification follow the list when it is newer, as
 * they can be edited in the database. Special-day flags are worked out at each read, since a stored profile
 * outlives the day it was read on.
 */
export async function cachedProfile(login: string, list: ListState): Promise<Profile | null> {
  const key = login.toLowerCase()
  const entry = list.players.find((player) => player.login.toLowerCase() === key)
  // The shared cache outlives deployments, so samples never go into it.
  if (!entry || usesSampleData) return getProfile(key)
  const group = await cachedGroup(groupOf(key), list.players)
  const grouped = group.profiles[key]
  // The page this feeds stays in the CDN until the card changes again, so the change time is read live
  // rather than from a list that may be minutes behind; pages are drawn rarely, so the extra read is cheap.
  const changedAt = Math.max(list.changedAt[key] ?? 0, (await getChangedAt(key)) ?? 0)
  const kept =
    grouped && changedAt <= group.at - CLOCK_MARGIN_MS
      ? { at: group.at, stored: grouped }
      : await changedProfile(key, changedAt)
  if (!kept) return getProfile(key)
  // `day` stays on the server, and the stored entry is never changed: every read builds its own player.
  const { day, ...profile } = kept.stored
  const { country, claimedCountry, verified } = entry
  const player =
    list.fullAt <= kept.at
      ? { ...profile.player }
      : { ...profile.player, country, claimedCountry, verified }
  // Day inputs exist only for verified accounts, so a list that has since dropped verification drops the flags.
  const flags = day && player.verified ? specialDayFlags(day, new Date()) : {}
  return { ...profile, player: { ...player, ...flags } }
}
