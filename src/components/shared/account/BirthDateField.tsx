import { useState } from "react"

import { CalendarDays } from "lucide-react"
import { enUS, tr } from "react-day-picker/locale"

import { FIELD_TRIGGER_CLASS } from "@/constants/form.constants"

import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import * as m from "@/paraglide/messages.js"
import { getLocale } from "@/paraglide/runtime.js"

/** Selectable age range; the server enforces the same limit. GitHub doesn't allow accounts under 13. */
const AGE_RANGE = { min: 13, max: 100 } as const

/** Turns a "YYYY-MM-DD" string into local midnight so the time zone can't shift the day. */
function parseDay(value: string): Date | undefined {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return undefined
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
}

const pad = (part: number) => String(part).padStart(2, "0")

/** Turns the day picked in the calendar into the "YYYY-MM-DD" format that gets stored. */
const formatDay = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`

type BirthDateFieldProps = {
  /** "YYYY-MM-DD" or an empty string. */
  value: string
  onChange: (value: string) => void
  disabled: boolean
  /** Id of a hint under the field, if there is one. */
  describedBy?: string
}

/**
 * Birth date picker: the button opens a calendar. The month and year lists in the header jump between years
 * in one click; dates under 13 years old and over 100 years old can't be picked.
 */
export function BirthDateField({ value, onChange, disabled, describedBy }: BirthDateFieldProps) {
  const [open, setOpen] = useState(false)
  const locale = getLocale() === "tr" ? tr : enUS
  const selected = parseDay(value)
  const year = new Date().getFullYear()
  const earliest = new Date(year - AGE_RANGE.max, 0, 1)
  const latest = new Date(year - AGE_RANGE.min, 11, 31)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        type="button"
        disabled={disabled}
        aria-labelledby="birth-label birth-value"
        aria-describedby={describedBy}
        className={FIELD_TRIGGER_CLASS}
      >
        <span id="birth-value" className={selected ? undefined : "text-muted-foreground"}>
          {selected
            ? new Intl.DateTimeFormat(getLocale(), { dateStyle: "long" }).format(selected)
            : m.birth_date_pick()}
        </span>
        <CalendarDays aria-hidden className="text-muted-foreground" />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-0">
        <Calendar
          mode="single"
          locale={locale}
          captionLayout="dropdown"
          selected={selected}
          defaultMonth={selected ?? new Date(year - 25, 0, 1)}
          startMonth={earliest}
          endMonth={latest}
          disabled={{ before: earliest, after: latest }}
          onSelect={(date) => {
            if (!date) return
            onChange(formatDay(date))
            setOpen(false)
          }}
        />
      </PopoverContent>
    </Popover>
  )
}
