import { PageHeader } from '../components/ui'
import { QuestionBrowser } from '../components/questions/QuestionBrowser'
import { ImportPanel } from '../components/questions/ImportPanel'

export default function Pyq() {
  return (
    <>
      <PageHeader title="PYQ Explorer" subtitle="Verified official GATE CSE questions only, filterable by subject, topic, year, marks, type and status." />
      <div className="space-y-6">
        <QuestionBrowser pyq />
        <ImportPanel />
      </div>
    </>
  )
}
