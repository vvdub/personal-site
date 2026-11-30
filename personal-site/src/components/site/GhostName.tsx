import { useState, useEffect, useCallback, useRef } from 'react'
import { corruptText } from '../../helpers/glitch'

const FIRST = 'Dusten'
const LAST = 'Peterson'
const BURST_TICKS = 6
const BURST_TICK_MS = 40

// Pointer parallax: how far (px) the colour plates drift at the viewport edge,
// and the spring that carries them there (underdamped, so they overshoot a
// touch and settle).
const DRIFT_X = 5
const DRIFT_Y = 3
const SPRING_STIFFNESS = 130
const SPRING_DAMPING = 13

/**
 * The name as letterpress type that never fully settled after the intro:
 * every so often (and on hover, and the moment the intro lands) the magenta
 * and cyan plates slip out of register for ~240ms and a few characters
 * corrupt, then it snaps back. Between bursts the plates lean with the cursor.
 */
export function GhostName({ landings }: { landings: number }) {
  const [lines, setLines] = useState<[string, string]>([FIRST, LAST])
  const [slip, setSlip] = useState({ x: 0, y: 0 })
  const [ghost, setGhost] = useState(false)
  const rootRef = useRef<HTMLHeadingElement>(null)
  const burstingRef = useRef(false)
  const intervalRef = useRef(0)
  const reducedRef = useRef(false)

  useEffect(() => {
    reducedRef.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  }, [])

  const burst = useCallback(() => {
    if (burstingRef.current || reducedRef.current) return
    burstingRef.current = true
    setGhost(true)

    let ticks = 0
    intervalRef.current = window.setInterval(() => {
      ticks++
      if (ticks >= BURST_TICKS) {
        clearInterval(intervalRef.current)
        setLines([FIRST, LAST])
        setSlip({ x: 0, y: 0 })
        setGhost(false)
        burstingRef.current = false
        return
      }
      setLines([corruptText(FIRST, 0.22), corruptText(LAST, 0.22)])
      setSlip({
        x: (Math.random() - 0.5) * 22,
        y: (Math.random() - 0.5) * 7,
      })
    }, BURST_TICK_MS)
  }, [])

  // Idle relapses on a loose 7–16s rhythm
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let timeout = 0
    const schedule = () => {
      timeout = window.setTimeout(() => {
        burst()
        schedule()
      }, 7000 + Math.random() * 9000)
    }
    schedule()
    return () => {
      clearTimeout(timeout)
      clearInterval(intervalRef.current)
    }
  }, [burst])

  // Impact: one slip of the plates a beat after the intro's name touches down
  useEffect(() => {
    if (landings === 0) return
    const id = window.setTimeout(burst, 60)
    return () => clearTimeout(id)
  }, [landings, burst])

  // Plates lean with the cursor. Written straight to CSS variables so a
  // moving mouse never re-renders React.
  useEffect(() => {
    const el = rootRef.current
    if (!el) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    if (!window.matchMedia('(pointer: fine)').matches) return

    let tx = 0, ty = 0
    let x = 0, y = 0
    let vx = 0, vy = 0
    let raf = 0
    let last = 0

    const step = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.032)
      last = now
      vx += (SPRING_STIFFNESS * (tx - x) - SPRING_DAMPING * vx) * dt
      vy += (SPRING_STIFFNESS * (ty - y) - SPRING_DAMPING * vy) * dt
      x += vx * dt
      y += vy * dt

      const resting =
        Math.abs(tx - x) < 0.01 && Math.abs(ty - y) < 0.01 &&
        Math.abs(vx) < 0.01 && Math.abs(vy) < 0.01
      if (resting) {
        x = tx
        y = ty
      }

      el.style.setProperty('--drift-x', `${x.toFixed(2)}px`)
      el.style.setProperty('--drift-y', `${y.toFixed(2)}px`)
      // Plates sit dead-on behind the ink at rest; fade them in as they part
      el.style.setProperty('--drift-ink', Math.min(Math.hypot(x, y) / 1.5, 1).toFixed(3))

      raf = resting ? 0 : requestAnimationFrame(step)
    }

    const wake = () => {
      if (raf) return
      last = performance.now()
      raf = requestAnimationFrame(step)
    }

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return
      tx = (e.clientX / window.innerWidth - 0.5) * 2 * DRIFT_X
      ty = (e.clientY / window.innerHeight - 0.5) * 2 * DRIFT_Y
      wake()
    }
    const onLeave = () => {
      tx = 0
      ty = 0
      wake()
    }

    const root = document.documentElement
    window.addEventListener('pointermove', onMove, { passive: true })
    root.addEventListener('pointerleave', onLeave)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onMove)
      root.removeEventListener('pointerleave', onLeave)
    }
  }, [])

  return (
    <h1
      ref={rootRef}
      className={`name ${ghost ? 'name--ghost' : ''}`}
      aria-label={`${FIRST} ${LAST}`}
      onMouseEnter={burst}
    >
      <span
        className="name-plate name-plate--magenta"
        aria-hidden="true"
        style={{
          transform: `translate(calc(var(--drift-x) + ${slip.x}px), calc(var(--drift-y) + ${slip.y}px))`,
        }}
      >
        <span className="name-line">{lines[0]}</span>
        <span className="name-line">{lines[1]}</span>
      </span>
      <span
        className="name-plate name-plate--cyan"
        aria-hidden="true"
        style={{
          transform: `translate(calc(var(--drift-x) * -1 + ${-slip.x}px), calc(var(--drift-y) * -0.6 + ${-slip.y * 0.6}px))`,
        }}
      >
        <span className="name-line">{lines[0]}</span>
        <span className="name-line">{lines[1]}</span>
      </span>
      <span className="name-plate name-plate--ink" aria-hidden="true" data-name-target>
        <span className="name-line">{lines[0]}</span>
        <span className="name-line">{lines[1]}</span>
      </span>
    </h1>
  )
}
