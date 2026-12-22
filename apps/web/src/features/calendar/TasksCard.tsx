import { useState, type FormEvent } from 'react'
import { Check, Plus } from 'lucide-react'
import { TODAY } from '@shared/comms-data'
import { relativeDay, taskGroups } from '@shared/recruitment'
import type { Task } from '@shared/types'
import { useRecruitment } from '../../state/recruitment'
import { Card, CardHeader, Pill } from '../../components/ui'
import { LinkChips } from '../../components/LinkChips'
import { LIMITS } from '@shared/limits'

export function TasksCard() {
  const { state, dispatch } = useRecruitment()
  const [title, setTitle] = useState('')
  const [due, setDue] = useState(TODAY)
  const [high, setHigh] = useState(false)
  const open = state.tasks.filter((t) => !t.done).length

  function add(e: FormEvent) {
    e.preventDefault()
    if (!title.trim()) return
    dispatch({ type: 'addTask', id: `t-${Date.now()}`, task: { title, due, priority: high ? 'High' : 'Normal', links: [] } })
    setTitle('')
    setHigh(false)
  }

  return (
    <Card>
      <CardHeader title={`Tasks · ${open} open`} />
      <form onSubmit={add} className="px-5 pb-3 space-y-2">
        <div className="flex gap-2">
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={LIMITS.short} placeholder="Add a task" aria-label="New task"
            className="flex-1 min-w-0 h-9 rounded-lg border border-[#E3E0DA] px-3 text-[13px] outline-none focus:border-[#4F46E5]" />
          <button type="submit" disabled={!title.trim()} aria-label="Add task"
            className="w-9 h-9 grid place-items-center rounded-lg bg-[#141413] text-white disabled:opacity-40"><Plus size={16} /></button>
        </div>
        <div className="flex items-center gap-3 text-[12px] text-[#57554F]">
          <label className="flex items-center gap-1.5">Due
            <input type="date" value={due} min={TODAY} onChange={(e) => setDue(e.target.value || TODAY)}
              className="h-7 rounded-md border border-[#E3E0DA] px-1.5 text-[12px]" />
          </label>
          <label className="flex items-center gap-1.5"><input type="checkbox" checked={high} onChange={(e) => setHigh(e.target.checked)} /> High priority</label>
        </div>
      </form>

      <div className="px-3 pb-3">
        {taskGroups(state.tasks, TODAY).map((g) => (
          <div key={g.label} className="mt-2">
            <div className={`px-2 text-[12px] font-semibold uppercase tracking-wide ${g.label === 'Overdue' ? 'text-[#B91C1C]' : 'text-[#6B6862]'}`}>{g.label}</div>
            <ul>{g.tasks.map((t) => <TaskRow key={t.id} task={t} onToggle={() => dispatch({ type: 'toggleTask', taskId: t.id })} />)}</ul>
          </div>
        ))}
      </div>
    </Card>
  )
}

function TaskRow({ task: t, onToggle }: { task: Task; onToggle: () => void }) {
  return (
    <li className="flex gap-2.5 px-2 py-2 rounded-xl hover:bg-[#FBFAF8]">
      <button type="button" onClick={onToggle} role="checkbox" aria-checked={t.done} aria-label={t.title}
        className={`mt-0.5 w-4.5 h-4.5 rounded-md border grid place-items-center shrink-0 ${t.done ? 'bg-[#15803D] border-[#15803D] text-white' : 'border-[#C9C5BD] bg-white'}`}>
        {t.done && <Check size={12} strokeWidth={3} />}
      </button>
      <div className="flex-1 min-w-0">
        <div className={`text-[13px] ${t.done ? 'line-through text-[#6B6862]' : ''}`}>{t.title}</div>
        <div className="flex flex-wrap items-center gap-1.5 mt-1">
          <span className="text-[12px] text-[#6B6862]">{relativeDay(t.due, TODAY)}</span>
          {t.priority === 'High' && !t.done && <Pill tone="amber">High</Pill>}
          <LinkChips links={t.links} />
        </div>
      </div>
    </li>
  )
}
