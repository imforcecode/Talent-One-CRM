import { Link } from 'react-router'
import { ChevronRight, LifeBuoy, ShieldAlert, Sparkles } from 'lucide-react'
import { TODAY } from '@shared/comms-data'
import { firstName, greeting, longDate } from '@shared/recruiter-dashboard'
import { SECURITY_AGENTS, SECURITY_TREND } from '@shared/security-data'
import { TICKET_STATUS_LABEL, TICKET_STATUS_TONE, agentStatus, filterAlerts, filterAudit, filterTickets, securityKpis, threatLevel, whenLabel } from '@shared/security'
import { useUser } from '../../auth/session'
import { useRecruitment } from '../../state/recruitment'
import { Card, CardHeader, Pill } from '../../components/ui'
import { KpiCards } from '../dashboard/KpiCards'
import { PipelineSnapshot } from '../dashboard/PipelineSnapshot'
import { AGENT_ICONS, LiveDot, SeverityDot, SeverityPill } from './bits'

/** IT Admin's home: a control room for the whole system. */
export function ItAdminDashboard() {
  const user = useUser()
  const { state } = useRecruitment()
  const threat = threatLevel(state.alerts)
  const alerts = filterAlerts(state.alerts, 'Needs attention').slice(0, 5)
  const tickets = filterTickets(state.tickets, 'Open').slice(0, 4)
  const audit = filterAudit(state.audit, '', 'All').slice(0, 6)

  return (
    <div className="max-w-375 mx-auto space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] md:text-[26px] font-bold tracking-tight">{greeting()}, {firstName(user)}</h1>
          <p className="text-[12.5px] md:text-[13px] text-[#686661] mt-0.5 flex items-center gap-2">
            <LiveDot tone={threat.tone} /> Control room · {longDate()} · threat level <b className="text-[#141413]">{threat.label}</b>
          </p>
        </div>
        <div className="flex gap-2">
          <Link to="/tickets" className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-[#E3E0DA] bg-white text-[13px] font-semibold"><LifeBuoy size={15} /> Tickets</Link>
          <Link to="/security" className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-[#141413] text-white text-[13px] font-semibold"><ShieldAlert size={15} /> Security</Link>
        </div>
      </div>

      <KpiCards kpis={securityKpis(state)} />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 items-start">
        <div className="xl:col-span-2 space-y-4 min-w-0">
          <Card>
            <CardHeader title="Needs attention" icon={<ShieldAlert size={15} className="text-[#DC2626]" />} action={<Link to="/security" className="text-[12px] text-[#1D4ED8] font-medium">All alerts</Link>} />
            {alerts.length === 0 ? <p className="px-5 pb-5 text-[13px] text-[#686661]">All clear. The agents will tell you the moment something looks wrong.</p> : (
              <ul className="px-3 pb-3">
                {alerts.map((a) => (
                  <li key={a.id}>
                    <Link to={`/security?alert=${a.id}`} className="flex items-start gap-3 px-2 py-2.5 rounded-xl hover:bg-[#FBFAF8]">
                      <span className="pt-1.5"><SeverityDot s={a.severity} /></span>
                      <div className="flex-1 min-w-0">
                        <div className="text-[13px] font-semibold truncate">{a.title}</div>
                        <div className="text-[12px] text-[#686661] line-clamp-1">{a.summary}</div>
                        <div className="text-[11.5px] text-[#8A877F] mt-0.5">{SECURITY_AGENTS.find((g) => g.id === a.agentId)?.name} · {whenLabel(a.at, TODAY)}</div>
                      </div>
                      <SeverityPill s={a.severity} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <CardHeader title="AI security agents" icon={<Sparkles size={15} className="text-[#4F46E5]" />} action={<Link to="/security" className="text-[12px] text-[#1D4ED8] font-medium">Manage</Link>} />
            <ul className="grid sm:grid-cols-2 gap-2 px-5 pb-5">
              {SECURITY_AGENTS.map((g) => {
                const Icon = AGENT_ICONS[g.icon]
                const s = agentStatus(state.alerts, g.id)
                const on = state.agentsOn[g.id]
                return (
                  <li key={g.id} className="flex items-center gap-3 rounded-xl border border-[#ECEAE6] px-3 py-2.5">
                    <span className="w-8 h-8 rounded-lg grid place-items-center bg-[#F3F1ED]"><Icon size={15} /></span>
                    <div className="flex-1 min-w-0">
                      <div className="text-[13px] font-semibold truncate">{g.name}</div>
                      <div className="text-[11.5px] text-[#8A877F]">{on ? `Ran ${g.lastRun}` : 'Turned off'}</div>
                    </div>
                    {!on ? <Pill tone="red">Off</Pill> : s.worst ? <SeverityPill s={s.worst} /> : <Pill tone="green">OK</Pill>}
                  </li>
                )
              })}
            </ul>
          </Card>

          <PipelineSnapshot trend={SECURITY_TREND} title="Security activity, last 8 weeks" link={{ to: '/admin/audit', label: 'Audit log' }} />
        </div>

        <div className="space-y-4 min-w-0">
          <Card>
            <CardHeader title="Open tickets" icon={<LifeBuoy size={15} className="text-[#6D28D9]" />} action={<Link to="/tickets" className="text-[12px] text-[#1D4ED8] font-medium">All tickets</Link>} />
            <ul className="px-3 pb-3">
              {tickets.length === 0 && <li className="px-2 pb-2 text-[13px] text-[#686661]">No open tickets.</li>}
              {tickets.map((t) => (
                <li key={t.id}>
                  <Link to={`/tickets?id=${t.id}`} className="flex items-center gap-3 px-2 py-2 rounded-xl hover:bg-[#FBFAF8]">
                    <div className="flex-1 min-w-0">
                      <div className="text-[13px] font-semibold truncate">#{t.number} {t.subject}</div>
                      <div className="text-[11.5px] text-[#8A877F] truncate">{t.from.name} · {t.category} · {whenLabel(t.createdAt, TODAY)}</div>
                    </div>
                    <Pill tone={TICKET_STATUS_TONE[t.status]}>{TICKET_STATUS_LABEL[t.status]}</Pill>
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
          <Card>
            <CardHeader title="Latest activity" action={<Link to="/admin/audit" className="text-[12px] text-[#1D4ED8] font-medium">Audit log</Link>} />
            <ol className="px-5 pb-5 space-y-2.5">
              {audit.map((e) => (
                <li key={e.id} className="flex gap-2.5 text-[12.5px]">
                  <span className={`mt-1.5 w-1.5 h-1.5 rounded-full shrink-0 ${e.level === 'warning' ? 'bg-[#EA580C]' : 'bg-[#A8A29E]'}`} />
                  <div className="min-w-0"><b>{e.actor}</b> · {e.action} <span className="text-[#686661]">{e.target}</span><div className="text-[11px] text-[#8A877F]">{whenLabel(e.at, TODAY)}</div></div>
                </li>
              ))}
            </ol>
          </Card>
          <Link to="/admin/users">
            <Card className="p-5 flex items-center gap-3 hover:bg-[#FBFAF8]">
              <div className="flex-1">
                <div className="text-[13px] font-semibold">{state.users.filter((u) => u.active).length} people can sign in</div>
                <div className="text-[12px] text-[#686661]">Microsoft 365 work accounts only, with two-factor sign-in. No sign-up.</div>
              </div>
              <ChevronRight size={16} className="text-[#A8A29E]" />
            </Card>
          </Link>
        </div>
      </div>
    </div>
  )
}
