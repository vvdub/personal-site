import { useEffect } from 'react'
import { LINKS, REPLAY_KEY, EDITION_KEY } from '../constants/links'

/**
 * Single-key shortcuts for the page: a letter per link, plus replay and
 * edition. Ignored while a modifier is held (so Cmd+R still reloads) and
 * while `enabled` is false (the intro owns the keyboard then).
 */
export function useShortcuts(
  enabled: boolean,
  { onReplay, onToggleEdition }: { onReplay: () => void; onToggleEdition: () => void },
) {
  useEffect(() => {
    if (!enabled) return

    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return
      const key = e.key.toLowerCase()

      if (key === REPLAY_KEY) {
        onReplay()
      } else if (key === EDITION_KEY) {
        onToggleEdition()
      } else {
        const link = LINKS.find((l) => l.key === key)
        if (!link) return
        if (link.external) window.open(link.href, '_blank', 'noopener,noreferrer')
        else window.location.href = link.href
      }
      e.preventDefault()
    }

    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [enabled, onReplay, onToggleEdition])
}
