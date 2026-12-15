import { useId } from "react"

import { GripVertical, X } from "lucide-react"
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors
} from "@dnd-kit/core"
import type { Announcements, DragEndEvent, UniqueIdentifier } from "@dnd-kit/core"
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy
} from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { cn } from "cn"

import type { ListPlayer } from "@/types/player.types"

import { avatarSrc } from "@/helpers/avatar-src"

import { RarityChip } from "@/components/shared/player/RarityChip"
import { Button } from "@/components/ui/button"
import * as m from "@/paraglide/messages.js"

type DreamTeamPickListProps = {
  /** Picked usernames, in slot order. */
  value: readonly string[]
  /** The picks' cards; a pick whose card hasn't arrived shows its username. */
  players: readonly ListPlayer[]
  onChange: (logins: string[]) => void
  disabled?: boolean
}

/**
 * The picked squad in slot order. A pick moves by dragging its handle, or from the keyboard: Space on the handle
 * lifts it, the arrows move it and Space drops it, with every step read out.
 */
export function DreamTeamPickList({
  value,
  players,
  onChange,
  disabled = false
}: DreamTeamPickListProps) {
  // A stable id keeps dnd-kit's hidden instructions the same in the server's markup and the browser's.
  const id = useId()
  const sensors = useSensors(
    // A short move before the drag starts, so a tap on the handle stays a tap.
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )
  const byLogin = new Map(players.map((player) => [player.login.toLowerCase(), player]))
  const nameOf = (login: UniqueIdentifier) => byLogin.get(String(login))?.name ?? String(login)
  const slotOf = (login: UniqueIdentifier) => value.indexOf(String(login)) + 1

  const announcements: Announcements = {
    onDragStart: ({ active }) =>
      m.dream_team_drag_start({ name: nameOf(active.id), position: slotOf(active.id) }),
    onDragOver: ({ active, over }) =>
      over
        ? m.dream_team_drag_over({ name: nameOf(active.id), position: slotOf(over.id) })
        : undefined,
    onDragEnd: ({ active, over }) =>
      over
        ? m.dream_team_drag_end({ name: nameOf(active.id), position: slotOf(over.id) })
        : undefined,
    onDragCancel: ({ active }) => m.dream_team_drag_cancel({ name: nameOf(active.id) })
  }

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return
    onChange(arrayMove([...value], slotOf(active.id) - 1, slotOf(over.id) - 1))
  }

  return (
    <DndContext
      id={id}
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
      accessibility={{
        announcements,
        screenReaderInstructions: { draggable: m.dream_team_drag_instructions() }
      }}
    >
      <SortableContext
        items={[...value]}
        strategy={verticalListSortingStrategy}
        disabled={disabled}
      >
        <ol className="flex flex-col gap-1.5">
          {value.map((login, index) => (
            <SortablePick
              key={login}
              login={login}
              slot={index + 1}
              player={byLogin.get(login)}
              disabled={disabled}
              onRemove={() => onChange(value.filter((item) => item !== login))}
            />
          ))}
        </ol>
      </SortableContext>
    </DndContext>
  )
}

type SortablePickProps = {
  login: string
  slot: number
  player: ListPlayer | undefined
  disabled: boolean
  onRemove: () => void
}

/** One pick: the handle is the only part that drags, so the row still scrolls the page on a phone. */
function SortablePick({ login, slot, player, disabled, onRemove }: SortablePickProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id: login, disabled })
  const name = player?.name ?? login

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn(
        "relative flex items-center gap-2 rounded-md border bg-background py-1.5 ps-1 pe-1.5",
        isDragging && "z-10 shadow-md"
      )}
    >
      <button
        type="button"
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
        aria-label={m.dream_team_reorder({ name })}
        disabled={disabled}
        className={cn(
          "flex h-8 w-6 shrink-0 touch-none items-center justify-center rounded-sm text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50",
          isDragging ? "cursor-grabbing" : "cursor-grab"
        )}
      >
        <GripVertical aria-hidden className="size-4" />
      </button>
      <span className="w-4 text-center font-mono text-xs text-muted-foreground tabular-nums">
        {slot}
      </span>
      {player ? (
        <img
          src={avatarSrc(player.avatarUrl, 28)}
          alt=""
          width={28}
          height={28}
          className="size-7 shrink-0 rounded-full bg-muted outline outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10"
        />
      ) : null}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-sm">{name}</span>
        <span className="truncate text-xs text-muted-foreground">@{login}</span>
      </span>
      {player ? <RarityChip ovr={player.ovr} rarity={player.rarity} size="sm" /> : null}
      <Button
        type="button"
        size="icon"
        variant="ghost"
        disabled={disabled}
        aria-label={m.dream_team_remove({ name })}
        onClick={onRemove}
        className="size-8"
      >
        <X aria-hidden />
      </Button>
    </li>
  )
}
