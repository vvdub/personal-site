import { useState, useEffect, useCallback, useRef } from 'react'
import { TOTAL_WARP_MS, LAND_MS } from '../../constants'
import { warpIntensity } from '../../helpers/warp'
import { WarpCanvas } from './WarpCanvas'
import { GlitchName } from './GlitchName'
import { GlitchBars } from './GlitchBars'
import './Intro.css'

/**
 * Two phases:
 *  - warp: everything ramps with `intensity` (0 → 1)
 *  - land: hard cut to paper; the name itself turns to ink and flies to
 *    exactly where the page's <h1> sits, so the handoff to the real page
 *    is one continuous object rather than a cut.
 */
export function Intro({ onLand, onComplete }: { onLand?: () => void; onComplete: () => void }) {
  const [intensity, setIntensity] = useState(0)
  const [phase, setPhase] = useState<'warp' | 'land'>('warp')
  const animRef = useRef(0)

  useEffect(() => {
    const start = performance.now()

    const tick = () => {
      const t = (performance.now() - start) / TOTAL_WARP_MS

      if (t >= 1) {
        setIntensity(1)
        setPhase('land')
        return
      }

      setIntensity(warpIntensity(t))
      animRef.current = requestAnimationFrame(tick)
    }

    animRef.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(animRef.current)
  }, [])

  const landing = phase === 'land'

  useEffect(() => {
    if (!landing) return
    onLand?.()
    const id = window.setTimeout(onComplete, LAND_MS)
    return () => clearTimeout(id)
  }, [landing, onLand, onComplete])

  // First skip jumps to the landing; a second one finishes it outright.
  const handleSkip = useCallback(() => {
    if (landing) {
      onComplete()
      return
    }
    cancelAnimationFrame(animRef.current)
    setPhase('land')
  }, [landing, onComplete])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        handleSkip()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [handleSkip])

  return (
    <div
      className={`intro ${landing ? 'intro--land' : ''}`}
      onClick={handleSkip}
    >
      {!landing && (
        <>
          <WarpCanvas intensity={intensity} />
          <div
            className="intro-scanlines"
            style={{ opacity: Math.min(intensity * 0.8, 0.5) }}
          />
          <GlitchBars intensity={intensity} />
        </>
      )}

      <GlitchName intensity={intensity} landing={landing} />

      {!landing && (
        <>
          <div
            className="intro-noise"
            style={{ opacity: 0.03 + intensity * 0.08 }}
          />
          <div className="intro-skip">click to skip</div>
        </>
      )}

      {landing && <div className="grain intro-grain" />}
    </div>
  )
}
