import { useState } from 'react'
import { CalendarDays, Flag, Mail, MessageSquare, Phone, Sparkles } from 'lucide-react'
import type { Activity, ActivityKind } from '@shared/types'
import type { ActivityTarget } from '@shared/sales'
import { useUser } from '../../auth/session'
import { useRecruitment } from '../../state/recruitment'
import { useToast } from '../../components/Toast'
import { Select } from '../../components/form'
import { TextArea } from '../../components/TextArea'
import { Button, Card, CardHeader } from '../../components/ui'
import { newId, nowStamp } from '../../lib/id'
import { activityWhen } from './format'

const ICON: Record<ActivityKind, typeof Phone> = { note: MessageSquare, call: Phone, email: Mail, meeting: CalendarDays, stage: Flag, created: Sparkles }
const LOGGABLE: { kind: ActivityKind; label: string }[] = [
  { kind: 'note', label: 'Note' }, { kind: 'call', label: 'Call' }, { kind: 'meeting', label: 'Meeting' }, { kind: 'email', label: 'Email' },
]

/** Everything that happened with a lead or client, newest first, with a box to add to it. */
export function Timeline({ target, activity }: { target: ActivityTarget; activity: Activity[] }) {
  const user = useUser()
  const { dispatch } = useRecruitment()
  const toast = useToast()
  const [kind, setKind] = useState<ActivityKind>('note')
  const [text, setText] = useState('')

  function add() {
    if (!text.trim()) return
    dispatch({ type: 'logActivity', target, kind, text, id: newId('a'), at: nowStamp(), byName: user.name })
    setText('')
    toast(`${LOGGABLE.find((l) => l.kind === kind)!.label} added`)
  }

  return (
    <Card>
      <CardHeader title="Activity" />
      <div className="px-5 pb-4">
        <TextArea rows={2} value={text} onChange={(e) => setText(e.target.value)} placeholder="What happened? e.g. Called Zanele, she wants rates by Friday" aria-label="New activity" />
        <div className="flex justify-end gap-2 mt-2">
          <Select value={kind} onChange={(e) => setKind(e.target.value as ActivityKind)} aria-label="Type" className="h-9">
            {LOGGABLE.map((l) => <option key={l.kind} value={l.kind}>{l.label}</option>)}
          </Select>
          <Button variant="primary" onClick={add} disabled={!text.trim()}>Add</Button>
        </div>
      </div>
      {activity.length === 0 ? <p className="px-5 pb-5 text-[13px] text-[#686661]">Nothing yet.</p> : (
        <ol className="px-5 pb-5 relative">
          {activity.map((a, i) => {
            const Icon = ICON[a.kind]
            return (
              <li key={a.id} className="flex gap-3 relative pb-4 last:pb-0">
                {i < activity.length - 1 && <span className="absolute left-3.75 top-8 bottom-0 w-px bg-[#ECEAE6]" aria-hidden />}
                <span className="w-8 h-8 rounded-full bg-[#F1EFEB] text-[#57554F] grid place-items-center shrink-0"><Icon size={14} /></span>
                <div className="min-w-0 pt-1">
                  <div className="text-[13px] leading-snug">{a.text}</div>
                  <div className="text-[11.5px] text-[#8A877F] mt-0.5">{a.by} · {activityWhen(a.at)}</div>
                </div>
              </li>
            )
          })}
        </ol>
      )}
    </Card>
  )
}
