import { useNavigate } from "@tanstack/react-router"
import { Trophy, X } from "lucide-react"
import { zodResolver } from "@hookform/resolvers/zod"
import { Controller, useForm } from "react-hook-form"

import { createLeagueSchema } from "@/schemas/league.schema"

import { errorText } from "@/helpers/error-text"
import { getLangParam } from "@/helpers/localized-url"

import { useCreateLeague } from "@/hooks/use-league"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import * as m from "@/paraglide/messages.js"

/**
 * A new league written straight into the list: a row like the others, with the name typed where the
 * league's name will stand. Enter creates it and opens its page; Escape or the cross drops the row (`onClose`), as does creating it.
 */
export function LeagueDraftRow({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate()
  const create = useCreateLeague()
  const form = useForm({
    resolver: zodResolver(createLeagueSchema),
    defaultValues: { name: "" }
  })
  const { isSubmitting, errors } = form.formState

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      const { code } = await create.mutateAsync(values)
      // The new league joins the list above at once; the row and its text go before the page changes.
      onClose()
      await navigate({ to: "/{-$lang}/league/$code", params: { lang: getLangParam(), code } })
    } catch (error) {
      form.setError("root.server", { message: errorText(error) })
    }
  })

  const message = errors.name ? m.league_name_error() : errors.root?.server?.message

  return (
    <li>
      <form
        onSubmit={onSubmit}
        noValidate
        onKeyDown={(event) => {
          if (event.key === "Escape") onClose()
        }}
        className="flex flex-col gap-1.5 px-4 py-2.5"
      >
        <div className="flex items-center gap-3">
          <Trophy aria-hidden className="size-4 shrink-0 text-muted-foreground" />
          <label htmlFor="league-draft-name" className="sr-only">
            {m.league_name_label()}
          </label>
          <Controller
            name="name"
            control={form.control}
            render={({ field, fieldState }) => (
              <Input
                {...field}
                id="league-draft-name"
                // The row exists because the person asked for it; the cursor belongs in it.
                autoFocus
                maxLength={30}
                autoComplete="off"
                placeholder={m.league_name_placeholder()}
                aria-invalid={fieldState.invalid || Boolean(errors.root?.server)}
                aria-describedby={message ? "league-draft-error" : undefined}
                // When focusing scrolls it into view (on a phone), it stops clear of the sticky header.
                className="h-8 min-w-0 flex-1 scroll-mt-[calc(var(--site-header-h)+--spacing(6))]"
              />
            )}
          />
          <Button type="submit" size="sm" disabled={isSubmitting}>
            {m.league_create()}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8"
            onClick={onClose}
            aria-label={m.league_draft_cancel()}
          >
            <X aria-hidden />
          </Button>
        </div>
        {message ? (
          <p id="league-draft-error" role="alert" className="ps-7 text-sm text-destructive">
            {message}
          </p>
        ) : null}
      </form>
    </li>
  )
}
