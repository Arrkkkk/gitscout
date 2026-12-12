type DuelEmptySideProps = {
  inputId: string
  text: string
}

/** A quiet slot facing the picked card; clicking it focuses that side's search box. */
export function DuelEmptySide({ inputId, text }: DuelEmptySideProps) {
  return (
    <button
      type="button"
      onClick={() => document.getElementById(inputId)?.focus()}
      className="flex h-full min-h-56 w-full cursor-pointer items-center justify-center rounded-2xl border-2 border-dashed border-border px-4 text-center text-sm text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring lg:min-h-120 lg:rounded-[28px]"
    >
      {text}
    </button>
  )
}
