import { PageHeader } from '../components/ui'
import { builtInPyqCount } from '../lib/questions'
import { QuestionBrowser } from '../components/questions/QuestionBrowser'
import { ImportPanel } from '../components/questions/ImportPanel'

export default function Pyq() {
  return (
    <>
      <PageHeader title="PYQ Explorer" subtitle={`${builtInPyqCount()} official GATE CS/IT questions built in (from your GfG PYQ book, years cross-checked against your official 2024–2026 papers and the GATE Wallah book where possible), plus any you import.`} />
      <div className="space-y-6">
        <QuestionBrowser pyq />
        <ImportPanel />
      </div>
    </>
  )
}
