import { accountSignature } from '@shared/recruitment'
import { useMemo, useRef, useState } from 'react'
import { SignatureImages } from '../../components/RichText'
import { Paperclip, Send, Trash2, X } from 'lucide-react'
import { contacts as allContacts, draftHasContent, fileSize, recipientLine, sendProblem, type DraftInput } from '@shared/mail'
import { useRecruitment } from '../../state/recruitment'
import { useToast } from '../../components/Toast'
import { Button, Card } from '../../components/ui'
import { LinkChips } from '../../components/LinkChips'
import { newId, nowStamp } from '../../lib/id'
import { RecipientInput } from './RecipientInput'
import { LIMITS } from '@shared/limits'

/**
 * New mail, reply, forward or an opened draft. Closing keeps your work in
 * Drafts; Discard throws it away.
 */
export function Compose({ initial, draftId, title, onDone }: {
  initial: DraftInput
  /** Set when editing a saved draft, so saving replaces it. */
  draftId?: string
  title: string
  onDone: (result: 'sent' | 'saved' | 'discarded' | 'closed') => void
}) {
  const { state, dispatch } = useRecruitment()
  const toast = useToast()
  const [id] = useState(() => draftId ?? newId('m'))
  const [draft, setDraft] = useState<DraftInput>(initial)
  const [showCc, setShowCc] = useState(initial.cc.length > 0)
  const [tried, setTried] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)
  const contacts = useMemo(() => allContacts(state), [state])
  const set = <K extends keyof DraftInput>(k: K, v: DraftInput[K]) => setDraft((d) => ({ ...d, [k]: v }))
  const problem = sendProblem(draft)
  const changed = JSON.stringify(draft) !== JSON.stringify(initial)

  function send() {
    setTried(true)
    if (problem) return
    dispatch({ type: 'sendMessage', id, draft, at: nowStamp() })
    toast(`Sent to ${recipientLine(draft.to)}`)
    onDone('sent')
  }

  function save(quiet = false) {
    dispatch({ type: 'saveDraft', id, draft, at: nowStamp() })
    if (!quiet) toast('Saved to Drafts')
    onDone('saved')
  }

  function close() {
    if (draftHasContent(draft, accountSignature(state.account)) && (changed || !draftId)) save()
    else onDone('closed')
  }

  function discard() {
    if (draftId) dispatch({ type: 'deleteMessage', messageId: draftId })
    toast('Draft discarded')
    onDone('discarded')
  }

  return (
    <Card className="min-w-0 flex flex-col">
      <div className="flex items-center gap-2 px-5 py-3 border-b border-[#ECEAE6]">
        <h2 className="text-[14px] font-semibold mr-auto truncate">{title}</h2>
        {draftId && !changed && <span className="text-[11.5px] text-[#8A877F]">Saved</span>}
        <button type="button" onClick={close} aria-label="Close and keep in Drafts" title="Close and keep in Drafts"
          className="w-8 h-8 grid place-items-center rounded-lg text-[#686661] hover:bg-[#F1EFEB]"><X size={16} /></button>
      </div>

      <div className="px-5">
        <div className="flex items-start">
          <div className="flex-1 min-w-0">
            <RecipientInput label="To" value={draft.to} onChange={(v) => set('to', v)} contacts={contacts} autoFocus={draft.to.length === 0} />
          </div>
          {!showCc && <button type="button" onClick={() => setShowCc(true)} className="text-[12.5px] text-[#1D4ED8] font-medium pt-3 pl-2">Cc</button>}
        </div>
        {showCc && <RecipientInput label="Cc" value={draft.cc} onChange={(v) => set('cc', v)} contacts={contacts} />}
        <div className="flex items-center gap-2 border-b border-[#ECEAE6] py-1.5">
          <span className="text-[12.5px] text-[#8A877F] w-10 shrink-0">Subject</span>
          <input value={draft.subject} maxLength={LIMITS.subject} onChange={(e) => set('subject', e.target.value)} aria-label="Subject" autoFocus={draft.to.length > 0 && !draft.subject}
            className="flex-1 h-8 outline-none text-[13.5px] font-medium bg-transparent" />
        </div>
      </div>

      {draft.links.length > 0 && <div className="px-5 pt-3"><LinkChips links={draft.links} /></div>}

      <textarea value={draft.body} maxLength={LIMITS.message * 4} onChange={(e) => set('body', e.target.value)} aria-label="Message" autoFocus={draft.to.length > 0 && !!draft.subject}
        onFocus={(e) => { if (!draft.replyToId && draft.body.startsWith('\n\n')) e.currentTarget.setSelectionRange(0, 0) }}
        className="flex-1 min-h-72 px-5 py-4 text-[13.5px] leading-relaxed outline-none resize-none" placeholder="Write your message" />

      {!!draft.signatureImages?.length && (
        <div className="px-5 pb-3">
          <div className="text-[11px] text-[#8A877F] mb-1.5">Signature pictures</div>
          <SignatureImages images={draft.signatureImages} onRemove={(id) => set('signatureImages', draft.signatureImages!.filter((x) => x.id !== id))} />
        </div>
      )}

      {draft.attachments.length > 0 && (
        <ul className="px-5 pb-3 flex flex-wrap gap-2">
          {draft.attachments.map((a) => (
            <li key={a.name} className="inline-flex items-center gap-2 h-8 pl-3 pr-1 rounded-lg border border-[#E3E0DA] text-[12.5px]">
              <Paperclip size={13} className="text-[#8A877F]" /> {a.name} <span className="text-[#8A877F]">{fileSize(a.size)}</span>
              <button type="button" aria-label={`Remove ${a.name}`} onClick={() => set('attachments', draft.attachments.filter((x) => x !== a))}
                className="w-6 h-6 grid place-items-center rounded-md hover:bg-[#F1EFEB]"><X size={12} /></button>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap items-center gap-2 px-5 py-3 border-t border-[#ECEAE6]">
        <Button variant="primary" onClick={send}><Send size={14} /> Send</Button>
        <Button onClick={() => fileInput.current?.click()}><Paperclip size={14} /> Attach</Button>
        <input ref={fileInput} type="file" multiple hidden
          onChange={(e) => {
            const files = Array.from(e.target.files ?? []).map((f) => ({ name: f.name, size: f.size }))
            set('attachments', [...draft.attachments, ...files.filter((f) => !draft.attachments.some((a) => a.name === f.name))])
            e.target.value = ''
          }} />
        <Button onClick={() => save()} disabled={!draftHasContent(draft, accountSignature(state.account))}>Save draft</Button>
        {tried && problem && <span className="text-[12px] text-[#B91C1C]">{problem}</span>}
        <Button variant="ghost" className="ml-auto text-[#B91C1C] hover:bg-[#FEF2F2]" onClick={discard}><Trash2 size={14} /> Discard</Button>
      </div>
    </Card>
  )
}
