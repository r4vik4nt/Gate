import type { ReactNode } from 'react'

// Small Markdown renderer for built-in study notes: headings, paragraphs, lists,
// tables, images, block quotes, **bold** and `code`. No HTML is ever injected.

export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')

function inline(text: string): ReactNode[] {
  const out: ReactNode[] = []
  const re = /(\*\*[^*]+\*\*|`[^`]+`)/g
  let last = 0, m: RegExpExecArray | null, k = 0
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index))
    const t = m[0]
    out.push(t.startsWith('**') ? <strong key={k++} className="font-semibold text-ink">{t.slice(2, -2)}</strong> : <code key={k++} className="rounded bg-sunken px-1 font-mono text-[0.9em]">{t.slice(1, -1)}</code>)
    last = m.index + t.length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

export function headingsOf(md: string) {
  return md.split('\n').filter((l) => l.startsWith('## ')).map((l) => ({ id: slug(l.slice(3)), text: l.slice(3) }))
}

export function Markdown({ md, base = '' }: { md: string; base?: string }) {
  const lines = md.split('\n')
  const blocks: ReactNode[] = []
  let i = 0, key = 0
  const cells = (l: string) => l.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim())
  while (i < lines.length) {
    const l = lines[i]
    if (!l.trim()) { i++; continue }
    if (l.startsWith('# ')) { i++; continue } // title is shown by the page
    if (l.startsWith('## ')) { blocks.push(<h2 key={key++} id={slug(l.slice(3))} className="scroll-mt-20 pt-4 text-lg font-semibold">{inline(l.slice(3))}</h2>); i++; continue }
    if (l.startsWith('### ')) { blocks.push(<h3 key={key++} className="pt-2 text-[15px] font-semibold">{inline(l.slice(4))}</h3>); i++; continue }
    const img = l.match(/^!\[(.*)\]\((.*)\)\s*$/)
    if (img) {
      blocks.push(
        <figure key={key++} className="overflow-hidden rounded-xl border border-line bg-white">
          <img src={base + img[2]} alt={img[1]} loading="lazy" className="w-full" />
          <figcaption className="border-t border-line bg-sunken px-3 py-1.5 text-xs text-muted">{img[1]}</figcaption>
        </figure>)
      i++; continue
    }
    if (l.trim().startsWith('|')) {
      const rows: string[][] = []
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        if (!/^\|?\s*:?-{2,}/.test(lines[i].trim().replace(/^\|/, ''))) rows.push(cells(lines[i]))
        i++
      }
      const [head, ...body] = rows
      blocks.push(
        <div key={key++} className="overflow-x-auto rounded-xl border border-line">
          <table className="w-full text-sm">
            <thead className="bg-sunken text-left text-xs text-muted"><tr>{head.map((c, j) => <th key={j} className="px-3 py-2 font-medium">{inline(c)}</th>)}</tr></thead>
            <tbody className="divide-y divide-line">{body.map((r, ri) => <tr key={ri}>{r.map((c, j) => <td key={j} className={j === 0 ? 'px-3 py-2 font-medium' : 'px-3 py-2'}>{inline(c)}</td>)}</tr>)}</tbody>
          </table>
        </div>)
      continue
    }
    if (/^\s*[-*] /.test(l) || /^\s*\d+\. /.test(l)) {
      const ordered = /^\s*\d+\. /.test(l)
      const items: string[] = []
      while (i < lines.length && (ordered ? /^\s*\d+\. /.test(lines[i]) : /^\s*[-*] /.test(lines[i]))) { items.push(lines[i].replace(/^\s*([-*]|\d+\.) /, '')); i++ }
      const cls = 'space-y-1.5 pl-5 ' + (ordered ? 'list-decimal' : 'list-disc')
      const lis = items.map((t, j) => <li key={j}>{inline(t)}</li>)
      blocks.push(ordered ? <ol key={key++} className={cls}>{lis}</ol> : <ul key={key++} className={cls}>{lis}</ul>)
      continue
    }
    if (l.startsWith('> ')) {
      const buf: string[] = []
      while (i < lines.length && lines[i].startsWith('> ')) { buf.push(lines[i].slice(2)); i++ }
      blocks.push(<div key={key++} className="rounded-xl border-l-4 border-brand-600 bg-brand-50 px-4 py-3 dark:bg-brand-500/10">{inline(buf.join(' '))}</div>)
      continue
    }
    const buf: string[] = []
    while (i < lines.length && lines[i].trim() && !/^(#|!\[|\||>\s|\s*[-*] |\s*\d+\. )/.test(lines[i])) { buf.push(lines[i]); i++ }
    if (!buf.length) { buf.push(lines[i]); i++ }
    blocks.push(<p key={key++}>{inline(buf.join(' '))}</p>)
  }
  return <div className="space-y-4 text-[14.5px] leading-relaxed text-ink/90">{blocks}</div>
}
