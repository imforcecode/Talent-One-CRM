import { useMemo, useState, type DragEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { GripVertical, Heart } from 'lucide-react'
import { STAGES, boardColumns, hasConsent, moveBlock, stageLabel } from '@shared/recruitment'
import type { StageId } from '@shared/types'
import { useRecruitment } from '../../state/recruitment'
import { useToast } from '../../components/Toast'
import { PageHeader } from '../../components/PageHeader'
import { Select } from '../../components/form'
import { Avatar } from '../../components/ui'

export function MatchesPage() {
  const { state, dispatch } = useRecruitment()
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const jobId = params.get('job') ?? ''
  const [dragging, setDragging] = useState<string | null>(null)
  const [over, setOver] = useState<StageId | null>(null)

  const columns = useMemo(() => boardColumns(state, jobId || undefined), [state, jobId])
  const total = columns.reduce((n, c) => n + c.items.length, 0)

  function move(applicationId: string, stage: StageId) {
    const app = state.applications.find((a) => a.id === applicationId)
    if (!app || app.stage === stage) return
    const name = state.candidates.find((c) => c.id === app.candidateId)?.name
    const block = moveBlock(state, applicationId, stage)
    if (block) { toast(block, 'warn'); return }
    dispatch({ type: 'moveApplication', applicationId, stage })
    toast(`${name} moved to ${stageLabel(stage)}`)
  }

  function onDrop(e: DragEvent, stage: StageId) {
    e.preventDefault()
    const id = e.dataTransfer.getData('text/plain')
    setOver(null)
    setDragging(null)
    if (id) move(id, stage)
  }

  return (
    <div className="max-w-400 mx-auto">
      <PageHeader
        title="Matches"
        subtitle="Drag a card to move a candidate, or use the stage menu on the card."
        actions={
          <Select value={jobId} onChange={(e) => setParams(e.target.value ? { job: e.target.value } : {})} aria-label="Filter by job" className="w-full sm:w-72">
            <option value="">All jobs ({state.applications.length})</option>
            {state.jobs.map((j) => <option key={j.id} value={j.id}>{j.code} · {j.title}</option>)}
          </Select>
        }
      />

      <div className="flex gap-3 overflow-x-auto pb-4 -mx-4 px-4 md:mx-0 md:px-0 snap-x">
        {columns.map(({ stage, items }) => (
          <section key={stage.id}
            onDragOver={(e) => { e.preventDefault(); setOver(stage.id) }}
            onDragLeave={() => setOver((o) => (o === stage.id ? null : o))}
            onDrop={(e) => onDrop(e, stage.id)}
            className={`snap-start shrink-0 w-[78vw] sm:w-72 xl:w-auto xl:flex-1 xl:min-w-0 rounded-2xl p-2.5 transition-colors ${over === stage.id ? 'bg-[#EEF2FF] ring-2 ring-[#4F46E5]/40' : 'bg-[#F3F1ED]'}`}>
            <div className="flex items-center justify-between px-1.5 py-1 mb-1">
              <h2 className="flex items-center gap-2 text-[12.5px] font-semibold">
                <span className="w-2 h-2 rounded-full" style={{ background: stage.color }} />{stage.label}
              </h2>
              <span className="text-[12px] text-[#6B6862]">{items.length}</span>
            </div>
            <ul className="space-y-2 min-h-16">
              {items.map(({ application: a, candidate: c, job }) => (
                <li key={a.id} draggable
                  onDragStart={(e) => { e.dataTransfer.setData('text/plain', a.id); e.dataTransfer.effectAllowed = 'move'; setDragging(a.id) }}
                  onDragEnd={() => { setDragging(null); setOver(null) }}
                  className={`bg-white rounded-xl border border-[#ECEAE6] p-3 shadow-[0_1px_2px_rgba(16,24,40,.04)] cursor-grab active:cursor-grabbing ${dragging === a.id ? 'opacity-40' : ''}`}>
                  <div className="flex items-start gap-2.5">
                    <Avatar initials={c.initials} color={c.color} size={28} />
                    <div className="flex-1 min-w-0">
                      <Link to={`/candidates/${c.id}`} className="text-[13px] font-semibold leading-tight hover:underline">{c.name}</Link>
                    </div>
                    <button type="button" aria-label={a.favourite ? 'Remove favourite' : 'Mark favourite'} aria-pressed={a.favourite}
                      onClick={() => dispatch({ type: 'toggleFavourite', applicationId: a.id })}
                      className={a.favourite ? 'text-[#E11D48]' : 'text-[#C9C6BF] hover:text-[#E11D48]'}>
                      <Heart size={14} fill={a.favourite ? 'currentColor' : 'none'} />
                    </button>
                    <GripVertical size={14} className="text-[#C9C6BF] hidden md:block" />
                  </div>
                  <div className="text-[12px] text-[#6B6862] mt-1.5 leading-snug">{job.title} · {job.client}</div>
                  <div className="flex items-center justify-between gap-2 mt-2">
                    {c.fit[job.id] !== undefined
                      ? <span className="text-[12px] font-semibold px-1.5 py-0.5 rounded bg-[#EEF4FF] text-[#4338CA]">{c.fit[job.id]}% fit</span>
                      : <span />}
                    <span className="text-[12px] text-[#6B6862] truncate">{a.next}</span>
                  </div>
                  {!hasConsent(c) && <div className="mt-2 text-[12px] font-medium text-[#92400E]">POPIA consent pending</div>}
                  <select value={a.stage} onChange={(e) => move(a.id, e.target.value as StageId)} aria-label={`Stage for ${c.name}`}
                    className="mt-2 w-full h-7 rounded-lg border border-[#ECEAE6] bg-[#FBFAF8] px-2 text-[12px] text-[#57554F]">
                    {STAGES.map((s) => <option key={s.id} value={s.id}>Move to: {s.label}</option>)}
                  </select>
                </li>
              ))}
              {items.length === 0 && (
                <li className="rounded-xl border-2 border-dashed border-[#DAD7D0] h-16 grid place-items-center text-[12px] text-[#6B6862]">Drop here</li>
              )}
            </ul>
          </section>
        ))}
      </div>
      {total === 0 && <p className="text-[13px] text-[#686661]">No candidates on this job yet.</p>}
    </div>
  )
}
