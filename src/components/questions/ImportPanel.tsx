import { useRef, useState } from 'react'
import { Download, Upload, Trash2 } from 'lucide-react'
import { useStore } from '../../store/AppStore'
import { CSV_TEMPLATE, parseCsvQuestions, parseJsonQuestions } from '../../lib/questions'
import { downloadFile } from '../../lib/storage'
import { addHistory } from '../../lib/actions'
import { Card } from '../ui'

const JSON_TEMPLATE = JSON.stringify({ questions: [{
  id: 'gate2024-s1-q30', source: 'official-pyq', year: 2024, paperSet: '1', subjectId: 'os', topicId: 'os.scheduling',
  type: 'NAT', marks: 2, difficulty: 'medium', question: 'Paste the exact question text here…', answer: [7.3, 7.4],
  explanation: 'Your worked solution…', reference: 'Official GATE 2024 CS paper and answer key (gate2024.iisc.ac.in)',
}] }, null, 2)

/** Import questions from JSON or CSV. Validates every row; nothing is saved if you cancel. */
export function ImportPanel() {
  const { data, update } = useStore()
  const ref = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState<{ ok: boolean; lines: string[] } | null>(null)

  const onFile = async (f: File) => {
    try {
      const text = await f.text()
      const r = f.name.toLowerCase().endsWith('.csv') ? parseCsvQuestions(text) : parseJsonQuestions(text)
      if (!r.ok.length) return setMsg({ ok: false, lines: ['No valid questions found.', ...r.errors.slice(0, 10)] })
      const existing = new Set(data.customQuestions.map((q) => q.id))
      const replaced = r.ok.filter((q) => existing.has(q.id)).length
      update((d) => addHistory({
        ...d, customQuestions: [...d.customQuestions.filter((q) => !r.ok.some((n) => n.id === q.id)), ...r.ok],
      }, 'import', `Imported ${r.ok.length} questions from ${f.name}`))
      setMsg({ ok: true, lines: [`Imported ${r.ok.length} questions${replaced ? ` (${replaced} updated)` : ''}.`, ...(r.errors.length ? [`${r.errors.length} rows skipped:`, ...r.errors.slice(0, 10)] : [])] })
    } catch (e) {
      setMsg({ ok: false, lines: [`Could not read file: ${(e as Error).message}`] })
    }
  }

  return (
    <Card title="Import questions">
      <div className="space-y-3 text-sm">
        <p className="text-muted">Add official PYQs or your own questions from a <b>JSON</b> or <b>CSV</b> file. Each row is validated; imported official PYQs must have a year. You have <b className="num">{data.customQuestions.length}</b> imported questions.</p>
        <div className="flex flex-wrap gap-2">
          <button className="btn-primary" onClick={() => ref.current?.click()}><Upload size={16} />Import file</button>
          <button className="btn-outline" onClick={() => downloadFile('questions-template.json', JSON_TEMPLATE)}><Download size={16} />JSON template</button>
          <button className="btn-outline" onClick={() => downloadFile('questions-template.csv', CSV_TEMPLATE, 'text/csv')}><Download size={16} />CSV template</button>
          {data.customQuestions.length > 0 && (
            <button className="btn-ghost text-bad" onClick={() => {
              if (confirm(`Delete all ${data.customQuestions.length} imported questions? Your attempt history stays.`)) update((d) => ({ ...d, customQuestions: [] }))
            }}><Trash2 size={16} />Remove imported</button>
          )}
          <input ref={ref} type="file" accept=".json,.csv,application/json,text/csv" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) onFile(f); e.target.value = '' }} />
        </div>
        {msg && <div className={msg.ok ? 'text-ok' : 'text-bad'}>{msg.lines.map((l, i) => <div key={i} className={i ? 'text-xs text-muted' : ''}>{l}</div>)}</div>}
        <details className="text-xs text-muted">
          <summary className="cursor-pointer">Where to get verified PYQs</summary>
          <p className="mt-2 leading-relaxed">Official question papers and answer keys are published on each year’s GATE website by the organising institute. Copy questions from those papers and use the official answer key for <code>answer</code>; put the paper/key in <code>reference</code>. Community sites can help with solutions, but check answers against the official key. Subject and topic ids are listed in <code>src/data/syllabus.ts</code> (for example <code>os.scheduling</code>).</p>
        </details>
      </div>
    </Card>
  )
}
