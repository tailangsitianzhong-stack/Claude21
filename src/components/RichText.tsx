import katex from 'katex'
import 'katex/contrib/mhchem'
import 'katex/dist/katex.min.css'

function render(tex: string, displayMode: boolean) {
  return katex.renderToString(tex, { displayMode, throwOnError: false })
}

/** $...$ をインライン数式として描画する文章 */
export function RichText({ text }: { text: string }) {
  const parts = text.split(/(\$[^$]+\$)/g)
  return (
    <span>
      {parts.map((part, i) =>
        part.startsWith('$') && part.endsWith('$') && part.length > 2 ? (
          <span key={i} dangerouslySetInnerHTML={{ __html: render(part.slice(1, -1), false) }} />
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </span>
  )
}

/** 独立行の数式 */
export function Tex({ tex }: { tex: string }) {
  return <div className="tex" dangerouslySetInnerHTML={{ __html: render(tex, true) }} />
}
