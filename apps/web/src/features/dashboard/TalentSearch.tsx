import { useMemo, useState } from 'react'
import { Check, Search, Sparkles } from 'lucide-react'
import { getJobs, searchTalent } from '@shared/recruiter-dashboard'
import type { MatchResult } from '@shared/types'
import { Avatar, Button, Card, CardHeader, Pill } from '../../components/ui'
import { useToast } from '../../components/Toast'
import { LIMITS } from '@shared/limits'

const PREVIEW_COUNT = 4

function FitBar({ fit }: { fit: number }) {
  return (
    <div className="flex items-center gap-2">
      <div className="w-14 h-1.5 rounded-full bg-[#ECEAE6]">
        <div className="h-1.5 rounded-full bg-[#4F46E5]" style={{ width: `${fit}%` }} />
      </div>
      <span className="font-semibold text-[12px] tabular-nums">{fit}%</span>
    </div>
  )
}

export function TalentSearch() {
  const jobs = getJobs()
  const toast = useToast()
  const [jobId, setJobId] = useState(jobs[0].id)
  const [query, setQuery] = useState('')
  const [showAll, setShowAll] = useState(false)
  const [shortlisted, setShortlisted] = useState<Set<string>>(new Set())

  const job = jobs.find((j) => j.id === jobId)!
  const results = useMemo(() => searchTalent(jobId, query), [jobId, query])
  const visible = showAll ? results : results.slice(0, PREVIEW_COUNT)

  function toggleShortlist(r: MatchResult) {
    const next = new Set(shortlisted)
    if (next.has(r.candidate.id)) {
      next.delete(r.candidate.id)
      toast(`${r.candidate.name} removed from the ${job.code} shortlist`)
    } else {
      next.add(r.candidate.id)
      toast(`${r.candidate.name} added to the ${job.code} shortlist`)
    }
    setShortlisted(next)
  }

  function shortlistButton(r: MatchResult) {
    const on = shortlisted.has(r.candidate.id)
    return (
      <Button onClick={() => toggleShortlist(r)} aria-pressed={on}
        className={`h-8! px-2.5! text-[12px]! ${on ? 'bg-[#F0FDF4]! border-[#BBF7D0]! text-[#15803D]!' : ''}`}>
        {on ? <><Check size={13} /> Shortlisted</> : 'Shortlist'}
      </Button>
    )
  }

  return (
    <Card>
      <CardHeader
        icon={<Sparkles size={16} className="text-[#4F46E5]" />}
        title="Talent search"
        action={<Pill tone="blue">{results.length} matches</Pill>}
      />

      <div className="px-5 flex flex-col sm:flex-row gap-2">
        <select value={jobId} onChange={(e) => { setJobId(e.target.value); setShowAll(false) }}
          aria-label="Job"
          className="h-10 rounded-xl border border-[#E3E0DA] bg-white px-3 text-[13px] font-medium sm:w-72 shrink-0">
          {jobs.map((j) => (
            <option key={j.id} value={j.id}>{j.code} · {j.title}, {j.client}</option>
          ))}
        </select>
        <label className="sm:flex-1 h-10 shrink-0 rounded-xl border border-[#E3E0DA] bg-[#FBFAF8] flex items-center gap-2 px-3 text-[13px] focus-within:border-[#4F46E5]">
          <Search size={16} className="text-[#9C9991] shrink-0" />
          <input value={query} maxLength={LIMITS.search} onChange={(e) => setQuery(e.target.value)}
            placeholder="Narrow by skill, place or name, e.g. SCADA Durban"
            className="flex-1 min-w-0 bg-transparent outline-none placeholder:text-[#9C9991]" />
        </label>
      </div>
      <p className="px-5 mt-2 text-[11.5px] text-[#8A877F]">Spec: {job.spec}</p>

      {results.length === 0 ? (
        <div className="px-5 py-10 text-center text-[13px] text-[#686661]">
          No candidates match “{query}”. Try fewer words.
        </div>
      ) : (
        <>
          {/* Table on tablets and up */}
          <table className="hidden md:table w-full mt-3 text-[13px]">
            <thead>
              <tr className="text-[11px] text-[#8A877F] text-left border-b border-[#ECEAE6]">
                <th className="font-medium px-5 py-2">Candidate</th>
                <th className="font-medium">Why they fit</th>
                <th className="font-medium">Location</th>
                <th className="font-medium">Fit</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {visible.map((r) => (
                <tr key={r.candidate.id} className="border-b border-[#F3F1ED] last:border-0">
                  <td className="px-5 py-2.5 whitespace-nowrap">
                    <div className="flex items-center gap-2.5">
                      <Avatar initials={r.candidate.initials} color={r.candidate.color} />
                      <div>
                        <div className="font-semibold">{r.candidate.name}</div>
                        <div className="text-[11.5px] text-[#8A877F]">{r.candidate.headline}</div>
                      </div>
                    </div>
                  </td>
                  <td className="text-[12px] text-[#57554F] pr-5">{r.why}</td>
                  <td className="text-[12px] text-[#57554F] pr-3">{r.candidate.location}</td>
                  <td className="pr-3"><FitBar fit={r.fit} /></td>
                  <td className="pr-5 text-right">{shortlistButton(r)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Cards on phones */}
          <ul className="md:hidden mt-3 divide-y divide-[#F3F1ED]">
            {visible.map((r) => (
              <li key={r.candidate.id} className="px-5 py-3">
                <div className="flex items-center gap-3">
                  <Avatar initials={r.candidate.initials} color={r.candidate.color} size={36} />
                  <div className="flex-1 min-w-0">
                    <div className="text-[13.5px] font-semibold">{r.candidate.name}</div>
                    <div className="text-[11.5px] text-[#8A877F] truncate">{r.candidate.headline} · {r.candidate.location}</div>
                  </div>
                  <FitBar fit={r.fit} />
                </div>
                <div className="mt-2 flex items-center justify-between gap-3">
                  <span className="text-[12px] text-[#57554F]">{r.why}</span>
                  {shortlistButton(r)}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      <div className="px-5 py-3 border-t border-[#ECEAE6] flex items-center justify-between gap-3 text-[12px] text-[#686661]">
        <span>Fit scores show which job requirements each CV meets.</span>
        {results.length > PREVIEW_COUNT && (
          <Button variant="ghost" className="h-7! px-2!" onClick={() => setShowAll(!showAll)}>
            {showAll ? 'Show top 4' : `Show all ${results.length}`}
          </Button>
        )}
      </div>
    </Card>
  )
}
