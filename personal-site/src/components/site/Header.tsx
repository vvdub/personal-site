import { REPLAY_KEY } from '../../constants/links'
import { BracketLogo } from './BracketLogo'
import { BinaryLabel } from './BinaryLabel'

export function Header({ onReplay }: { onReplay: () => void }) {
  return (
    <header className="topline">
      <button
        className="topline-logo-btn"
        onClick={onReplay}
        aria-label="Replay intro"
        aria-keyshortcuts={REPLAY_KEY}
        title={`Replay intro, with sound (${REPLAY_KEY.toUpperCase()})`}
      >
        <BracketLogo />
      </button>
      <BinaryLabel />
    </header>
  )
}
