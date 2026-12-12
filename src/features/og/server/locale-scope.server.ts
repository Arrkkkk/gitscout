import { getServerAsyncLocalStorage } from "@/paraglide/runtime.js"
import type { Locale } from "@/paraglide/runtime.js"

/**
 * All message calls inside `fn` are rendered in the given language. A request's language comes from the address; README
 * badges take it from the `?lang=` parameter, and components do not need to pass a language to every message.
 * Effective on the server only: without async local storage (tests) `fn` runs as is.
 */
export function runWithLocale<T>(locale: Locale, fn: () => T): T {
  const storage = getServerAsyncLocalStorage()
  if (!storage) return fn()
  return storage.run({ ...storage.getStore(), locale }, fn)
}
