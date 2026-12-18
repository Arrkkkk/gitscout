import { LoaderCircle } from "lucide-react"

import { errorText } from "@/helpers/error-text"

import { useAddPlayer } from "@/hooks/use-add-player"

import { Button } from "@/components/ui/button"
import * as m from "@/paraglide/messages.js"

/** Creates the signed-in person's own card in place; the page's card query refreshes when it is saved. */
export function CreateMyCardButton({ login }: { login: string }) {
  const addPlayer = useAddPlayer({ source: "settings" })
  return (
    <div className="flex flex-col items-center gap-2">
      <Button size="sm" onClick={() => addPlayer.mutate(login)} disabled={addPlayer.isPending}>
        {addPlayer.isPending ? (
          <>
            <LoaderCircle aria-hidden className="animate-spin motion-reduce:animate-none" />
            {m.settings_create_card_pending()}
          </>
        ) : (
          m.settings_create_card()
        )}
      </Button>
      {addPlayer.isError ? (
        <p role="alert" className="text-xs text-balance text-destructive">
          {errorText(addPlayer.error)}
        </p>
      ) : null}
    </div>
  )
}
