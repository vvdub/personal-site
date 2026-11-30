import { useState, useCallback, useEffect, useRef } from 'react'
import { Intro } from './components/intro'
import { Header, MainContent, Footer } from './components/site'
import { useEdition } from './hooks/useEdition'
import { useShortcuts } from './hooks/useShortcuts'
import { startWarpSound, type WarpSound } from './helpers/sound'
import './App.css'

const INTRO_SEEN_KEY = 'intro-seen'

const prefersReducedMotion =
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

// The intro plays once per browser session; the logo replays it on demand.
function introSeen() {
  try {
    return sessionStorage.getItem(INTRO_SEEN_KEY) === '1'
  } catch {
    return false
  }
}

const skipIntro = prefersReducedMotion || introSeen()

/** hidden: behind the intro · plain: normal reveal · landed: the intro's name just touched down */
type Entry = 'hidden' | 'plain' | 'landed'

function App() {
  const [showIntro, setShowIntro] = useState(!skipIntro)
  const [entry, setEntry] = useState<Entry>(skipIntro ? 'plain' : 'hidden')
  const [introKey, setIntroKey] = useState(0)
  const [landings, setLandings] = useState(0)
  const { edition, toggle: toggleEdition } = useEdition()
  const soundRef = useRef<WarpSound | null>(null)

  // index.html paints the first frame black when the intro is about to
  // play; once we've mounted (intro included) the page colour can return.
  useEffect(() => {
    document.documentElement.classList.remove('intro-pending')
  }, [])

  // Intro removal and page reveal happen in the same commit so the flying
  // name and the real <h1> swap without a frame in between.
  const handleIntroComplete = useCallback(() => {
    setShowIntro(false)
    setEntry('landed')
    setLandings((n) => n + 1)
    // the landing chord is left to ring out over the page
    soundRef.current = null
    try {
      sessionStorage.setItem(INTRO_SEEN_KEY, '1')
    } catch {
      // storage unavailable — the intro just plays again next load
    }
  }, [])

  const handleIntroLand = useCallback(() => {
    soundRef.current?.land()
  }, [])

  // A replay is a click, so the browser lets us play it with sound.
  const handleReplay = useCallback(() => {
    soundRef.current?.stop()
    soundRef.current = startWarpSound()
    setEntry('hidden')
    setIntroKey((k) => k + 1)
    setShowIntro(true)
  }, [])

  useShortcuts(!showIntro, { onReplay: handleReplay, onToggleEdition: toggleEdition })

  const pageClass = [
    'page',
    entry !== 'hidden' && 'page--visible',
    entry === 'landed' && 'page--landed',
  ].filter(Boolean).join(' ')

  return (
    <>
      {showIntro && (
        <Intro key={introKey} onLand={handleIntroLand} onComplete={handleIntroComplete} />
      )}

      <div className={pageClass}>
        <div className="grain" />
        <Header onReplay={handleReplay} />
        <MainContent landings={landings} />
        <Footer edition={edition} onToggleEdition={toggleEdition} />
      </div>
    </>
  )
}

export default App
