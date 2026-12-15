import { useEffect, useRef, useState } from "react"
import type { KeyboardEvent, ReactElement, ReactNode } from "react"

import { Combobox as ComboboxPrimitive } from "@base-ui/react"

import type { ListPlayer } from "@/types/player.types"
import { usernameSchema } from "@/schemas/player.schema"

import { avatarSrc } from "@/helpers/avatar-src"

import { usePlayerSearch } from "@/hooks/use-player-search"

import { RarityChip } from "@/components/shared/player/RarityChip"
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList
} from "@/components/ui/combobox"
import * as m from "@/paraglide/messages.js"

type PlayerComboboxProps = {
  id: string
  /** Logins left out of the results, e.g. the other side of a duel. */
  exclude?: readonly string[]
  value: ListPlayer | null
  onChange: (player: ListPlayer | null) => void
  placeholder: string
  /** When a valid username not in the list is typed, an option to create its card is shown. */
  onCreate?: (username: string) => void
  isCreating?: boolean
  /** Extra classes for the popup list; to keep it wider than the box in narrow spaces. */
  contentClassName?: string
  /** Extra classes for the search box (e.g. a taller box). */
  inputClassName?: string
  /** Which edge the list aligns to when wider than the box; `end` for the right-hand picker so the list does not overflow the screen. */
  align?: "start" | "end"
  /** Hides the dropdown arrow where the box should read as a search, not a select. */
  showTrigger?: boolean
  /** What to say when nobody matches; the duel's "no developer by this name" when missing. */
  noMatch?: ReactNode
  /**
   * An element that opens the search instead of a search box on the page, such as an empty card; the box then
   * sits at the top of the list, which opens against this element.
   */
  trigger?: ReactElement
}

/** Searches registered players by name or login on the server, so the page never holds the full list. */
export function PlayerCombobox({
  id,
  exclude = [],
  value,
  onChange,
  placeholder,
  onCreate,
  isCreating = false,
  contentClassName,
  inputClassName,
  align = "start",
  showTrigger = true,
  noMatch,
  trigger
}: PlayerComboboxProps) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  // The list aligns to the whole box including the arrow and clear buttons, not just the text field;
  // otherwise with `end` alignment it sits inset from the box's right edge by the buttons' width.
  const anchorRef = useRef<HTMLElement>(null)
  const typed = usernameSchema.safeParse(query)
  const typedLogin = typed.success ? typed.data.toLowerCase() : undefined
  const isTypedExcluded =
    onCreate !== undefined && exclude.some((login) => login.toLowerCase() === typedLogin)
  const canCreate = onCreate !== undefined && typed.success && !isTypedExcluded
  // Once a player is picked the input shows their name; searching that would just return them again.
  const search = value && query === value.name ? "" : query
  const { data: results = [], isFetching, current } = usePlayerSearch(search, exclude)
  // Enter pressed before the results for what was typed arrived; they are picked from once they do.
  const pendingEnter = useRef(false)
  const exactMatch = (list: readonly ListPlayer[]) =>
    list.find((player) => player.login.toLowerCase() === search.trim().toLowerCase())
  // The selected player stays among the items while nothing is typed, so the combobox can render it.
  // Once the user types, only matches show; otherwise auto-highlight would keep the old pick on Enter.
  const players =
    value && search === "" && !results.some((player) => player.login === value.login)
      ? [value, ...results]
      : results

  const createButton = canCreate ? (
    <button
      type="button"
      disabled={isCreating}
      onClick={() => {
        setOpen(false)
        onCreate(typed.data)
      }}
      className="w-full rounded-sm px-2 py-1.5 text-left text-sm text-foreground outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring disabled:opacity-60"
    >
      {isCreating ? m.add_preparing() : m.duel_add_new({ username: typed.data })}
    </button>
  ) : null
  // Partial matches must not hide the way to add someone whose exact username is not listed.
  const showCreateBelow =
    canCreate &&
    search !== "" &&
    !isFetching &&
    results.length > 0 &&
    !results.some((player) => player.login.toLowerCase() === typedLogin)

  // A quick Enter must not pick the first card of the previous query's list, which is still on screen.
  // An exact login among the cards shown is picked at once; anything else waits for its own results.
  const onInputKeyDown = (
    event: KeyboardEvent<HTMLInputElement> & { preventBaseUIHandler?: () => void }
  ) => {
    if (event.key !== "Enter" || current || search.trim() === "") return
    event.preventBaseUIHandler?.()
    event.preventDefault()
    const exact = exactMatch(players)
    if (exact) onChange(exact)
    else pendingEnter.current = true
  }

  // The results the waiting Enter was for have arrived: pick as Enter would have, the exact login or the first.
  useEffect(() => {
    if (!current || !pendingEnter.current) return
    pendingEnter.current = false
    const pick = exactMatch(results) ?? results[0]
    if (pick) onChange(pick)
  })

  const input = (withArrow: boolean) => (
    <ComboboxInput
      id={id}
      placeholder={placeholder}
      showClear
      showTrigger={withArrow}
      className={inputClassName}
      onKeyDown={onInputKeyDown}
    />
  )

  return (
    <Combobox
      items={players}
      open={open}
      onOpenChange={setOpen}
      onInputValueChange={(next) => {
        // Typing on cancels a waiting Enter: it was for the text before.
        pendingEnter.current = false
        setQuery(next)
      }}
      autoHighlight
      value={value}
      onValueChange={onChange}
      itemToStringLabel={(player) => player.name}
      // The hidden form field gets only the username, not the whole player data.
      itemToStringValue={(player) => player.login}
      isItemEqualToValue={(a, b) => a.login === b.login}
      // The server already filtered; matching again here would hide results while the next ones load.
      filter={null}
    >
      {trigger ? (
        <ComboboxPrimitive.Trigger
          ref={(node) => void (anchorRef.current = node)}
          render={trigger}
        />
      ) : (
        <div ref={(node) => void (anchorRef.current = node)}>{input(showTrigger)}</div>
      )}
      <ComboboxContent anchor={anchorRef} align={align} className={contentClassName}>
        {trigger ? input(false) : null}
        <ComboboxEmpty>
          {isFetching
            ? m.search_loading()
            : canCreate
              ? createButton
              : isTypedExcluded
                ? m.duel_already_picked()
                : (noMatch ?? m.duel_no_match())}
        </ComboboxEmpty>
        <ComboboxList>
          {(player: ListPlayer) => (
            <ComboboxItem key={player.login} value={player}>
              <img
                src={avatarSrc(player.avatarUrl, 24)}
                alt=""
                width={24}
                height={24}
                className="size-6 shrink-0 rounded-full bg-muted outline outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10"
              />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate">{player.name}</span>
                <span className="truncate text-xs text-muted-foreground">@{player.login}</span>
              </span>
              <RarityChip ovr={player.ovr} rarity={player.rarity} size="sm" />
            </ComboboxItem>
          )}
        </ComboboxList>
        {showCreateBelow ? <div className="border-t border-border p-1">{createButton}</div> : null}
      </ComboboxContent>
    </Combobox>
  )
}
