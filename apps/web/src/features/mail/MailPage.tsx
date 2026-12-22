import { accountSignature } from '@shared/recruitment'
import { outreachFor } from '@shared/scout'
import { useUser } from '../../auth/session'
import { linksForEmail } from '@shared/sales'
import { useMemo, useState, type ReactNode } from 'react'
import { useSearchParams } from 'react-router'
import {
  Archive, ArchiveRestore, FileEdit, Flag, Forward, Inbox, MailOpen, Paperclip, PenSquare, Reply, ReplyAll, Send, Sparkles, Trash2,
} from 'lucide-react'
import { TODAY } from '@shared/comms-data'
import {
  FOLDERS, INBOX_VIEWS, mailPreview, composeFrom, contacts, draftFromMessage, emptyDraft, fileSize, folderBadge, listName, messagesIn,
  recipientLine, type InboxView, type ReplyMode,
} from '@shared/mail'
import { CATEGORY_TONE, dayLabel, mailTime } from '@shared/recruitment'
import type { MailFolder, MailMessage } from '@shared/types'
import { useRecruitment } from '../../state/recruitment'
import { useToast } from '../../components/Toast'
import { Chips, SearchInput } from '../../components/form'
import { Button, Card, Pill } from '../../components/ui'
import { LinkChips } from '../../components/LinkChips'
import { LinkifiedText, SignatureImages } from '../../components/RichText'
import { Compose } from './Compose'

const FOLDER_ICON: Record<MailFolder, typeof Inbox> = { inbox: Inbox, drafts: FileEdit, sent: Send, archive: Archive, trash: Trash2 }
const REPLY_MODES = ['reply', 'replyAll', 'forward'] as const

