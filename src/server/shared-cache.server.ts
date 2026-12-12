import { promisify } from "node:util"
import { gunzip, gzip } from "node:zlib"

import { getCache } from "@vercel/functions"
import type { z } from "zod"

const gzipAsync = promisify(gzip)
const gunzipAsync = promisify(gunzip)

/** Vercel refuses items over 2 MB. Reads and writes are billed per 8 KB, hence the compression. */
const MAX_ITEM_BYTES = 1_900_000

/**
 * Vercel's Runtime Cache: shared by every server in the region and kept across deployments, so a key whose
 * value's shape can change must carry a version. Outside Vercel it is this process's memory. The cache is
 * never the only copy: a failed read counts as a miss and a failed write is dropped, both are reported.
 */
export async function readShared<T>(key: string, schema: z.ZodType<T>): Promise<T | null> {
  try {
    const packed: unknown = await getCache().get(key)
    if (typeof packed !== "string") return null
    const json = (await gunzipAsync(Buffer.from(packed, "base64"))).toString("utf8")
    const parsed = schema.safeParse(JSON.parse(json))
    if (parsed.success) return parsed.data
    console.error("[cache] unreadable entry", key)
  } catch (error) {
    console.error("[cache] read failed", key, error)
  }
  return null
}

/** For data that is already compressed, such as images: stored as is, without gzipping it again. */
export async function readSharedBytes(key: string): Promise<Uint8Array | null> {
  try {
    const packed: unknown = await getCache().get(key)
    return typeof packed === "string" ? Buffer.from(packed, "base64") : null
  } catch (error) {
    console.error("[cache] read failed", key, error)
  }
  return null
}

export async function writeSharedBytes(
  key: string,
  bytes: Uint8Array,
  ttlSeconds: number
): Promise<void> {
  await writePacked(key, Buffer.from(bytes).toString("base64"), ttlSeconds)
}

async function writePacked(key: string, packed: string, ttlSeconds: number): Promise<void> {
  try {
    if (packed.length > MAX_ITEM_BYTES) {
      console.error("[cache] entry too big", key, packed.length)
      return
    }
    await getCache().set(key, packed, { ttl: ttlSeconds })
  } catch (error) {
    console.error("[cache] write failed", key, error)
  }
}

export async function writeShared(key: string, value: unknown, ttlSeconds: number): Promise<void> {
  try {
    const packed = (await gzipAsync(JSON.stringify(value))).toString("base64")
    await writePacked(key, packed, ttlSeconds)
  } catch (error) {
    console.error("[cache] write failed", key, error)
  }
}
