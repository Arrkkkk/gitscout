import { useEffect, useRef } from "react"

/** Same gate as the hover lift: a real pointer that hovers, and motion allowed. */
const TILT_QUERY = "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)"

/** The idle sway needs no pointer, so phones get it too; only reduced motion turns it off. */
const IDLE_QUERY = "(prefers-reduced-motion: no-preference)"

/** Largest turn on each axis; past ~12° the 320px card's text starts to smear. */
const MAX_TILT_X = 8
const MAX_TILT_Y = 10

/** Largest idle turn: 7° side to side, a shallower nod so the sway reads as a gentle drift. */
const IDLE_TILT_Y = 7
const IDLE_TILT_X = 4

/** The same reach as a share of the pointer's range, since the sway moves the pointer's 0–1 point. */
const IDLE_REACH_X = IDLE_TILT_Y / (2 * MAX_TILT_Y)
const IDLE_REACH_Y = IDLE_TILT_X / (2 * MAX_TILT_X)

/** The sway waits for the mount sweep to pass, then fades in so the first paint stays the resting pose. */
const IDLE_DELAY_MS = 1400
const IDLE_FADE_IN_MS = 1800

/**
 * The sway turns a few degrees over several seconds, so 30 updates a second look the same as 60 and halve the
 * restyle and repaint it costs a phone. The pointer still drives every frame.
 */
const IDLE_FRAME_MS = 1000 / 30

/** How slowly the card drifts back into the sway after the pointer leaves (time constant). */
const RETURN_TAU_MS = 700

/** The light's resting spot, the `@property` initial values in tailwind.css. */
const REST_LIGHT = { x: 0.35, y: 0.25 }

const LIGHT_PROPERTIES = ["--card-mx", "--card-my"] as const

/**
 * The card layers that read the light. It goes on them directly and its properties don't inherit: set on the
 * wrapper, every frame would restyle the whole card, which keeps a phone's main thread busy for as long as the
 * card sways.
 */
const LIGHT_TARGETS = ".scout-card-inner, .scout-card-finish, .scout-card-foil, .scout-card-glare"

const clamp = (value: number) => Math.min(1, Math.max(0, value))

type Point = { x: number; y: number }

type CardTiltOptions = {
  /** Sway gently on its own while no pointer is on the card. */
  idle?: boolean
}

/**
 * Tilts a showcase card toward the pointer and moves its light with it. Once per frame, without React state,
 * the turn goes to the inner layer's `transform` and the light to `--card-mx`/`--card-my` on the layers that
 * draw it, so a moving pointer never re-renders or restyles the whole card. When the pointer leaves, the
 * variables are cleared and the card settles back to its resting pose, the same one downloads show.
 * With `idle`, the card instead keeps swaying slowly on its own and eases back into that sway after
 * the pointer leaves; the loop pauses while the card is off screen or the tab is hidden.
 */
