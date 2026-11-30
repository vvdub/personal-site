import { Fragment } from 'react'
import { LINKS } from '../../constants/links'
import { GhostName } from './GhostName'
import { KeyLabel } from './KeyLabel'

export function MainContent({ landings }: { landings: number }) {
  return (
    <main className="content">
      <div className="name-block">
        <GhostName landings={landings} />
      </div>

      <div className="rule" />

      <div className="meta">
        <p className="role">Building software, end to end.</p>
      </div>

      <nav className="links">
        {LINKS.map((link, i) => (
          <Fragment key={link.key}>
            {i > 0 && <span className="link-sep" aria-hidden="true">/</span>}
            <a
              href={link.href}
              aria-label={link.label}
              aria-keyshortcuts={link.key}
              {...(link.external && { target: '_blank', rel: 'me noopener noreferrer' })}
            >
              <KeyLabel label={link.label} />
            </a>
          </Fragment>
        ))}
      </nav>
    </main>
  )
}
