import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { LINKS, REPLAY_KEY, EDITION_KEY, SOURCE_URL } from './constants/links'

// For whoever opens the console
const keys = [
  ...LINKS.map((l) => `${l.key.toUpperCase()}  ${l.label}`),
  `${REPLAY_KEY.toUpperCase()}  Replay the intro, with sound`,
  `${EDITION_KEY.toUpperCase()}  Day / night edition`,
].join('\n')
console.log(
  `%cDusten Peterson%c\nBuilding software, end to end.\n\nKeys\n${keys}\n\nSource\n${SOURCE_URL}`,
  'font: 400 44px "Bebas Neue", sans-serif; letter-spacing: -0.02em',
  'font: 12px/1.7 "Space Mono", monospace',
)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
