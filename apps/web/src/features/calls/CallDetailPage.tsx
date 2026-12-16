import { useEffect, useState } from 'react'
import { useParams } from 'react-router'
import { HardDrive, ListPlus, Loader2, Pause, Phone, Play, ShieldCheck, Sparkles } from 'lucide-react'
import { recordingPath, recordingSize, recordingState } from '@shared/dialler'
import { TODAY } from '@shared/comms-data'
import { clock, dayLabel, durationLabel, lineAt } from '@shared/recruitment'
import type { CallRecord } from '@shared/types'
import { useRecruitment } from '../../state/recruitment'
import { useToast } from '../../components/Toast'
import { PageHeader } from '../../components/PageHeader'
import { Button, Card, CardHeader } from '../../components/ui'
import { LinkChips } from '../../components/LinkChips'
import { TextArea } from '../../components/TextArea'
import { DIRECTION_ICON } from './icons'
import { useDial } from '../../calls/useDial'

export function CallDetailPage() {
  const { id } = useParams()
  const { state } = useRecruitment()
  const call = state.calls.find((c) => c.id === id)
  if (!call) return <div className="max-w-375 mx-auto"><PageHeader title="Call not found" back={{ to: '/calls', label: 'Calls' }} /></div>
  return <Detail key={call.id} call={call} />
}

