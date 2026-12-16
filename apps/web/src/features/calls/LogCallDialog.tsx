import { useState } from 'react'
import { TODAY } from '@shared/comms-data'
import { useRecruitment } from '../../state/recruitment'
import { useToast } from '../../components/Toast'
import { Dialog } from '../../components/Dialog'
import { Field, Select, TextInput } from '../../components/form'
import { Button } from '../../components/ui'
import { TextArea } from '../../components/TextArea'

export function LogCallDialog({ onClose }: { onClose: () => void }) {
  const { state, dispatch } = useRecruitment()
  const toast = useToast()
  const [candidateId, setCandidateId] = useState('')
  const [contact, setContact] = useState('')
  const [direction, setDirection] = useState<'Outgoing' | 'Incoming'>('Outgoing')
  const [minutes, setMinutes] = useState('5')
  const [notes, setNotes] = useState('')
  const candidate = state.candidates.find((c) => c.id === candidateId)
  const name = candidate?.name ?? contact
  const valid = name.trim().length > 1 && Number(minutes) >= 0

  function save() {
    if (!valid) return
    dispatch({
      type: 'logCall', id: `call-${Date.now()}`,
      call: { direction, candidateId: candidate?.id, contact: name, number: candidate?.phone ?? '', date: TODAY, time: new Date().toTimeString().slice(0, 5), minutes: Number(minutes), notes },
    })
    toast(`Call with ${name} logged`)
    onClose()
  }

  return (
    <Dialog title="Log a call" onClose={onClose}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save} disabled={!valid}>Save call</Button></>}>
      <div className="space-y-3">
        <Field label="Candidate">
          <Select value={candidateId} onChange={(e) => setCandidateId(e.target.value)} className="w-full">
            <option value="">Someone else (client or contact)</option>
            {state.candidates.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
        </Field>
        {!candidate && <Field label="Who"><TextInput value={contact} onChange={(e) => setContact(e.target.value)} placeholder="e.g. Thandi Dlamini · Midlands Dairy Co." /></Field>}
        <div className="grid grid-cols-2 gap-3">
          <Field label="Direction">
            <Select value={direction} onChange={(e) => setDirection(e.target.value as 'Outgoing' | 'Incoming')} className="w-full">
              <option>Outgoing</option><option>Incoming</option>
            </Select>
          </Field>
          <Field label="Length (minutes)"><TextInput type="number" min={0} value={minutes} onChange={(e) => setMinutes(e.target.value)} /></Field>
        </div>
        <Field label="Notes"><TextArea rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="What was said and what happens next" /></Field>
      </div>
    </Dialog>
  )
}
