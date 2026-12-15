import { PageHeader } from '../components/ui'
import { QuestionBrowser } from '../components/questions/QuestionBrowser'
import { ImportPanel } from '../components/questions/ImportPanel'

export default function Practice() {
  return (
    <>
      <PageHeader title="Practice Arena" subtitle="Original practice, mock and conceptual questions. These are never labelled as PYQs." />
      <div className="space-y-6">
        <QuestionBrowser pyq={false} />
        <ImportPanel />
      </div>
    </>
  )
}
