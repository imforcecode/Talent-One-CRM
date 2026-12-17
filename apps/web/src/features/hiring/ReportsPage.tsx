import { Link } from 'react-router'
import { Ban, Factory, Globe, Send } from 'lucide-react'
import { scoutReport, scoutReportKpis, scoutTrend } from '@shared/scout-report'
import { useRecruitment } from '../../state/recruitment'
import { PageHeader } from '../../components/PageHeader'
import { Card, CardHeader, Pill } from '../../components/ui'
import { KpiCards } from '../dashboard/KpiCards'
import { PipelineSnapshot } from '../dashboard/PipelineSnapshot'
import { CompanyTile, StagePill } from '../sales/bits'


/** HR's reports: from posts found online to clients won. */
export function ReportsPage() {
  const { state } = useRecruitment()
  const r = scoutReport(state)
  const maxFound = Math.max(...r.bySource.map((x) => x.found), 1)
  const maxReason = Math.max(...r.dismissReasons.map((x) => x.count), 1)

  return (
    <div className="max-w-375 mx-auto">
      <PageHeader title="Reports" subtitle="Job post scout: from posts found online to clients won" />
      <KpiCards kpis={scoutReportKpis(r)} />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 mt-4 items-start">
        <div className="xl:col-span-2 space-y-4 min-w-0">
          <PipelineSnapshot trend={scoutTrend()} title="Scout activity, last 8 full weeks" link={{ to: '/hiring', label: 'Companies hiring' }} />

          <Card>
            <CardHeader title="Where the work comes from" icon={<Globe size={15} className="text-[#0B6E99]" />} />
            <div className="overflow-x-auto px-5 pb-4">
              <table className="w-full text-[13px]">
                <thead>
                  <tr className="text-left text-[11.5px] text-[#8A877F]">
                    <th className="font-medium py-2">Source</th>
                    <th className="font-medium py-2 w-[35%]">Posts found</th>
                    <th className="font-medium py-2 text-right">Contacted</th>
                    <th className="font-medium py-2 text-right">Handed</th>
                    <th className="font-medium py-2 text-right">Won</th>
                    <th className="font-medium py-2 text-right">Hand rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3F1ED]">
                  {r.bySource.map((x) => (
                    <tr key={x.source}>
                      <td className="py-2.5 font-semibold">{x.source}</td>
                      <td className="py-2.5">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-1.5 rounded-full bg-[#ECEAE6] overflow-hidden"><div className="h-full rounded-full bg-[#257de0]" style={{ width: `${(x.found / maxFound) * 100}%` }} /></div>
                          <span className="tabular-nums w-8 text-right">{x.found}</span>
                        </div>
                      </td>
                      <td className="py-2.5 text-right tabular-nums">{x.contacted}</td>
                      <td className="py-2.5 text-right tabular-nums">{x.handed}</td>
                      <td className="py-2.5 text-right tabular-nums">{x.won}</td>
                      <td className="py-2.5 text-right tabular-nums">{x.handRate}%</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-[#ECEAE6] font-semibold">
                    <td className="py-2.5">Total</td>
                    <td className="py-2.5 tabular-nums text-right pr-0"><span className="inline-block w-8 text-right">{r.totals.found}</span></td>
                    <td className="py-2.5 text-right tabular-nums">{r.totals.contacted}</td>
                    <td className="py-2.5 text-right tabular-nums">{r.totals.handed}</td>
                    <td className="py-2.5 text-right tabular-nums">{r.totals.won}</td>
                    <td className="py-2.5 text-right tabular-nums">{r.handRate}%</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </Card>

          <Card>
            <CardHeader title="What happened to your handoffs" icon={<Send size={15} className="text-[#4F46E5]" />}
              action={<Link to="/leads?view=Handed+by+me" className="text-[12.5px] font-semibold text-[#1D4ED8]">Open leads</Link>} />
            <ul className="px-3 pb-3">
              {r.handoffs.length === 0 && <li className="px-2 py-3 text-[13px] text-[#686661]">No handoffs yet.</li>}
              {r.handoffs.map((h) => (
                <li key={h.lead.id}>
                  <Link to={`/leads/${h.lead.id}`} className="flex items-center gap-3 px-2 py-2 rounded-xl hover:bg-[#FBFAF8]">
                    <CompanyTile name={h.lead.company} size={34} />
                    <div className="flex-1 min-w-0">
                      <div className="text-[13.5px] font-semibold truncate">{h.lead.company}</div>
                      <div className="text-[12px] text-[#686661] truncate">{h.lead.roles} · with {h.owner}</div>
                    </div>
                    <span className="text-[13px] font-semibold tabular-nums">{h.value}</span>
                    <StagePill stage={h.lead.stage} />
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        </div>

        <div className="space-y-4 min-w-0">
          <Card>
            <CardHeader title="Sectors hiring now" icon={<Factory size={15} className="text-[#C2610C]" />} />
            <ul className="px-5 pb-5 space-y-2.5">
              {r.bySector.map((x) => (
                <li key={x.sector} className="flex items-center gap-3 text-[13px]">
                  <span className="flex-1 min-w-0 truncate">{x.sector}</span>
                  <span className="text-[#686661] tabular-nums">{x.people} people</span>
                  {x.handed > 0 && <Pill tone="green">Handed</Pill>}
                </li>
              ))}
            </ul>
          </Card>
          <Card>
            <CardHeader title="Why posts were passed on" icon={<Ban size={15} className="text-[#B91C1C]" />} />
            <ul className="px-5 pb-5 space-y-3">
              {r.dismissReasons.map((x) => (
                <li key={x.reason} className="text-[13px]">
                  <div className="flex justify-between mb-1"><span>{x.reason}</span><span className="tabular-nums text-[#686661]">{x.count}</span></div>
                  <div className="h-1.5 rounded-full bg-[#ECEAE6] overflow-hidden"><div className="h-full rounded-full bg-[#8A877F]" style={{ width: `${(x.count / maxReason) * 100}%` }} /></div>
                </li>
              ))}
            </ul>
            <p className="px-5 pb-5 -mt-2 text-[12px] text-[#8A877F]">The scout learns from these and stops showing similar posts.</p>
          </Card>
        </div>
      </div>
    </div>
  )
}