export function useCardTilt<T extends HTMLElement>({ idle = false }: CardTiltOptions = {}) {
  const ref = useRef<T>(null)

  useEffect(() => {
    const node = ref.current
    const inner = node?.querySelector<HTMLElement>(".card-tilt-inner")
    if (!node || !inner || typeof window.matchMedia !== "function") return

    const canTilt = window.matchMedia(TILT_QUERY).matches
    const canIdle = idle && window.matchMedia(IDLE_QUERY).matches
    if (!canTilt && !canIdle) return

    let frame = 0
    let pointer: Point | null = null
    // Where the card points now, in the card's 0–1 space; the idle loop eases this toward its path.
    let current: Point = { x: 0.5, y: 0.5 }
    let lastTime = 0
    let lastIdleWrite = 0
    let visible = true
    const start = performance.now()

    // Rises with the idle fade-in; the pointer sets it to 1 so a later return never dims the sway.
    let presence = 0

    // "Another card" swaps the card inside the wrapper, so the layers are found again once they are gone.
    let lightTargets: HTMLElement[] = []
    const layers = () => {
      if (!lightTargets[0]?.isConnected) {
        lightTargets = [...node.querySelectorAll<HTMLElement>(LIGHT_TARGETS)]
      }
      return lightTargets
    }

    const write = ({ x, y }: Point, light: Point = { x, y }) => {
      const mx = `${(light.x * 100).toFixed(1)}%`
      const my = `${(light.y * 100).toFixed(1)}%`
      for (const layer of layers()) {
        layer.style.setProperty("--card-mx", mx)
        layer.style.setProperty("--card-my", my)
      }
      const rx = ((0.5 - y) * 2 * MAX_TILT_X).toFixed(2)
      const ry = ((x - 0.5) * 2 * MAX_TILT_Y).toFixed(2)
      inner.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`
    }

    const clear = () => {
      for (const layer of lightTargets) {
        for (const property of LIGHT_PROPERTIES) layer.style.removeProperty(property)
      }
      lightTargets = []
      inner.style.removeProperty("transform")
    }

    const idlePoint = (now: number): Point => {
      const elapsed = now - start - IDLE_DELAY_MS
      const amount = clamp(elapsed / IDLE_FADE_IN_MS)
      // Smoothstep, so the sway starts without a jolt.
      const eased = amount * amount * (3 - 2 * amount)
      presence = Math.max(presence, eased)
      const t = Math.max(0, elapsed) / 1000
      // Two unrelated periods (~8 s and ~11 s) trace a slow figure that does not visibly repeat.
      return {
        x: 0.5 + Math.sin(t * 0.78) * IDLE_REACH_X * eased,
        y: 0.5 + Math.sin(t * 0.57 + 1.1) * IDLE_REACH_Y * eased
      }
    }

    const toCard = (point: Point): Point => {
      // Measured on every frame: phones zoom the card and the page may have scrolled.
      const rect = node.getBoundingClientRect()
      return {
        x: clamp((point.x - rect.left) / rect.width),
        y: clamp((point.y - rect.top) / rect.height)
      }
    }

    const tick = (now: number) => {
      frame = 0
      const dt = lastTime ? Math.min(now - lastTime, 100) : 16
      lastTime = now

      if (pointer) {
        presence = 1
        current = toCard(pointer)
        write(current)
      } else if (canIdle) {
        // A small allowance so a 60 Hz screen lands on every other frame, not every third.
        if (now - lastIdleWrite < IDLE_FRAME_MS - 4) {
          schedule()
          return
        }
        // The ease covers the whole time since the last write, skipped frame included.
        const idleDt = lastIdleWrite ? Math.min(now - lastIdleWrite, 100) : dt
        lastIdleWrite = now
        const target = idlePoint(now)
        const ease = 1 - Math.exp(-idleDt / RETURN_TAU_MS)
        current = {
          x: current.x + (target.x - current.x) * ease,
          y: current.y + (target.y - current.y) * ease
        }
        // Until the sway has faded in, the light glides out of its resting spot instead of jumping.
        if (presence > 0) {
          write(current, {
            x: REST_LIGHT.x + (current.x - REST_LIGHT.x) * presence,
            y: REST_LIGHT.y + (current.y - REST_LIGHT.y) * presence
          })
        }
      } else {
        return
      }
      schedule()
    }

    const schedule = () => {
      if (frame) return
      // The idle loop sleeps off screen; pointer moves still schedule their own frame.
      if (!pointer && (!visible || document.hidden)) {
        lastTime = 0
        lastIdleWrite = 0
        return
      }
      frame = requestAnimationFrame(tick)
    }

    const move = (event: PointerEvent) => {
      // Touch has no hover: a tap should not freeze the idle sway on the tapped spot.
      if (!canTilt || event.pointerType !== "mouse") return
      pointer = { x: event.clientX, y: event.clientY }
      node.dataset.tilting = ""
      delete node.dataset.idle
      schedule()
    }

    const leave = () => {
      if (!pointer) return
      pointer = null
      delete node.dataset.tilting
      if (canIdle) {
        node.dataset.idle = ""
        schedule()
        return
      }
      cancelAnimationFrame(frame)
      frame = 0
      clear()
    }

    const onVisibility = () => schedule()

    const observer =
      canIdle && typeof IntersectionObserver === "function"
        ? new IntersectionObserver(([entry]) => {
            visible = entry?.isIntersecting ?? true
            schedule()
          })
        : null

    node.addEventListener("pointermove", move, { passive: true })
    node.addEventListener("pointerleave", leave)
    if (canIdle) {
      node.dataset.idle = ""
      observer?.observe(node)
      document.addEventListener("visibilitychange", onVisibility)
      schedule()
    }

    return () => {
      node.removeEventListener("pointermove", move)
      node.removeEventListener("pointerleave", leave)
      document.removeEventListener("visibilitychange", onVisibility)
      observer?.disconnect()
      cancelAnimationFrame(frame)
      delete node.dataset.tilting
      delete node.dataset.idle
      clear()
    }
  }, [idle])

  return ref
}
