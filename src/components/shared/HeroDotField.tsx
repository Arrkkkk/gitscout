import { useEffect, useRef } from "react"

/** GitHub's contribution calendar in size: 10px squares 3px apart, with its small corner radius. */
const SIZE = 10
const GAP = 3
const PITCH = SIZE + GAP
const CORNER = 2
/** How far from the pointer squares react, in CSS px. */
const REACH = 180
/** Faint at rest: a square covers far more ground than a dot, so the grid stays a texture behind the text. */
const BASE_ALPHA = 0.045
/** An empty day under the pointer only brightens in the ink colour. */
const LIT_ALPHA = 0.3
/** How strong a lit square's green gets at the pointer itself. */
const GREEN_ALPHA = 1
/** GitHub's four contribution greens, lightest level first: one set for a dark ground, one for a light ground. */
const GREENS = {
  dark: ["#0e4429", "#006d32", "#26a641", "#39d353"],
  light: ["#9be9a8", "#40c463", "#30a14e", "#216e39"]
} as const
/** Out of 100 squares, how many are empty days and how many fall at each level, roughly as a busy calendar. */
const LEVEL_CUTS = [30, 60, 80, 92] as const

/** How far each square's own reach strays from `REACH`, so the lit patch has a ragged edge, not a circle. */
const REACH_SPREAD = 0.45

/** A fresh level, 0 (empty) to 4, drawn each time a square lights up, so no two passes look alike. */
function rollLevel(): number {
  const roll = Math.random() * 100
  const level = LEVEL_CUTS.findIndex((cut) => roll < cut)
  return level === -1 ? LEVEL_CUTS.length : level
}

/**
 * Whether the ink is light, so the ground under it is dark. The theme's colours are oklch, so the colour is
 * painted on one pixel and read back as RGB rather than parsed.
 */
function isLight(color: string): boolean {
  const probe = document.createElement("canvas").getContext("2d", { willReadFrequently: true })
  if (!probe) return true
  probe.fillStyle = color
  probe.fillRect(0, 0, 1, 1)
  const [r = 0, g = 0, b = 0] = probe.getImageData(0, 0, 1, 1).data
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 128
}

/**
 * The home hero's texture on a canvas, drawn as a contribution calendar: near the pointer the squares turn to
 * GitHub's greens, each its own level as on a real calendar, then ease back. They stay in their cells. At rest,
 * with reduced motion or on touch screens it is the plain grid.
 */