function Detail({ call: c }: { call: CallRecord }) {
  const { dispatch } = useRecruitment()
  const toast = useToast()
  const [notes, setNotes] = useState(c.notes)
  const [added, setAdded] = useState<string[]>([])
  const Icon = DIRECTION_ICON[c.direction]
  const dial = useDial()

  function addTask(text: string) {
    dispatch({ type: 'addTask', id: `t-${Date.now()}`, task: { title: text, due: TODAY, priority: 'Normal', links: c.links } })
    setAdded([...added, text])
    toast('Added to your tasks for today')
  }

  return (
    <div className="max-w-375 mx-auto">
      <PageHeader back={{ to: '/calls', label: 'Calls' }} title={c.contact}
        subtitle={<span className="inline-flex items-center gap-1.5"><Icon size={13} /> {c.direction} · {dayLabel(c.date)} at {c.time} · {durationLabel(c.duration)}</span>}
        actions={c.number ? <Button variant="primary" onClick={() => void dial(c.number, c.contact)}><Phone size={15} /> Call back</Button> : undefined} />

      <div className="mb-4"><LinkChips links={c.links} /></div>

      <div className="grid lg:grid-cols-[1fr_380px] gap-4 items-start">
        <div className="space-y-4 min-w-0">
          {recordingState(c) === 'ready' ? <Recording call={c} /> : recordingState(c) === 'processing' ? (
            <Card className="p-5 text-[13px] text-[#3D3B37] space-y-2">
              <div className="flex gap-2 font-semibold"><Loader2 size={16} className="shrink-0 mt-0.5 animate-spin text-[#4F46E5]" /> Recording saved. Transcript and summary are being prepared.</div>
              <StorageLine call={c} />
            </Card>
          ) : (
            <Card className="p-5 text-[13px] text-[#686661] flex gap-2">
              <ShieldCheck size={16} className="shrink-0 mt-0.5" />
              {recordingState(c) === 'missed' ? 'Missed call. Nothing was recorded.' : 'Not recorded. Recording was stopped during the call, so only your notes are kept.'}
            </Card>
          )}
        </div>

        <div className="space-y-4 min-w-0">
          {c.summary && (
            <Card>
              <CardHeader title="Summary" icon={<Sparkles size={15} className="text-[#4F46E5]" />} />
              <p className="px-5 pb-4 text-[13px] leading-relaxed text-[#3D3B37]">{c.summary}</p>
              {c.actions && c.actions.length > 0 && (
                <div className="px-5 pb-5">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-[#8A877F] mb-1.5">Follow-ups</div>
                  <ul className="space-y-1.5">
                    {c.actions.map((a) => (
                      <li key={a} className="flex items-center gap-2 text-[13px]">
                        <span className="flex-1">{a}</span>
                        <Button variant="ghost" className="h-7 px-2 text-[12px]" disabled={added.includes(a)} onClick={() => addTask(a)}>
                          <ListPlus size={14} /> {added.includes(a) ? 'Added' : 'Add task'}
                        </Button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </Card>
          )}
          <Card>
            <CardHeader title="Your notes" />
            <div className="px-5 pb-5">
              <TextArea rows={5} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Add notes from this call" aria-label="Call notes" />
              <div className="flex justify-end mt-2">
                <Button variant="primary" disabled={notes === c.notes}
                  onClick={() => { dispatch({ type: 'saveCallNotes', callId: c.id, notes }); toast('Notes saved') }}>Save notes</Button>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}

/**
 * Recording player with a synced transcript. The audio itself comes from the
 * phone system once it's connected; until then the player runs a timer so the
 * transcript follows along.
 */
function Recording({ call: c }: { call: CallRecord }) {
  const [playing, setPlaying] = useState(false)
  const [pos, setPos] = useState(0)
  const [speed, setSpeed] = useState(1)
  const transcript = c.transcript ?? []
  const current = lineAt(transcript, pos)

  useEffect(() => {
    if (!playing) return
    const t = window.setInterval(() => {
      setPos((p) => {
        if (p + speed >= c.duration) { setPlaying(false); return c.duration }
        return p + speed
      })
    }, 1000)
    return () => window.clearInterval(t)
  }, [playing, speed, c.duration])

  return (
    <Card>
      <CardHeader title="Recording" icon={<ShieldCheck size={15} className="text-[#15803D]" />}
        action={<span className="text-[11.5px] text-[#686661]">Recorded automatically, with notice</span>} />
      <div className="px-5 -mt-1 pb-3"><StorageLine call={c} /></div>
      <div className="px-5 pb-4 flex items-center gap-3">
        <button type="button" onClick={() => { if (pos >= c.duration) setPos(0); setPlaying(!playing) }} aria-label={playing ? 'Pause' : 'Play'}
          className="w-10 h-10 rounded-full bg-[#141413] text-white grid place-items-center shrink-0">
          {playing ? <Pause size={16} /> : <Play size={16} className="ml-0.5" />}
        </button>
        <span className="text-[12px] tabular-nums text-[#686661] w-10">{clock(pos)}</span>
        <input type="range" min={0} max={c.duration} value={pos} onChange={(e) => setPos(Number(e.target.value))} aria-label="Position"
          className="flex-1 accent-[#4F46E5]" />
        <span className="text-[12px] tabular-nums text-[#686661] w-10 text-right">{clock(c.duration)}</span>
        <button type="button" onClick={() => setSpeed(speed === 1 ? 1.5 : speed === 1.5 ? 2 : 1)}
          className="h-7 px-2 rounded-md border border-[#E3E0DA] text-[11.5px] font-semibold tabular-nums">{speed}×</button>
      </div>
      <div className="border-t border-[#ECEAE6]">
        <div className="px-5 pt-3 text-[11px] font-semibold uppercase tracking-wide text-[#8A877F]">Transcript</div>
        <ol className="px-3 pb-3 pt-1 max-h-105 overflow-y-auto">
          {transcript.map((l, i) => (
            <li key={l.at}>
              <button type="button" onClick={() => setPos(l.at)}
                className={`w-full text-left flex gap-3 rounded-lg px-2 py-2 ${i === current ? 'bg-[#EEF2FF]' : 'hover:bg-[#FBFAF8]'}`}>
                <span className="text-[11px] tabular-nums text-[#8A877F] w-9 pt-0.5 shrink-0">{clock(l.at)}</span>
                <span className="text-[13px] leading-relaxed"><span className="font-semibold">{l.speaker}: </span>{l.text}</span>
              </button>
            </li>
          ))}
        </ol>
      </div>
    </Card>
  )
}

function StorageLine({ call }: { call: CallRecord }) {
  return (
    <p className="flex items-center gap-1.5 text-[11.5px] text-[#8A877F]">
      <HardDrive size={12} /> Saved to CRM storage · <span className="font-mono">{recordingPath(call)}</span> · {recordingSize(call.duration)}
    </p>
  )
}
