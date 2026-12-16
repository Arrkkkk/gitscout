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
/** Lit squares brighten in the ink colour and keep only a hint of the rarity, so the card carries the colour and the ground stays neutral. */
const LIT_ALPHA = 0.42
const TINT_ALPHA = 0.18

/**
 * The home hero's texture on a canvas, drawn as a contribution calendar: squares near the pointer brighten with a
 * faint rarity tint, then ease back. They stay in their cells, as a calendar's would. At rest, with reduced motion
 * or on touch screens it is the plain grid.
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
    // Per square: centre x, centre y, current influence (eased toward the target each frame).
    let xs = new Float32Array(0)
    let ys = new Float32Array(0)
    let ks = new Float32Array(0)
    let ink = "#000"
    let tier = "#e9bf55"
    const pointer = { x: -1e4, y: -1e4 }
    let frame = 0
    let visible = true

    function readColors() {
      if (!canvas) return
      const style = getComputedStyle(canvas)
      ink = style.color
      tier = style.getPropertyValue("--tier").trim() || tier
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
        const linear = distance < REACH ? 1 - distance / REACH : 0
        const target = linear * linear
        const k = ks[i] ?? 0
        const next = k + (target - k) * 0.14
        ks[i] = Math.abs(target - next) < 0.002 ? target : next
        if (ks[i] !== target) moving = true
        if ((ks[i] ?? 0) > 0.01) {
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
        ctx.globalAlpha = BASE_ALPHA + k * LIT_ALPHA
        ctx.fillStyle = ink
        ctx.beginPath()
        ctx.roundRect(x - SIZE / 2, y - SIZE / 2, SIZE, SIZE, CORNER)
        ctx.fill()
        ctx.globalAlpha = k * TINT_ALPHA
        ctx.fillStyle = tier
        ctx.fill()
      }
      ctx.globalAlpha = 1
      return moving
    }

    let staleColors = false

    function loop() {
      if (staleColors) {
        staleColors = false
        readColors()
      }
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
    // "Another card" swaps the card while the squares may still be lit, and `:has()` then changes `--tier`;
    // the colour is re-read on the next frame instead of waiting for the squares to settle.
    const swap = new MutationObserver(() => {
      staleColors = true
    })
    const hero = canvas.closest(".home-hero")
    if (hero) {
      swap.observe(hero, {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: ["data-rarity"]
      })
    }
    window.addEventListener("pointermove", onMove, { passive: true })
    document.documentElement.addEventListener("pointerleave", onLeave)

    return () => {
      cancelAnimationFrame(frame)
      resize.disconnect()
      theme.disconnect()
      seen.disconnect()
      swap.disconnect()
      window.removeEventListener("pointermove", onMove)
      document.documentElement.removeEventListener("pointerleave", onLeave)
    }
  }, [])

  return <canvas ref={ref} aria-hidden className="home-hero-dots" />
}
