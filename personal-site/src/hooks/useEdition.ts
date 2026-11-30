import { useState, useEffect, useCallback } from 'react'

export type Edition = 'day' | 'night'

const STORAGE_KEY = 'edition'

// Keep in sync with the inline script in index.html, which applies the
// edition before first paint.
function editionByClock(): Edition {
  const hour = new Date().getHours()
  return hour >= 19 || hour < 6 ? 'night' : 'day'
}

function storedEdition(): Edition | null {
  try {
    const value = sessionStorage.getItem(STORAGE_KEY)
    return value === 'day' || value === 'night' ? value : null
  } catch {
    return null
  }
}

/**
 * The page prints a day edition (ink on paper) and, after dark by the
 * visitor's own clock, its negative. A manual switch wins for the session.
 */
export function useEdition() {
  const [override, setOverride] = useState<Edition | null>(storedEdition)
  const [clock, setClock] = useState<Edition>(editionByClock)

  useEffect(() => {
    const id = window.setInterval(() => setClock(editionByClock()), 30_000)
    return () => clearInterval(id)
  }, [])

  const edition = override ?? clock

  useEffect(() => {
    document.documentElement.dataset.edition = edition
    const paper = getComputedStyle(document.documentElement).getPropertyValue('--paper-target').trim()
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', paper)
  }, [edition])

  const toggle = useCallback(() => {
    const next: Edition = edition === 'night' ? 'day' : 'night'
    setOverride(next)
    try {
      sessionStorage.setItem(STORAGE_KEY, next)
    } catch {
      // storage unavailable — the switch just won't survive a reload
    }
  }, [edition])

  return { edition, toggle }
}
