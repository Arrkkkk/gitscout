type FlagImageProps = {
  /** A flag address from `COUNTRY_FLAG_URLS` or `TEAM_COUNTRY_FLAG_URLS`. */
  src: string
  /** The country's name where the flag alone names it; omitted, the flag is decorative. */
  label?: string
  title?: string
  className?: string
  /** "eager" for flags captured off screen, where a lazy one may never load. */
  loading?: "lazy" | "eager"
}

/** A country flag as a static SVG file, so the flags stay out of the JavaScript bundle. */
export function FlagImage({ src, label, title, className, loading = "lazy" }: FlagImageProps) {
  return (
    <img
      src={src}
      alt={label ?? ""}
      title={title}
      // The 3:2 size holds the flag's width before it loads and while it is off screen.
      width={30}
      height={20}
      loading={loading}
      decoding="async"
      draggable={false}
      // React preloads the first images that are neither lazy nor low priority; a flag never earns one.
      fetchPriority="low"
      className={className}
    />
  )
}