export function HeroDotField() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext("2d")
    if (!canvas || !ctx) return

    const interactive =
      !matchMedia("(prefers-reduced-motion: reduce)").matches &&
      matchMedia("(hover: hover)").matches

    let width = 0
    let height = 0
    // Per square: centre x, centre y, current influence (eased toward the target each frame), its level while lit
    // and its own reach.
    let xs = new Float32Array(0)
    let ys = new Float32Array(0)
    let ks = new Float32Array(0)
    let levels = new Uint8Array(0)
    let reaches = new Float32Array(0)
    let ink = "#000"
    let greens: readonly string[] = GREENS.dark
    const pointer = { x: -1e4, y: -1e4 }
    let frame = 0
    let visible = true

    function readColors() {
      if (!canvas) return
      const style = getComputedStyle(canvas)
      ink = style.color
      greens = isLight(ink) ? GREENS.dark : GREENS.light
    }

    function build() {
      if (!canvas || !ctx) return
      const rect = canvas.getBoundingClientRect()
      width = rect.width
      height = rect.height
      const dpr = Math.min(2, devicePixelRatio || 1)
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const cols = Math.ceil(width / PITCH)
      const rows = Math.ceil(height / PITCH)
      xs = new Float32Array(cols * rows)
      ys = new Float32Array(cols * rows)
      ks = new Float32Array(cols * rows)
      levels = new Uint8Array(cols * rows)
      reaches = new Float32Array(cols * rows)
      for (let i = 0; i < reaches.length; i++) {
        reaches[i] = REACH * (1 - REACH_SPREAD / 2 + Math.random() * REACH_SPREAD)
      }
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          const i = row * cols + col
          xs[i] = col * PITCH + PITCH / 2
          ys[i] = row * PITCH + PITCH / 2
        }
      }
    }

    // Returns whether any square is still easing, so the loop can stop when everything has settled.
    function draw() {
      if (!ctx) return false
      ctx.clearRect(0, 0, width, height)
      let moving = false

      // Resting squares go into one path and one fill; only the few near the pointer are drawn one by one.
      ctx.globalAlpha = BASE_ALPHA
      ctx.fillStyle = ink
      ctx.beginPath()
      const active: number[] = []
      for (let i = 0; i < xs.length; i++) {
        const x = xs[i] ?? 0
        const y = ys[i] ?? 0
        const distance = Math.hypot(x - pointer.x, y - pointer.y)
        const reach = reaches[i] ?? REACH
        const linear = distance < reach ? 1 - distance / reach : 0
        const target = linear ** 1.5
        const k = ks[i] ?? 0
        const next = k + (target - k) * 0.14
        ks[i] = Math.abs(target - next) < 0.002 ? target : next
        if (ks[i] !== target) moving = true
        if ((ks[i] ?? 0) > 0.01) {
          // A square that was dark picks a new level as it lights, so the greens differ on every pass.
          if (k <= 0.01) levels[i] = rollLevel()
          active.push(i)
          continue
        }
        ctx.roundRect(x - SIZE / 2, y - SIZE / 2, SIZE, SIZE, CORNER)
      }
      ctx.fill()

      for (const i of active) {
        const k = ks[i] ?? 0
        const x = xs[i] ?? 0
        const y = ys[i] ?? 0
        const level = levels[i] ?? 0
        ctx.beginPath()
        ctx.roundRect(x - SIZE / 2, y - SIZE / 2, SIZE, SIZE, CORNER)
        ctx.globalAlpha = BASE_ALPHA + (level === 0 ? k * LIT_ALPHA : 0)
        ctx.fillStyle = ink
        ctx.fill()
        if (level > 0) {
          ctx.globalAlpha = k * GREEN_ALPHA
          ctx.fillStyle = greens[level - 1] ?? ink
          ctx.fill()
        }
      }
      ctx.globalAlpha = 1
      return moving
    }

    function loop() {
      frame = visible && draw() ? requestAnimationFrame(loop) : 0
    }

    function kick() {
      if (!frame) {
        readColors()
        frame = requestAnimationFrame(loop)
      }
    }

    function redraw() {
      build()
      readColors()
      draw()
    }

    redraw()
    const resize = new ResizeObserver(redraw)
    resize.observe(canvas)
    // The theme switch changes `--foreground` through a class on <html>.
    const theme = new MutationObserver(() => {
      readColors()
      draw()
    })
    theme.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "data-theme"]
    })

    if (!interactive) {
      return () => {
        resize.disconnect()
        theme.disconnect()
      }
    }

    // The canvas sits behind the content with pointer-events off, so the pointer is tracked on the window.
    function onMove(event: PointerEvent) {
      if (!canvas || event.pointerType !== "mouse") return
      const rect = canvas.getBoundingClientRect()
      pointer.x = event.clientX - rect.left
      pointer.y = event.clientY - rect.top
      if (pointer.y > -REACH && pointer.y < height + REACH) kick()
    }
    function onLeave() {
      pointer.x = -1e4
      pointer.y = -1e4
      kick()
    }
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? true
      if (visible) kick()
    })
    seen.observe(canvas)
    window.addEventListener("pointermove", onMove, { passive: true })
    document.documentElement.addEventListener("pointerleave", onLeave)

    return () => {
      cancelAnimationFrame(frame)
      resize.disconnect()
      theme.disconnect()
      seen.disconnect()
      window.removeEventListener("pointermove", onMove)
      document.documentElement.removeEventListener("pointerleave", onLeave)
    }
  }, [])

  return <canvas ref={ref} aria-hidden className="home-hero-dots" />
}
