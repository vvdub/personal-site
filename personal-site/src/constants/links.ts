export interface SiteLink {
  /** Keyboard shortcut — always the label's first letter, shown as [L]inkedIn */
  key: string
  label: string
  href: string
  /** Opens in a new tab and is marked as the same person (rel="me") */
  external: boolean
}

export const LINKS: SiteLink[] = [
  { key: 'l', label: 'LinkedIn', href: 'https://www.linkedin.com/in/dustenpeterson/', external: true },
  { key: 'g', label: 'GitHub', href: 'https://github.com/vvdub', external: true },
  { key: 'm', label: 'Mail', href: 'mailto:dustenpeterson@gmail.com', external: false },
]

export const REPLAY_KEY = 'r'
export const EDITION_KEY = 'e'

export const SOURCE_URL = 'https://github.com/vvdub/personal-site'
