import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { LIMITS } from '@shared/limits'
import { deleteBlockers } from '@shared/call-records'
import { useRecruitment } from '../../state/recruitment'
import { useUser } from '../../auth/session'
import { useToast } from '../../components/Toast'
import { Dialog } from '../../components/Dialog'
import { TextInput } from '../../components/form'
import { Button } from '../../components/ui'
import { useActor } from '../admin/useAdmin'

/** Managers delete archived calls and their recordings for good, with a reason. */
export function DeleteCallsDialog({ ids, onClose, onDone }: { ids: string[]; onClose: () => void; onDone: () => void }) {
  const { state, dispatch } = useRecruitment()
  const user = useUser()
  const actor = useActor()
  const toast = useToast()
  const [reason, setReason] = useState('')
  const blockers = deleteBlockers(state.callLog, ids, reason, user.role)
  const reasonOnly = blockers.length === 1 && blockers[0]!.startsWith('Say why')
  return (
    <Dialog title={`Delete ${ids.length} call${ids.length === 1 ? '' : 's'} for good?`} onClose={onClose}
      footer={<>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="primary" className="bg-[#B91C1C]! hover:bg-[#991B1B]!" disabled={blockers.length > 0}
          onClick={() => { dispatch({ type: 'callLogDelete', ids, reason, ...actor() }); toast(`Deleted ${ids.length} calls`); onDone() }}>
          <Trash2 size={15} /> Delete permanently
        </Button>
      </>}>
      <p className="text-[13px] text-[#3D3B37]">The call records and their recordings are removed from CRM storage. This can't be undone. A line saying who deleted them, how many and why stays in the activity log.</p>
      <label className="block mt-4">
        <span className="text-[12px] font-medium text-[#3D3B37]">Reason</span>
        <div className="mt-1.5"><TextInput value={reason} maxLength={LIMITS.short} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Past the 12-month retention period" autoFocus /></div>
      </label>
      {!reasonOnly && blockers.length > 0 && (
        <ul className="mt-3 text-[12.5px] text-[#B91C1C] list-disc pl-5">{blockers.filter((b) => !b.startsWith('Say why')).map((b) => <li key={b}>{b}</li>)}</ul>
      )}
    </Dialog>
  )
}
