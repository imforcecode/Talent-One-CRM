import { RequirePermission } from '../components/RequirePermission'
import { CallRecordsScreen } from '../features/callrecords/CallRecordsScreen'

export default function CallRecords() {
  return <RequirePermission permission="calls.records"><CallRecordsScreen /></RequirePermission>
}
