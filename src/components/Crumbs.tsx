import type { Nav } from '../lib/useNav'

export type Go = (n: Nav, opts?: { replace?: boolean }) => void

/** ホーム › 数学 › … のパンくず。各項目をタップするとその階層に戻れる */
export function Crumbs({ items, go }: { items: { label: string; to: Nav }[]; go: Go }) {
  return (
    <nav className="crumbs" aria-label="現在の位置">
      {items.map((it, i) => (
        <span key={`${i}-${it.label}`} className="crumb-wrap">
          {i > 0 && <span className="sep">›</span>}
          {i === items.length - 1 ? (
            <span className="crumb now">{it.label}</span>
          ) : (
            <button className="crumb" onClick={() => go(it.to)}>{it.label}</button>
          )}
        </span>
      ))}
    </nav>
  )
}
