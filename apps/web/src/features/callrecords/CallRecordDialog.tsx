import { useState } from 'react'
import { Archive, ArchiveRestore, Flag, HardDrive, Mic } from 'lucide-react'
import { LIMITS } from '@shared/limits'
import { recordingPath, recordingSize } from '@shared/dialler'
import { CALL_TAGS, clockDuration, departmentLabel, onHold, shortDate, type CallLogEntry } from '@shared/call-records'
import { useRecruitment } from '../../state/recruitment'
import { useToast } from '../../components/Toast'
import { Dialog } from '../../components/Dialog'
import { TextArea } from '../../components/TextArea'
import { Button } from '../../components/ui'
import { useActor } from '../admin/useAdmin'

/** One call: what happened, its recording, and the note, tags and flag HR or a manager keeps on it. */
export function CallRecordDialog({ call: c, onClose }: { call: CallLogEntry; onClose: () => void }) {
  const { dispatch } = useRecruitment()
  const actor = useActor()
  const toast = useToast()
  const [note, setNote] = useState(c.note)
  const rows: [string, string][] = [
    ['When', `${shortDate(c.date)} at ${c.time}`],
    ['Extension', `${c.ext} · ${c.staffName} (${departmentLabel(c.department)})`],
    ['Direction', c.direction],
    ['Contact', [c.party, c.company].filter(Boolean).join(' · ')],
    ['Number', c.number],
    ['Duration', c.duration ? clockDuration(c.duration) : 'Not answered'],
    ['Outcome', c.outcome ?? '–'],
  ]
  function saveNote() {
    dispatch({ type: 'callLogNote', id: c.id, note, ...actor() })
    toast('Note saved')
  }
  return (
    <Dialog title="Call record" onClose={onClose}
      footer={<>
        <Button onClick={() => { dispatch({ type: 'callLogArchive', ids: [c.id], archived: !c.archived, ...actor() }); toast(c.archived ? 'Call restored' : 'Call archived'); onClose() }}>
          {c.archived ? <><ArchiveRestore size={15} /> Restore</> : <><Archive size={15} /> Archive</>}
        </Button>
        <Button variant="primary" onClick={() => { saveNote(); onClose() }} disabled={note === c.note}>Save note</Button>
      </>}>
      <dl className="grid grid-cols-[100px_1fr] gap-y-1.5 text-[13px]">
        {rows.map(([k, v]) => <div key={k} className="contents"><dt className="text-[#8A877F]">{k}</dt><dd className="font-medium break-words">{v}</dd></div>)}
      </dl>

      <div className="mt-4 rounded-xl border border-[#ECEAE6] p-3 text-[12.5px] flex items-center gap-2.5">
        {c.recorded ? <>
          <span className="w-8 h-8 grid place-items-center rounded-lg bg-[#EEF4FF] text-[#1D4ED8]"><Mic size={15} /></span>
          <div className="min-w-0"><div className="font-semibold">Recording in CRM storage</div><div className="text-[#686661] truncate flex items-center gap-1"><HardDrive size={11} /> {recordingPath({ id: c.id, date: c.date })} · {recordingSize(c.duration)}</div></div>
        </> : <span className="text-[#686661]">{c.direction === 'Missed' ? 'Missed call: nothing was recorded.' : 'Not recorded.'}</span>}
      </div>

      <div className="mt-4">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[12px] font-medium text-[#3D3B37]">Tags</span>
          <button type="button" onClick={() => dispatch({ type: 'callLogFlag', ids: [c.id], flagged: !c.flagged, ...actor() })}
            className={`h-7 px-2.5 rounded-lg text-[12px] font-semibold inline-flex items-center gap-1 ${c.flagged ? 'bg-[#FEF2F2] text-[#B91C1C]' : 'border border-[#E3E0DA] text-[#57554F]'}`}>
            <Flag size={12} /> {c.flagged ? 'Flagged for review' : 'Flag for review'}
          </button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {CALL_TAGS.map((t) => {
            const on = c.tags.includes(t)
            return (
              <button key={t} type="button" aria-pressed={on} onClick={() => dispatch({ type: 'callLogTag', id: c.id, tag: t, ...actor() })}
                className={`h-7 px-2.5 rounded-lg text-[12px] ${on ? 'bg-[#141413] text-white font-semibold' : 'bg-white border border-[#E3E0DA] text-[#57554F]'}`}>{t}</button>
            )
          })}
        </div>
        {onHold(c) && <p className="text-[11.5px] text-[#92400E] mt-1.5">On hold: this call can't be deleted while it's tagged Keep or Dispute.</p>}
      </div>

      <label className="block mt-4">
        <span className="text-[12px] font-medium text-[#3D3B37]">Note</span>
        <TextArea rows={3} value={note} maxLength={LIMITS.note} onChange={(e) => setNote(e.target.value)} placeholder="What should others know about this call?" className="mt-1.5" />
      </label>
    </Dialog>
  )
}
