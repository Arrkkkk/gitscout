import { getRequest } from "@tanstack/react-start/server"
import { checkBotId } from "botid/server"

/**
 * Whether Vercel BotID judged the current request to come from a script rather than a browser. Only the free
 * basic check runs: Deep Analysis is billed per call. Must be called while the request is being handled, so a
 * streaming handler starts it before its first `yield`. A failed check is reported and counts as a browser:
 * the per-IP and hourly limits still stand behind it.
 */
export async function requestIsBot(): Promise<boolean> {
  try {
    const verdict = await checkBotId({
      advancedOptions: {
        checkLevel: "basic",
        headers: Object.fromEntries(getRequest().headers)
      }
    })
    return verdict.isBot
  } catch (error) {
    console.error(new Error("[botid] check failed", { cause: error }))
    return false
  }
}
