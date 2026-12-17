import { useState } from 'react'
import { Send } from 'lucide-react'
import { DEFAULT_SALES_OWNER, expectedValue, planBulkHandoff, type BulkMode } from '@shared/scout'
import { SALES_TEAM } from '@shared/sales-data'
import type { JobSignal } from '@shared/types'
import { useUser } from '../../auth/session'
import { useRecruitment } from '../../state/recruitment'
import { useToast } from '../../components/Toast'
import { Dialog } from '../../components/Dialog'
import { Select } from '../../components/form'
import { Avatar, Button } from '../../components/ui'
import { newId, nowStamp } from '../../lib/id'
import { LIMITS } from '@shared/limits'

/** Hand several companies to Sales at once: one rep, or shared fairly across the team. Each rep gets one email with all the details. */
export function BulkHandDialog({ signals, onClose, onDone }: { signals: JobSignal[]; onClose: () => void; onDone: () => void }) {
  const { state, dispatch } = useRecruitment()
  const user = useUser()
  const toast = useToast()
  const [kind, setKind] = useState<BulkMode['kind']>('spread')
  const [owner, setOwner] = useState(DEFAULT_SALES_OWNER)
  const [team, setTeam] = useState<string[]>(SALES_TEAM.map((r) => r.id))
  const [note, setNote] = useState('')
  const mode: BulkMode = kind === 'one' ? { kind, ownerId: owner } : { kind, ownerIds: team }
  const plan = planBulkHandoff(signals, mode, state.leads)
  const reps = SALES_TEAM.filter((r) => signals.some((s) => plan[s.id] === r.id))
  const ready = reps.length > 0

  function send() {
    const at = nowStamp()
    dispatch({
      type: 'handSignalsToSales', at, by: user.role, byName: user.name, note,
      items: signals.filter((s) => plan[s.id]).map((s) => ({ signalId: s.id, leadId: newId('ld'), ownerId: plan[s.id]! })),
      mailIds: Object.fromEntries(reps.map((r) => [r.id, newId('m')])),
    })
    toast(`${signals.length} ${signals.length === 1 ? 'company' : 'companies'} handed to ${reps.length === 1 ? reps[0]!.name : `${reps.length} reps`}. Each got an email with the details.`)
    onDone()
  }

  return (
    <Dialog title={`Hand ${signals.length} ${signals.length === 1 ? 'company' : 'companies'} to Sales`} onClose={onClose}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={send} disabled={!ready}><Send size={15} /> Send to {reps.length === 1 ? reps[0]!.name : `${reps.length} reps`}</Button></>}>
      <div className="space-y-2 text-[13.5px]" role="radiogroup" aria-label="Who gets them">
        <label className="flex items-center gap-2"><input type="radio" name="mode" checked={kind === 'spread'} onChange={() => setKind('spread')} className="accent-[#141413]" /> Share across the team, fewest open leads first</label>
        <label className="flex items-center gap-2"><input type="radio" name="mode" checked={kind === 'one'} onChange={() => setKind('one')} className="accent-[#141413]" /> All to one rep</label>
      </div>
      {kind === 'one' ? (
        <Select value={owner} onChange={(e) => setOwner(e.target.value)} className="w-full mt-3" aria-label="Sales rep">
          {SALES_TEAM.map((r) => <option key={r.id} value={r.id}>{r.name} · {r.team}</option>)}
        </Select>
      ) : (
        <div className="flex flex-wrap gap-2 mt-3" aria-label="Reps to share with">
          {SALES_TEAM.map((r) => {
            const on = team.includes(r.id)
            return (
              <label key={r.id} className={`inline-flex items-center gap-2 h-8 px-3 rounded-lg border text-[12.5px] cursor-pointer ${on ? 'border-[#141413] bg-[#141413] text-white' : 'border-[#E3E0DA]'}`}>
                <input type="checkbox" className="sr-only" checked={on} onChange={() => setTeam(on ? team.filter((x) => x !== r.id) : [...team, r.id])} />
                {r.name}
              </label>
            )
          })}
        </div>
      )}

      <div className="mt-4 rounded-xl border border-[#ECEAE6] divide-y divide-[#F3F1ED]">
        {reps.length === 0 && <p className="px-3 py-3 text-[12.5px] text-[#B45309]">Pick at least one rep.</p>}
        {reps.map((r) => {
          const mine = signals.filter((s) => plan[s.id] === r.id)
          return (
            <div key={r.id} className="flex gap-3 px-3 py-2.5">
              <Avatar initials={r.initials} color={r.color} size={28} />
              <div className="flex-1 min-w-0">
                <div className="text-[13px] font-semibold">{r.name} <span className="text-[#8A877F] font-normal">· {mine.length} {mine.length === 1 ? 'lead' : 'leads'}</span></div>
                <div className="text-[12px] text-[#686661]">{mine.map((s) => `${s.company} (${expectedValue(s)})`).join(', ')}</div>
              </div>
            </div>
          )
        })}
      </div>

      <label className="block mt-4 text-[12.5px] font-semibold text-[#3D3B37]">Note to the reps (optional)
        <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} maxLength={LIMITS.note} placeholder="e.g. Ladysmith and Bluff Marine are urgent: please call before 12:00."
          className="mt-1.5 w-full rounded-xl border border-[#E3E0DA] px-3 py-2 text-[13px] font-normal outline-none focus:border-[#141413]" />
      </label>
      <p className="text-[12px] text-[#8A877F] mt-2">Each rep gets the leads in their list and one email with every company's contact, phone, link and why now. A copy stays in your Sent folder.</p>
    </Dialog>
  )
}
