import katex from 'katex'
import 'katex/contrib/mhchem'
import 'katex/dist/katex.min.css'

function render(tex: string, displayMode: boolean) {
  // 数式の中の空欄 [[エ]] は枠つきの文字にする（例: 10^{-[[エ]]}）
  const withBlanks = tex.replace(/\[\[([^\]]+)\]\]/g, '\\boxed{\\text{$1}}')
  return katex.renderToString(withBlanks, { displayMode, throwOnError: false })
}

const isMath = (part: string) => part.startsWith('$') && part.endsWith('$') && part.length > 2
// 行頭に来てはいけない句読点・閉じ括弧。直前の数式と同じ塊にして単独で折り返さないようにする
const LEADING_PUNCT = /^[。、．，）」』】,.)]+/

/** $...$ をインライン数式として描画する文章 */
export function RichText({ text }: { text: string }) {
  const parts = text.split(/(\$[^$]+\$|\[\[[^\]]+\]\])/g)
  const nodes = []
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i]
    if (isMath(part)) {
      const next = parts[i + 1] ?? ''
      const punct = LEADING_PUNCT.exec(next)?.[0] ?? ''
      if (punct) parts[i + 1] = next.slice(punct.length)
      nodes.push(
        <span key={i} className="nowrap">
          <span dangerouslySetInnerHTML={{ __html: render(part.slice(1, -1), false) }} />
          {punct}
        </span>,
      )
    } else if (part.startsWith('[[') && part.endsWith(']]')) {
      nodes.push(<span key={i} className="blank-box">{part.slice(2, -2)}</span>)
    } else if (part) {
      nodes.push(<span key={i}>{part}</span>)
    }
  }
  return <span>{nodes}</span>
}

/** 独立行の数式 */
export function Tex({ tex }: { tex: string }) {
  return <div className="tex" dangerouslySetInnerHTML={{ __html: render(tex, true) }} />
}
