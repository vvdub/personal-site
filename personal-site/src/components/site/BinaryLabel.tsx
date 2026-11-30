import { useState, useEffect, useRef, useCallback } from 'react'

const TEXT = 'DP'
const BYTES = [...TEXT].map((ch) => ch.charCodeAt(0).toString(2).padStart(8, '0'))
const SCRAMBLE_TICKS = 5
const SCRAMBLE_TICK_MS = 45

const randomByte = () =>
  Array.from({ length: 8 }, () => (Math.random() < 0.5 ? '0' : '1')).join('')

/**
 * The initials in binary. Hover (or tap) and each byte scrambles, then
 * resolves to the letter it encodes.
 */
export function BinaryLabel() {
  const [cells, setCells] = useState(BYTES)
  const intervalRef = useRef(0)

  const resolveTo = useCallback((target: string[]) => {
    clearInterval(intervalRef.current)
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setCells(target)
      return
    }
    let ticks = 0
    intervalRef.current = window.setInterval(() => {
      ticks++
      if (ticks >= SCRAMBLE_TICKS) {
        clearInterval(intervalRef.current)
        setCells(target)
        return
      }
      setCells(BYTES.map(randomByte))
    }, SCRAMBLE_TICK_MS)
  }, [])

  useEffect(() => () => clearInterval(intervalRef.current), [])

  return (
    <span
      className="topline-label"
      role="img"
      aria-label={`${TEXT} in binary`}
      onPointerEnter={() => resolveTo([...TEXT])}
      onPointerLeave={() => resolveTo(BYTES)}
    >
      {cells.join(' ')}
    </span>
  )
}
