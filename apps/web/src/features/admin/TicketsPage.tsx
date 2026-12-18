import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { LifeBuoy, Sparkles } from 'lucide-react'
import { TODAY } from '@shared/comms-data'
import { LIMITS } from '@shared/limits'
import { TICKET_STATUS_LABEL, TICKET_STATUS_TONE, TICKET_VIEWS, filterTickets, whenLabel, type Ticket, type TicketStatus, type TicketView } from '@shared/security'
import { useRecruitment } from '../../state/recruitment'
import { useToast } from '../../components/Toast'
import { PageHeader } from '../../components/PageHeader'
import { Chips, SearchInput, Select } from '../../components/form'
import { TextArea } from '../../components/TextArea'
import { Avatar, Button, Card, Pill } from '../../components/ui'
import { useActor } from './useAdmin'

/** IT Admin answers the tickets staff raise. */
export function TicketsPage() {
  const { state } = useRecruitment()
  const [params, setParams] = useSearchParams()
  const [view, setView] = useState<TicketView>('Open')
  const [query, setQuery] = useState('')
  const list = filterTickets(state.tickets, view, query)
  const id = params.get('id') ?? list[0]?.id
  const ticket = state.tickets.find((t) => t.id === id)

  return (
    <div className="max-w-375 mx-auto">
      <PageHeader title="Tickets" subtitle="Help requests from everyone in the company. The support agent drafts a reply; you check it and send." />
      <div className="grid xl:grid-cols-[400px_1fr] gap-4 items-start">
        <Card>
          <div className="p-4 space-y-3 border-b border-[#F3F1ED]">
            <SearchInput value={query} onChange={(e) => setQuery(e.target.value)} maxLength={LIMITS.search} placeholder="Search tickets…" aria-label="Search tickets" />
            <Chips options={TICKET_VIEWS} value={view} onChange={setView} />
          </div>
          <ul>
            {list.length === 0 && <li className="px-5 py-8 text-center text-[13px] text-[#686661]">No tickets here.</li>}
            {list.map((t) => (
              <li key={t.id} className="border-t border-[#F3F1ED] first:border-t-0">
                <button type="button" onClick={() => setParams({ id: t.id })} className={`w-full text-left px-4 py-3 hover:bg-[#FBFAF8] ${t.id === id ? 'bg-[#F5F8FF]' : ''}`}>
                  <div className="flex items-center gap-2">
                    <span className="text-[13px] font-semibold flex-1 truncate">#{t.number} {t.subject}</span>
                    <Pill tone={TICKET_STATUS_TONE[t.status]}>{TICKET_STATUS_LABEL[t.status]}</Pill>
                  </div>
                  <div className="text-[12px] text-[#8A877F] mt-0.5">{t.from.name} · {t.category}{t.priority === 'High' ? ' · High priority' : ''} · {whenLabel(t.createdAt, TODAY)}</div>
                </button>
              </li>
            ))}
          </ul>
        </Card>
        {ticket ? <TicketThread key={ticket.id} ticket={ticket} manage /> : <Card className="p-10 text-center text-[13px] text-[#686661]"><LifeBuoy className="mx-auto mb-2 text-[#A8A29E]" /> Pick a ticket.</Card>}
      </div>
    </div>
  )
}

/** One ticket's conversation, with a reply box. IT also changes the status and can use the agent's draft. */
export function TicketThread({ ticket, manage = false }: { ticket: Ticket; manage?: boolean }) {
  const { dispatch } = useRecruitment()
  const actor = useActor()
  const toast = useToast()
  const [reply, setReply] = useState('')
  const send = () => {
    dispatch({ type: 'replyTicket', id: ticket.id, text: reply, ...actor() })
    setReply('')
    toast(manage ? `Reply sent to ${ticket.from.name}` : 'Reply sent to IT')
  }
  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-start gap-3">
        <div className="flex-1 min-w-0">
          <div className="text-[12px] text-[#8A877F]">#{ticket.number} · {ticket.category} · {ticket.priority} priority</div>
          <h2 className="text-[17px] font-bold">{ticket.subject}</h2>
          <div className="text-[12.5px] text-[#686661]">{manage ? `From ${ticket.from.name} · ${ticket.from.email}` : `Raised ${whenLabel(ticket.createdAt, TODAY)}`}</div>
        </div>
        {manage ? (
          <Select value={ticket.status} aria-label="Ticket status" onChange={(e) => { dispatch({ type: 'setTicketStatus', id: ticket.id, status: e.target.value as TicketStatus, ...actor() }); toast('Status changed') }}>
            {(Object.keys(TICKET_STATUS_LABEL) as TicketStatus[]).map((s) => <option key={s} value={s}>{TICKET_STATUS_LABEL[s]}</option>)}
          </Select>
        ) : <Pill tone={TICKET_STATUS_TONE[ticket.status]}>{TICKET_STATUS_LABEL[ticket.status]}</Pill>}
      </div>
      <ol className="mt-5 space-y-4">
        {ticket.messages.map((m, i) => (
          <li key={i} className={`flex gap-3 ${m.it ? 'flex-row-reverse text-right' : ''}`}>
            <Avatar initials={m.by.split(/\s+/).map((p) => p[0]).slice(0, 2).join('')} color={m.it ? '#BE123C' : '#57534E'} size={30} />
            <div className={`max-w-[80%] rounded-2xl px-3.5 py-2.5 text-[13px] whitespace-pre-wrap text-left ${m.it ? 'bg-[#EEF4FF]' : 'bg-[#F6F5F2]'}`}>
              <div className="text-[11.5px] text-[#8A877F] mb-0.5">{m.by}{m.it ? ' · IT' : ''} · {whenLabel(m.at, TODAY)}</div>
              {m.text}
            </div>
          </li>
        ))}
      </ol>
      {manage && ticket.suggestion && !reply && (
        <div className="mt-5 rounded-xl bg-[#F3EFFF] p-3.5">
          <div className="text-[12px] font-semibold text-[#5B21B6] flex items-center gap-1.5"><Sparkles size={13} /> Support agent's draft</div>
          <p className="text-[13px] mt-1 whitespace-pre-wrap">{ticket.suggestion}</p>
          <Button className="mt-2.5" onClick={() => setReply(ticket.suggestion!)}>Use this draft</Button>
        </div>
      )}
      <div className="mt-4">
        <TextArea rows={4} value={reply} onChange={(e) => setReply(e.target.value)} maxLength={LIMITS.message} aria-label="Reply" placeholder={manage ? `Reply to ${ticket.from.name}…` : 'Add more detail for IT…'} />
        <div className="mt-2 flex items-center gap-3">
          <span className="text-[11.5px] text-[#8A877F] tabular-nums">{reply.length} / {LIMITS.message}</span>
          <span className="text-[11.5px] text-[#8A877F]">Never share passwords or codes in a ticket.</span>
          <div className="flex-1" />
          <Button variant="primary" disabled={!reply.trim()} onClick={send}>Send reply</Button>
        </div>
      </div>
    </Card>
  )
}
