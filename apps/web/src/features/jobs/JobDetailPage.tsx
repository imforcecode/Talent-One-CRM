import { useMemo } from 'react'
import { Link, useParams } from 'react-router'
import { Briefcase, MapPin, Sparkles, Wallet } from 'lucide-react'
import { STAGES, applicationsForJob } from '@shared/recruitment'
import { useRecruitment } from '../../state/recruitment'
import { useToast } from '../../components/Toast'
import { PageHeader } from '../../components/PageHeader'
import { Avatar, Button, Card, CardHeader, Pill } from '../../components/ui'
import { JOB_TONE } from './jobTone'

export function JobDetailPage() {
  const { id } = useParams()
  const { state, dispatch } = useRecruitment()
  const toast = useToast()
  const job = state.jobs.find((j) => j.id === id)

  const apps = useMemo(() => (job ? applicationsForJob(state, job.id) : []), [state, job])
  const suggestions = useMemo(() => {
    if (!job) return []
    return state.candidates
      .filter((c) => !apps.some((a) => a.candidate.id === c.id) && (c.fit[job.id] ?? 0) >= 75 && c.status !== 'Placed')
      .sort((a, b) => (b.fit[job.id] ?? 0) - (a.fit[job.id] ?? 0))
  }, [state.candidates, apps, job])

  if (!job) {
    return <div className="max-w-375 mx-auto"><PageHeader title="Job not found" back={{ to: '/jobs', label: 'Jobs' }} /></div>
  }

  return (
    <div className="max-w-375 mx-auto">
      <PageHeader
        back={{ to: '/jobs', label: 'Jobs' }}
        title={<span className="inline-flex flex-wrap items-center gap-2">{job.title} <Pill tone={JOB_TONE[job.status]}>{job.status}</Pill></span>}
        subtitle={`${job.code} · ${job.client} · ${job.location}`}
        actions={<Link to={`/matches?job=${job.id}`}><Button variant="primary">Open board</Button></Link>}
      />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 items-start">
        <div className="xl:col-span-2 space-y-4 min-w-0">
          <Card>
            <CardHeader title={`Candidates (${apps.length})`} />
            {STAGES.map((s) => {
              const inStage = apps.filter((a) => a.application.stage === s.id)
              if (inStage.length === 0) return null
              return (
                <div key={s.id} className="border-t border-[#F3F1ED]">
                  <div className="px-5 pt-3 pb-1 flex items-center gap-2 text-[11.5px] font-semibold text-[#686661]">
                    <span className="w-2 h-2 rounded-full" style={{ background: s.color }} />{s.label} · {inStage.length}
                  </div>
                  <ul className="px-3 pb-2">
                    {inStage.map(({ application: a, candidate: c }) => (
                      <li key={a.id}>
                        <Link to={`/candidates/${c.id}`} className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-[#FBFAF8]">
                          <Avatar initials={c.initials} color={c.color} />
                          <div className="flex-1 min-w-0">
                            <div className="text-[13px] font-semibold">{c.name}</div>
                            <div className="text-[11.5px] text-[#8A877F] truncate">{c.headline} · {a.next}</div>
                          </div>
                          {c.fit[job.id] !== undefined && <Pill tone="blue">{c.fit[job.id]}% fit</Pill>}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )
            })}
            {apps.length === 0 && <p className="px-5 pb-5 text-[13px] text-[#686661]">No candidates yet. Add suggested matches from the right.</p>}
          </Card>

          <Card>
            <CardHeader icon={<Sparkles size={16} className="text-[#4F46E5]" />} title="Suggested matches" />
            <ul className="px-3 pb-3">
              {suggestions.length === 0 && <li className="px-2 pb-2 text-[13px] text-[#686661]">No new strong matches in the talent pool.</li>}
              {suggestions.map((c) => (
                <li key={c.id} className="flex items-center gap-3 rounded-xl px-2 py-2">
                  <Avatar initials={c.initials} color={c.color} />
                  <Link to={`/candidates/${c.id}`} className="flex-1 min-w-0">
                    <div className="text-[13px] font-semibold">{c.name}</div>
                    <div className="text-[11.5px] text-[#8A877F] truncate">{c.why[job.id]}</div>
                  </Link>
                  <span className="text-[12px] font-semibold">{c.fit[job.id]}%</span>
                  <Button className="h-8! text-[12px]!" onClick={() => { dispatch({ type: 'addToJob', candidateId: c.id, jobId: job.id }); toast(`${c.name} added to ${job.code}`) }}>Add</Button>
                </li>
              ))}
            </ul>
          </Card>
        </div>

        <div className="space-y-4 min-w-0">
          <Card>
            <CardHeader title="About the role" />
            <div className="px-5 pb-5 space-y-3 text-[13px]">
              <p className="text-[#3D3B37] leading-relaxed">{job.summary}</p>
              <div className="flex items-center gap-2.5 text-[#3D3B37]"><Wallet size={15} className="text-[#9C9991]" />{job.salary}</div>
              <div className="flex items-center gap-2.5 text-[#3D3B37]"><Briefcase size={15} className="text-[#9C9991]" />{job.openings} opening{job.openings === 1 ? '' : 's'} · posted {job.posted}</div>
              <div className="flex items-center gap-2.5 text-[#3D3B37]"><MapPin size={15} className="text-[#9C9991]" />{job.location}</div>
            </div>
          </Card>
          <Card>
            <CardHeader title="Requirements" />
            <ul className="px-5 pb-5 space-y-2">
              {job.requirements.map((r) => (
                <li key={r.label} className="flex items-center justify-between gap-3 text-[13px]">
                  <span>{r.label}</span>
                  <Pill tone={r.kind === 'Required' ? 'lavender' : 'neutral'}>{r.kind}</Pill>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  )
}
