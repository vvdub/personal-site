/**
 * A label whose shortcut letter is bracketed — [L]inkedIn — echoing the
 * bracket logo. The brackets only show on devices with a keyboard (see
 * .key-bracket in App.css); give the parent an aria-label so they're
 * never read out.
 */
export function KeyLabel({ label, at = 0 }: { label: string; at?: number }) {
  return (
    <>
      {label.slice(0, at)}
      <span className="key-bracket">[</span>
      {label[at]}
      <span className="key-bracket">]</span>
      {label.slice(at + 1)}
    </>
  )
}
