import { Button } from "@/components/ui/button"
import * as m from "@/paraglide/messages.js"

type LeaderboardLoadErrorProps = {
  onRetry: () => void
  isRetrying: boolean
}

/**
 * A search request that failed with no earlier list to keep on screen. Without it the page would stay on the
 * skeleton forever, since a failed query drops its placeholder data.
 */
export function LeaderboardLoadError({ onRetry, isRetrying }: LeaderboardLoadErrorProps) {
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto flex flex-1 flex-col items-center justify-center gap-4 px-6 py-24 text-center outline-none"
    >
      <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
        {m.error_title()}
      </h1>
      <p role="alert" className="max-w-md font-mono text-balance text-muted-foreground">
        {m.leaderboard_load_error()}
      </p>
      <Button onClick={onRetry} disabled={isRetrying}>
        {m.error_retry()}
      </Button>
    </main>
  )
}
