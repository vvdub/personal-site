import { useState, useEffect } from 'react'
import type { Edition } from '../../hooks/useEdition'
import { EDITION_KEY } from '../../constants/links'
import { KeyLabel } from './KeyLabel'

const formatTime = (d: Date) =>
  d.toLocaleTimeString('en-GB', { hour12: false })

export function Footer({ edition, onToggleEdition }: { edition: Edition; onToggleEdition: () => void }) {
  const [time, setTime] = useState(() => formatTime(new Date()))

  useEffect(() => {
    const interval = setInterval(() => setTime(formatTime(new Date())), 1000)
    return () => clearInterval(interval)
  }, [])

  const other = edition === 'night' ? 'day' : 'night'

  return (
    <footer className="bottomline">
      <button
        className="bottomline-mark bottomline-edition"
        onClick={onToggleEdition}
        aria-label={`${edition} edition. Switch to ${other} edition`}
        aria-keyshortcuts={EDITION_KEY}
        title={`Switch to ${other} edition (${EDITION_KEY.toUpperCase()})`}
      >
        {edition} <KeyLabel label="edition" />
      </button>
      <span className="bottomline-mark">Local {time}</span>
      <span className="bottomline-mark">&copy; {new Date().getFullYear()}</span>
    </footer>
  )
}
