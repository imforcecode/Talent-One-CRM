import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Mail, Phone, Plus } from 'lucide-react'
import { TODAY } from '@shared/comms-data'
import { HEALTH_TONE, clientJobs, repOf } from '@shared/sales'
import { rand } from '@shared/insights'
import { dayLabel, relativeDay } from '@shared/recruitment'
import type { Client } from '@shared/types'
import { useUser } from '../../auth/session'
import { useRecruitment } from '../../state/recruitment'
import { useDial } from '../../calls/useDial'
import { useToast } from '../../components/Toast'
import { BackLink } from '../../components/PageHeader'
import { Dialog } from '../../components/Dialog'
import { Field, TextInput } from '../../components/form'
import { Button, Card, CardHeader, Pill } from '../../components/ui'
import { newId, nowStamp } from '../../lib/id'
import { CompanyTile } from './bits'
import { Timeline } from './Timeline'

export function ClientDetailPage() {
  const { id } = useParams()
  const { state } = useRecruitment()
  const client = state.clients.find((c) => c.id === id)
  if (!client) return <div className="max-w-375 mx-auto"><BackLink to="/clients" label="Clients" /><p className="text-[13px] text-[#686661]">That client isn't in the CRM.</p></div>
  return <ClientView key={client.id} client={client} />
}

function ClientView({ client: c }: { client: Client }) {
  const { state } = useRecruitment()
  const dial = useDial()
  const navigate = useNavigate()
  const [asking, setAsking] = useState(false)
  const jobs = clientJobs(state, c)
  const lead = state.leads.find((l) => l.id === c.leadId)

  return (
    <div className="max-w-375 mx-auto">
      <BackLink to="/clients" label="Clients" />
      <div className="flex flex-col md:flex-row md:items-end gap-4 mb-4">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <CompanyTile name={c.company} size={52} />
          <div>
            <div className="flex items-center gap-2"><h1 className="text-[22px] md:text-[24px] font-bold tracking-tight">{c.company}</h1><Pill tone={HEALTH_TONE[c.health]}>{c.health}</Pill></div>
            <p className="text-[13px] text-[#686661]">{c.sector} · {c.city} · Client since {dayLabel(c.since)} {c.since.slice(0, 4)}</p>
          </div>
        </div>
        <Button variant="primary" onClick={() => setAsking(true)}><Plus size={15} /> Ask Recruitment for roles</Button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        <Stat label="Invoiced this year" value={rand(c.revenueYtd)} />
        <Stat label="Placements this year" value={String(c.placementsYtd)} />
        <Stat label="Open jobs" value={String(jobs.filter((j) => j.status === 'Open').length)} />
        <Stat label="Agreement renews" value={`${dayLabel(c.renewal)} ${c.renewal.slice(0, 4)}`} />
      </div>

      <div className="grid xl:grid-cols-[1fr_360px] gap-4 items-start">
        <div className="space-y-4 min-w-0">
          <Card>
            <CardHeader title="Roles" />
            <div className="px-5 pb-5 space-y-3 text-[13px]">
              {jobs.length === 0 && c.requestedRoles.length === 0 && <p className="text-[#686661]">No roles yet. Ask Recruitment to open some when the client is ready.</p>}
              {jobs.map((j) => (
                <div key={j.id} className="flex items-center gap-3">
                  <span className="flex-1"><b>{j.title}</b> <span className="text-[#6B6862]">· {j.code} · {j.location}</span></span>
                  <Pill tone={j.status === 'Open' ? 'blue' : 'neutral'}>{j.status}</Pill>
                </div>
              ))}
              {c.requestedRoles.map((r, i) => (
                <div key={i} className="flex items-center gap-3">
                  <span className="flex-1">{r}</span>
                  <Pill tone="amber">Asked for</Pill>
                </div>
              ))}
            </div>
          </Card>
          <Timeline target={{ kind: 'client', id: c.id }} activity={c.activity} />
        </div>
        <div className="space-y-4 min-w-0">
          <Card>
            <CardHeader title="People" />
            <ul className="px-5 pb-5 space-y-4">
              {c.contacts.map((p) => (
                <li key={p.email} className="text-[13px]">
                  <div className="font-semibold">{p.name}</div>
                  <div className="text-[#686661] mb-2">{p.title}</div>
                  <div className="flex flex-wrap gap-2">
                    {p.phone && <Button className="h-8" onClick={() => dial(p.phone, `${p.name} · ${c.company}`)}><Phone size={14} /> {p.phone}</Button>}
                    <Button className="h-8" onClick={() => navigate(`/inbox?compose=new&to=${encodeURIComponent(p.email)}`)}><Mail size={14} /> Email</Button>
                  </div>
                </li>
              ))}
            </ul>
          </Card>
          <Card>
            <CardHeader title="Agreement" />
            <div className="px-5 pb-5 text-[13px] space-y-2">
              <div><span className="text-[#6B6862]">Fees </span>{c.terms}</div>
              <div><span className="text-[#6B6862]">Renews </span>{relativeDay(c.renewal, TODAY)} {c.renewal.slice(0, 4)}</div>
              <div><span className="text-[#6B6862]">Account owner </span>{repOf(c.ownerId)?.name ?? '—'}</div>
              {lead && <div><span className="text-[#6B6862]">Won from </span><Link to={`/leads/${lead.id}`} className="text-[#1D4ED8] font-medium">the {lead.company} lead</Link></div>}
            </div>
          </Card>
        </div>
      </div>
      {asking && <AskRolesDialog client={c} onClose={() => setAsking(false)} />}
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <Card className="p-4">
      <div className="text-[12px] text-[#686661]">{label}</div>
      <div className="text-[18px] font-bold tabular-nums mt-1">{value}</div>
    </Card>
  )
}

function AskRolesDialog({ client, onClose }: { client: Client; onClose: () => void }) {
  const user = useUser()
  const { dispatch } = useRecruitment()
  const toast = useToast()
  const [roles, setRoles] = useState('')
  function save() {
    dispatch({ type: 'requestRoles', clientId: client.id, roles, at: nowStamp(), byName: user.name, taskId: newId('t') })
    toast('Added to the client and to your tasks')
    onClose()
  }
  return (
    <Dialog title={`Roles for ${client.company}`} onClose={onClose}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save} disabled={!roles.trim()}>Ask Recruitment</Button></>}>
      <p className="text-[13px] text-[#57554F] mb-3">Recruitment opens these as jobs. A task to brief them is added to your list.</p>
      <Field label="Roles"><TextInput value={roles} onChange={(e) => setRoles(e.target.value)} placeholder="e.g. 2 boilermakers, start February" autoFocus /></Field>
    </Dialog>
  )
}
