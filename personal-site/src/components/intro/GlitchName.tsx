import { useState, useEffect, useLayoutEffect, useRef } from 'react'
import { LAND_MS } from '../../constants'
import { corruptText } from '../../helpers/glitch'

const FIRST = 'DUSTEN'
const LAST = 'PETERSON'

export function GlitchName({ intensity, landing }: { intensity: number; landing: boolean }) {
  const [glitchedFirst, setGlitchedFirst] = useState(FIRST)
  const [glitchedLast, setGlitchedLast] = useState(LAST)
  const [sliceOffset, setSliceOffset] = useState(0)
  const intensityRef = useRef(intensity)
  const landingRef = useRef(landing)
  const firstRef = useRef<HTMLSpanElement>(null)
  const lastRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    intensityRef.current = intensity
    landingRef.current = landing
  }, [intensity, landing])

  useEffect(() => {
    const interval = setInterval(() => {
      const t = intensityRef.current
      if (t < 0.05 || landingRef.current) return

      const corruptionChance = Math.min(t * t * 1.2, 0.85)

      setGlitchedFirst(corruptText(FIRST, corruptionChance))
      setGlitchedLast(corruptText(LAST, corruptionChance))

      if (t > 0.2 && Math.random() < t * 0.7) {
        setSliceOffset((Math.random() - 0.5) * t * 60)
      } else {
        setSliceOffset(0)
      }
    }, 30)

    return () => clearInterval(interval)
  }, [])

  // Landing: fly each line from where it is to where the page's <h1> line
  // sits (FLIP). React renders these spans with no inline transform while
  // landing, so the styles set here are ours to own.
  useLayoutEffect(() => {
    if (!landing) return
    const targets = document.querySelectorAll<HTMLElement>('[data-name-target] .name-line')
    const lines = [firstRef.current, lastRef.current]

    lines.forEach((el, i) => {
      const target = targets[i]
      if (!el || !target) return
      const from = el.getBoundingClientRect() // also flushes the un-transformed state
      const to = target.getBoundingClientRect()
      if (!from.height || !to.height) return
      const scale = to.height / from.height
      el.style.transformOrigin = '0 0'
      el.style.transition = `transform ${LAND_MS - 100}ms cubic-bezier(0.16, 1, 0.3, 1)`
      el.style.transform = `translate(${to.left - from.left}px, ${to.top - from.top}px) scale(${scale})`
    })
  }, [landing])

  const first = landing ? FIRST : glitchedFirst
  const last = landing ? LAST : glitchedLast

  const chromX = intensity * 18
  const chromY = intensity * 8

  const visible = landing || intensity > 0.02

  const firstSlice = intensity > 0.3 ? sliceOffset * 0.7 : 0
  const lastSlice = intensity > 0.3 ? -sliceOffset : 0

  return (
    <div
      className="glitch-name-wrap"
      style={{ opacity: visible ? 1 : 0 }}
    >
      {!landing && (
        <>
          <div
            className="glitch-name glitch-name--red"
            style={{
              transform: `translate(${chromX}px, ${-chromY}px)`,
              opacity: Math.min(intensity * 2, 0.8),
            }}
          >
            <span className="glitch-name-line" style={{ transform: `translateX(${firstSlice * 0.5}px)` }}>{first}</span>
            <span className="glitch-name-line" style={{ transform: `translateX(${lastSlice * 0.5}px)` }}>{last}</span>
          </div>

          <div
            className="glitch-name glitch-name--blue"
            style={{
              transform: `translate(${-chromX}px, ${chromY}px)`,
              opacity: Math.min(intensity * 2, 0.8),
            }}
          >
            <span className="glitch-name-line" style={{ transform: `translateX(${-firstSlice * 0.5}px)` }}>{first}</span>
            <span className="glitch-name-line" style={{ transform: `translateX(${-lastSlice * 0.5}px)` }}>{last}</span>
          </div>
        </>
      )}

      <div className="glitch-name glitch-name--main">
        <span
          ref={firstRef}
          className="glitch-name-line"
          style={landing ? undefined : { transform: `translateX(${firstSlice}px)` }}
        >
          {first}
        </span>
        <span
          ref={lastRef}
          className="glitch-name-line"
          style={landing ? undefined : { transform: `translateX(${lastSlice}px)` }}
        >
          {last}
        </span>
      </div>
    </div>
  )
}
