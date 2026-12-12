import { CountUp } from "@/features/recaps/components/CountUp"

/** A number counting up for the eye; screen readers get only its final value. */
export function SeasonStoryCount({
  value,
  format,
  still
}: {
  value: number
  format: (value: number) => string
  /** A saved screen shows the final number at once. */
  still: boolean
}) {
  if (still) return format(value)
  return (
    <>
      <span aria-hidden>
        <CountUp value={value} format={format} delay={250} />
      </span>
      <span className="sr-only">{format(value)}</span>
    </>
  )
}
