import { useState } from 'react'
import { TODAY } from '@shared/comms-data'
import { LIMITS } from '@shared/limits'
import { filterAudit, whenLabel } from '@shared/security'
import { useRecruitment } from '../../state/recruitment'
import { PageHeader } from '../../components/PageHeader'
import { Chips, SearchInput } from '../../components/form'
import { Card, Pill } from '../../components/ui'

const LEVELS = ['All', 'Warnings'] as const

/** Everything that changed, who did it and when. Nobody can edit or delete it. */
export function AuditPage() {
  const { state } = useRecruitment()
  const [query, setQuery] = useState('')
  const [level, setLevel] = useState<(typeof LEVELS)[number]>('All')
  const rows = filterAudit(state.audit, query, level)
  return (
    <div className="max-w-375 mx-auto">
      <PageHeader title="Audit log" subtitle="Sign-ins, role changes, exports, blocked pages and admin actions. It can't be edited or deleted." />
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="w-full sm:w-80"><SearchInput value={query} onChange={(e) => setQuery(e.target.value)} maxLength={LIMITS.search} placeholder="Search people, actions, records…" aria-label="Search the audit log" /></div>
        <Chips options={LEVELS} value={level} onChange={setLevel} />
      </div>
      <Card>
        <table className="w-full text-[13px]">
          <thead><tr className="text-left text-[#6B6862] text-[12px]"><th className="font-medium px-5 py-3">When</th><th className="font-medium py-3">Who</th><th className="font-medium py-3">What</th><th className="font-medium py-3 hidden md:table-cell">Record</th><th className="py-3 pr-5" /></tr></thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={5} className="px-5 py-8 text-center text-[#686661]">Nothing matches.</td></tr>}
            {rows.map((e) => (
              <tr key={e.id} className="border-t border-[#F3F1ED]">
                <td className="px-5 py-2.5 whitespace-nowrap text-[#686661] tabular-nums">{whenLabel(e.at, TODAY)}</td>
                <td className="py-2.5 font-medium">{e.actor}</td>
                <td className="py-2.5">{e.action}</td>
                <td className="py-2.5 text-[#686661] hidden md:table-cell">{e.target}</td>
                <td className="py-2.5 pr-5 text-right">{e.level === 'warning' && <Pill tone="amber">Check</Pill>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  )
}
