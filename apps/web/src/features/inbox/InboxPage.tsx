import { useMemo, useState, type ReactNode } from 'react'
import { useSearchParams } from 'react-router'
import { Archive, Flag, MailOpen, Send, Sparkles, Trash2 } from 'lucide-react'
import { TODAY } from '@shared/comms-data'
import { CATEGORY_TONE, MAIL_FILTERS, dayLabel, filterMessages, mailTime, unreadCount, type MailFilter } from '@shared/recruitment'
import type { MailMessage } from '@shared/types'
import { useRecruitment } from '../../state/recruitment'
import { useToast } from '../../components/Toast'
import { PageHeader } from '../../components/PageHeader'
import { Chips, SearchInput } from '../../components/form'
import { Button, Card, Pill } from '../../components/ui'
import { LinkChips } from '../../components/LinkChips'
import { TextArea } from '../../components/TextArea'

export function InboxPage() {
  const { state, dispatch } = useRecruitment()
  const [params, setParams] = useSearchParams()
  const [filter, setFilter] = useState<MailFilter>('All')
  const [query, setQuery] = useState('')

  const list = useMemo(() => filterMessages(state.messages, filter, query), [state.messages, filter, query])
  const selectedId = params.get('m')
  const selected = state.messages.find((m) => m.id === selectedId)
  const drafts = state.messages.filter((m) => m.folder === 'inbox' && m.draft).length

  function open(m: MailMessage) {
    if (m.unread) dispatch({ type: 'setUnread', messageId: m.id, unread: false })
    setParams({ m: m.id })
  }
  const close = () => setParams({})

  return (
    <div className="max-w-375 mx-auto">
      <div className={selected ? 'hidden lg:block' : ''}>
        <PageHeader title="Inbox" subtitle={`${unreadCount(state)} unread · ${drafts} ${drafts === 1 ? 'reply' : 'replies'} drafted for you`} />
      </div>

      <div className="grid lg:grid-cols-[400px_1fr] gap-4 items-start">
        <div className={`space-y-3 min-w-0 ${selected ? 'hidden lg:block' : ''}`}>
          <SearchInput value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search mail" />
          <Chips options={MAIL_FILTERS} value={filter} onChange={setFilter} />
          <Card>
            {list.length === 0 ? (
              <p className="p-8 text-center text-[13px] text-[#686661]">Nothing here.</p>
            ) : (
              <ul className="divide-y divide-[#F3F1ED]">
                {list.map((m) => (
                  <li key={m.id}>
                    <button type="button" onClick={() => open(m)} aria-current={m.id === selectedId}
                      className={`w-full text-left px-4 py-3 flex gap-3 hover:bg-[#FBFAF8] ${m.id === selectedId ? 'bg-[#F5F4FF]' : ''}`}>
                      <span className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${m.unread ? 'bg-[#4F46E5]' : 'bg-transparent'}`} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-baseline gap-2">
                          <span className={`flex-1 truncate text-[13px] ${m.unread ? 'font-semibold' : 'font-medium'}`}>
                            {m.folder === 'sent' ? `To ${m.to}` : m.from}
                          </span>
                          <span className="text-[11px] text-[#8A877F] shrink-0">{mailTime(m.at, TODAY)}</span>
                        </div>
                        <div className={`text-[12.5px] truncate ${m.unread ? 'text-[#141413]' : 'text-[#57554F]'}`}>{m.subject}</div>
                        <div className="text-[11.5px] text-[#8A877F] truncate">{m.body.split('\n').filter(Boolean)[1] ?? m.body}</div>
                        {(m.draft || m.flagged || m.repliedAt) && (
                          <div className="flex gap-1.5 mt-1.5">
                            {m.draft && <Pill tone="green">Draft ready</Pill>}
                            {m.repliedAt && <Pill>Replied</Pill>}
                            {m.flagged && <Pill tone="amber">Flagged</Pill>}
                          </div>
                        )}
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        {selected ? (
          <MessageView key={selected.id} message={selected} onClose={close} />
        ) : (
          <Card className="hidden lg:grid place-items-center min-h-100 text-[13px] text-[#8A877F]">Choose a message to read it</Card>
        )}
      </div>
    </div>
  )
}

function MessageView({ message: m, onClose }: { message: MailMessage; onClose: () => void }) {
  const { dispatch } = useRecruitment()
  const toast = useToast()
  const [reply, setReply] = useState(m.draft ?? '')

  function send() {
    dispatch({ type: 'sendReply', messageId: m.id, body: reply, id: `m-${Date.now()}`, at: `${TODAY}T${new Date().toTimeString().slice(0, 5)}` })
    toast(`Reply sent to ${m.from.split(' · ')[0]}`)
    setReply('')
  }

  return (
    <Card className="min-w-0">
      <div className="px-5 pt-4 pb-3 border-b border-[#ECEAE6] flex items-center gap-1.5">
        <button type="button" onClick={onClose} className="lg:hidden text-[12.5px] text-[#686661] mr-auto">‹ Inbox</button>
        <div className="hidden lg:block mr-auto"><Pill tone={CATEGORY_TONE[m.category]}>{m.category}</Pill></div>
        {m.folder === 'inbox' && <>
          <IconAction label={m.flagged ? 'Remove flag' : 'Flag'} on={m.flagged} onClick={() => dispatch({ type: 'toggleFlag', messageId: m.id })}><Flag size={15} /></IconAction>
          <IconAction label="Mark as unread" onClick={() => { dispatch({ type: 'setUnread', messageId: m.id, unread: true }); onClose() }}><MailOpen size={15} /></IconAction>
          <IconAction label="Archive" onClick={() => { dispatch({ type: 'archiveMessage', messageId: m.id }); toast('Archived'); onClose() }}><Archive size={15} /></IconAction>
        </>}
      </div>

      <div className="px-5 py-4">
        <h2 className="text-[17px] font-semibold tracking-tight">{m.subject}</h2>
        <div className="mt-1 text-[12.5px] text-[#686661]">
          <span className="font-medium text-[#141413]">{m.from}</span> &lt;{m.fromEmail}&gt;
          <span className="block sm:inline sm:before:content-['·'] sm:before:mx-1.5">{dayLabel(m.at)} at {m.at.slice(11, 16)}</span>
        </div>
        <div className="mt-3"><LinkChips links={m.links} /></div>
        <p className="mt-4 whitespace-pre-line text-[13.5px] leading-relaxed text-[#3D3B37]">{m.body}</p>
      </div>

      {m.folder === 'inbox' && (
        <div className="px-5 pb-5">
          {m.repliedAt && !m.draft && reply === '' && (
            <p className="text-[12px] text-[#15803D] mb-3">You replied {dayLabel(m.repliedAt)} at {m.repliedAt.slice(11, 16)}. It's in Sent.</p>
          )}
          <div className={`rounded-2xl border p-3 ${m.draft ? 'border-[#CFE8DE] bg-[#F4FBF8]' : 'border-[#ECEAE6] bg-[#FBFAF8]'}`}>
            <div className="flex items-center gap-1.5 text-[12px] font-semibold mb-2">
              {m.draft ? <><Sparkles size={14} className="text-[#0F766E]" /> Reply drafted for you. Check it before sending.</> : 'Reply'}
            </div>
            <TextArea value={reply} onChange={(e) => setReply(e.target.value)} rows={m.draft ? 8 : 4} placeholder="Write a reply" aria-label="Reply" />
            <div className="flex justify-end gap-2 mt-2">
              {m.draft && <Button onClick={() => { dispatch({ type: 'discardDraft', messageId: m.id }); setReply('') }}><Trash2 size={14} /> Discard draft</Button>}
              <Button variant="primary" onClick={send} disabled={!reply.trim()}><Send size={14} /> Send</Button>
            </div>
          </div>
        </div>
      )}
    </Card>
  )
}

function IconAction({ label, onClick, on, children }: { label: string; onClick: () => void; on?: boolean; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} title={label} aria-pressed={on}
      className={`w-8 h-8 grid place-items-center rounded-lg hover:bg-[#F1EFEB] ${on ? 'text-[#B45309]' : 'text-[#686661]'}`}>
      {children}
    </button>
  )
}