export function MailPage() {
  const { state, dispatch } = useRecruitment()
  const user = useUser()
  const [params, setParams] = useSearchParams()
  const [view, setView] = useState<InboxView>('All')
  const [query, setQuery] = useState('')

  const folder = (FOLDERS.find((f) => f.id === params.get('folder'))?.id ?? 'inbox') as MailFolder
  const selectedId = params.get('m')
  const selected = state.messages.find((m) => m.id === selectedId)
  const composeParam = params.get('compose')
  const list = useMemo(() => messagesIn(state.messages, folder, view, query), [state.messages, folder, view, query])

  const go = (next: Record<string, string>) => setParams({ folder, ...next })
  function open(m: MailMessage) {
    if (m.unread) dispatch({ type: 'setUnread', messageId: m.id, unread: false })
    go({ m: m.id })
  }
  const done = () => setParams(folder === 'inbox' ? {} : { folder })

  // What the right-hand pane shows.
  let pane: ReactNode = null
  const editingDraft = selected?.folder === 'drafts' && !composeParam
  const signal = composeParam === 'new' ? state.signals.find((s) => s.id === params.get('signal')) : undefined
  if (signal) {
    const pitch = outreachFor(signal, { name: user.name, title: user.title, phone: state.account.callerId })
    const draft = { ...emptyDraft([{ name: signal.contact.name, email: signal.contact.email }], [], accountSignature(state.account)), subject: pitch.emailSubject, body: pitch.emailBody }
    pane = <Compose key={`signal-${signal.id}`} title="New email" initial={draft} onDone={done} />
  } else if (composeParam === 'new') {
    const toEmail = params.get('to')
    const to = toEmail ? [contacts(state).find((c) => c.email === toEmail) ?? { name: '', email: toEmail }] : []
    const candidate = state.candidates.find((c) => c.email === toEmail)
    pane = <Compose key="new" title="New email" initial={emptyDraft(to, candidate ? [{ kind: 'candidate', id: candidate.id }] : linksForEmail(state, toEmail ?? undefined), accountSignature(state.account))} onDone={done} />
  } else if (selected && REPLY_MODES.includes(composeParam as ReplyMode)) {
    const mode = composeParam as ReplyMode
    pane = <Compose key={`${mode}-${selected.id}`} title={mode === 'forward' ? 'Forward' : mode === 'replyAll' ? 'Reply all' : 'Reply'}
      initial={composeFrom(selected, mode, accountSignature(state.account), state.me)} onDone={done} />
  } else if (editingDraft && selected) {
    pane = <Compose key={`draft-${selected.id}`} title="Draft" draftId={selected.id} initial={draftFromMessage(selected)} onDone={() => setParams({ folder: 'drafts' })} />
  } else if (selected) {
    pane = <MessageView key={selected.id} m={selected} onClose={() => go({})} onCompose={(mode) => go({ m: selected.id, compose: mode })} />
  }

  return (
    <div className="max-w-375 mx-auto">
      <h1 className="sr-only">Inbox</h1>
      <div className="grid lg:grid-cols-[180px_340px_1fr] xl:grid-cols-[200px_380px_1fr] gap-4 items-start">
        {/* Folders */}
        <nav aria-label="Mail folders" className={`space-y-3 ${pane ? 'hidden lg:block' : ''}`}>
          <Button variant="primary" className="w-full h-10" onClick={() => go({ compose: 'new' })}><PenSquare size={15} /> New email</Button>
          <ul className="flex lg:flex-col gap-1 overflow-x-auto">
            {FOLDERS.map((f) => {
              const Icon = FOLDER_ICON[f.id]
              const n = folderBadge(state.messages, f.id)
              const on = f.id === folder
              return (
                <li key={f.id}>
                  <button type="button" onClick={() => setParams(f.id === 'inbox' ? {} : { folder: f.id })} aria-current={on ? 'page' : undefined}
                    className={`w-full flex items-center gap-2.5 h-9 px-3 rounded-lg text-[13px] whitespace-nowrap ${on ? 'bg-[#141413] text-white font-semibold' : 'text-[#3D3B37] hover:bg-[#F1EFEB]'}`}>
                    <Icon size={15} /> <span className="flex-1 text-left">{f.label}</span>
                    {n > 0 && <span className={`text-[12px] font-semibold ${on ? 'text-white' : 'text-[#4F46E5]'}`}>{n}</span>}
                  </button>
                </li>
              )
            })}
          </ul>
        </nav>

        {/* Message list */}
        <div className={`space-y-3 min-w-0 ${pane ? 'hidden lg:block' : ''}`}>
          <SearchInput value={query} onChange={(e) => setQuery(e.target.value)} placeholder={`Search ${FOLDERS.find((f) => f.id === folder)!.label}`} />
          {folder === 'inbox' && <Chips options={INBOX_VIEWS} value={view} onChange={setView} />}
          {folder === 'trash' && list.length > 0 && <p className="text-[12px] text-[#6B6862]">Deleting from here removes mail for good.</p>}
          <Card>
            {list.length === 0 ? (
              <p className="p-8 text-center text-[13px] text-[#686661]">{query ? 'No mail matches.' : 'Nothing here.'}</p>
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
                            {m.folder === 'drafts' && <span className="text-[#B91C1C]">[Draft] </span>}{listName(m, state.me)}
                          </span>
                          {m.attachments.length > 0 && <Paperclip size={12} className="text-[#6B6862] shrink-0" />}
                          <span className="text-[12px] text-[#6B6862] shrink-0">{mailTime(m.at, TODAY)}</span>
                        </div>
                        <div className={`text-[12.5px] truncate ${m.unread ? 'text-[#141413]' : 'text-[#57554F]'}`}>{m.subject || '(No subject)'}</div>
                        <div className="text-[12px] text-[#6B6862] truncate">{mailPreview(m)}</div>
                        {(m.draft || m.flagged || m.repliedAt) && (
                          <div className="flex gap-1.5 mt-1.5">
                            {m.draft && <Pill tone="green">Reply drafted</Pill>}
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

        {/* Reading pane or compose */}
        {pane ?? (
          <Card className="hidden lg:grid place-items-center min-h-100 text-[13px] text-[#6B6862]">
            <div className="text-center space-y-3">
              <p>Choose a message to read it</p>
              <Button onClick={() => go({ compose: 'new' })}><PenSquare size={14} /> New email</Button>
            </div>
          </Card>
        )}
      </div>
    </div>
  )
}

function MessageView({ m, onClose, onCompose }: { m: MailMessage; onClose: () => void; onCompose: (mode: ReplyMode) => void }) {
  const { dispatch } = useRecruitment()
  const toast = useToast()
  const inTrash = m.folder === 'trash'
  const act = (fn: () => void, message: string, close = true) => { fn(); toast(message); if (close) onClose() }

  return (
    <Card className="min-w-0">
      <div className="px-3 sm:px-5 py-2.5 border-b border-[#ECEAE6] flex flex-wrap items-center gap-1">
        <button type="button" onClick={onClose} className="lg:hidden text-[12.5px] text-[#686661] mr-2">‹ Back</button>
        {!inTrash && <>
          <Button variant="ghost" className="h-8 px-2.5 text-[#141413]" onClick={() => onCompose('reply')}><Reply size={15} /> Reply</Button>
          <Button variant="ghost" className="h-8 px-2.5 text-[#141413]" onClick={() => onCompose('replyAll')}><ReplyAll size={15} /> <span className="hidden sm:inline">Reply all</span></Button>
          <Button variant="ghost" className="h-8 px-2.5 text-[#141413]" onClick={() => onCompose('forward')}><Forward size={15} /> <span className="hidden sm:inline">Forward</span></Button>
        </>}
        <span className="flex-1" />
        {m.folder === 'inbox' && <>
          <IconAction label={m.flagged ? 'Remove flag' : 'Flag'} on={m.flagged} onClick={() => dispatch({ type: 'toggleFlag', messageId: m.id })}><Flag size={15} /></IconAction>
          <IconAction label="Mark as unread" onClick={() => act(() => dispatch({ type: 'setUnread', messageId: m.id, unread: true }), 'Marked as unread')}><MailOpen size={15} /></IconAction>
          <IconAction label="Archive" onClick={() => act(() => dispatch({ type: 'archiveMessage', messageId: m.id }), 'Archived')}><Archive size={15} /></IconAction>
        </>}
        {inTrash && <IconAction label="Restore" onClick={() => act(() => dispatch({ type: 'restoreMessage', messageId: m.id }), 'Restored')}><ArchiveRestore size={15} /></IconAction>}
        <IconAction label={inTrash ? 'Delete for good' : 'Delete'} danger
          onClick={() => act(() => dispatch({ type: 'deleteMessage', messageId: m.id }), inTrash ? 'Deleted for good' : 'Moved to Deleted')}><Trash2 size={15} /></IconAction>
      </div>

      <div className="px-5 py-4">
        <div className="flex items-start gap-3">
          <h2 className="flex-1 text-[17px] font-semibold tracking-tight">{m.subject || '(No subject)'}</h2>
          <Pill tone={CATEGORY_TONE[m.category]}>{m.category}</Pill>
        </div>
        <div className="mt-2 text-[12.5px] text-[#686661] space-y-0.5">
          <div><span className="font-medium text-[#141413]">{m.from}</span> &lt;{m.fromEmail}&gt;</div>
          <div>To: {recipientLine(m.to) || '(No recipients)'}{m.cc.length > 0 && <> · Cc: {recipientLine(m.cc)}</>}</div>
          <div>{dayLabel(m.at)} at {m.at.slice(11, 16)}</div>
        </div>
        <div className="mt-3"><LinkChips links={m.links} /></div>
        <LinkifiedText text={m.body} className="mt-4 text-[13.5px] leading-relaxed text-[#3D3B37]" />
        {!!m.signatureImages?.length && <div className="mt-3"><SignatureImages images={m.signatureImages} /></div>}
        {m.attachments.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-2">
            {m.attachments.map((a) => (
              <li key={a.name}>
                <button type="button" onClick={() => toast('Attachments open once Microsoft 365 is connected')}
                  className="inline-flex items-center gap-2 h-10 px-3 rounded-xl border border-[#E3E0DA] text-[12.5px] hover:bg-[#FBFAF8]">
                  <Paperclip size={14} className="text-[#6B6862]" /> <span className="font-medium">{a.name}</span> <span className="text-[#6B6862]">{fileSize(a.size)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {m.folder === 'inbox' && m.draft && (
        <div className="mx-5 mb-5 rounded-2xl border border-[#CFE8DE] bg-[#F4FBF8] p-4">
          <div className="flex items-center gap-1.5 text-[12.5px] font-semibold"><Sparkles size={14} className="text-[#0F766E]" /> Reply drafted for you</div>
          <p className="mt-2 text-[12.5px] text-[#3D3B37] whitespace-pre-line line-clamp-4">{m.draft}</p>
          <div className="flex gap-2 mt-3">
            <Button variant="primary" onClick={() => onCompose('reply')}><Reply size={14} /> Review and send</Button>
            <Button onClick={() => dispatch({ type: 'discardDraft', messageId: m.id })}>Dismiss</Button>
          </div>
        </div>
      )}
      {m.repliedAt && <p className="px-5 pb-5 text-[12px] text-[#15803D]">You replied {dayLabel(m.repliedAt)} at {m.repliedAt.slice(11, 16)}.</p>}
    </Card>
  )
}

function IconAction({ label, onClick, on, danger, children }: { label: string; onClick: () => void; on?: boolean; danger?: boolean; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} title={label} aria-pressed={on}
      className={`w-8 h-8 grid place-items-center rounded-lg ${danger ? 'text-[#B91C1C] hover:bg-[#FEF2F2]' : on ? 'text-[#B45309] hover:bg-[#F1EFEB]' : 'text-[#686661] hover:bg-[#F1EFEB]'}`}>
      {children}
    </button>
  )
}
