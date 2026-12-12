/** The server refuses profile saves closer than three seconds apart; a quick next save waits that out once. */
const RATE_LIMIT_RETRY_MS = 3200

/** Runs a profile save and, if the server answers with its rate limit, runs it once more after the wait. */
export async function withRateLimitRetry<TResult>(save: () => Promise<TResult>): Promise<TResult> {
  try {
    return await save()
  } catch (error) {
    if (!(error instanceof Error) || error.message !== "account:rate-limit") throw error
    await new Promise((resolve) => setTimeout(resolve, RATE_LIMIT_RETRY_MS))
    return save()
  }
}
