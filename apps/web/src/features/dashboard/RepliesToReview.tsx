import { useState } from 'react'
import { Send } from 'lucide-react'
import { Link } from 'react-router'
import { replyDrafts } from '@shared/recruitment'
import { TODAY } from '@shared/comms-data'
import { useRecruitment } from '../../state/recruitment'
import { Button, Card, CardHeader, Pill } from '../../components/ui'
import { Dialog } from '../../components/Dialog'
import { useToast } from '../../components/Toast'
import { LIMITS } from '@shared/limits'

type Draft = ReturnType<typeof replyDrafts>[number]

export function RepliesToReview() {
  const toast = useToast()
  const { state, dispatch } = useRecruitment()
  const replies = replyDrafts(state, TODAY)
  const [open, setOpen] = useState<Draft | null>(null)
  const [text, setText] = useState('')

  function review(r: Draft) {
    setOpen(r)
    setText(r.draft)
  }

  function send() {
    if (!open) return
    dispatch({ type: 'sendReply', messageId: open.messageId, body: text, id: `m-${Date.now()}`, at: `${TODAY}T${new Date().toTimeString().slice(0, 5)}` })
    toast(`Reply sent to ${open.from}`)
    setOpen(null)
  }

  return (
    <Card>
      <CardHeader title="Replies to review" action={<Link to="/inbox" className="text-[12px] text-[#1D4ED8] font-medium">Inbox</Link>} />
      {replies.length === 0 ? (
        <p className="px-5 pb-5 text-[13px] text-[#686661]">All caught up. No drafts waiting.</p>
      ) : (
        <ul className="px-3 pb-3">
          {replies.map((r) => (
            <li key={r.id}>
              <button type="button" onClick={() => review(r)}
                className="w-full text-left flex items-center gap-3 rounded-xl px-2 py-2.5 hover:bg-[#FBFAF8]">
                <div className="flex-1 min-w-0">
                  <div className="text-[13px] font-medium truncate">{r.from}</div>
                  <div className="text-[11.5px] text-[#8A877F] truncate">{r.subject}</div>
                </div>
                <Pill tone="green">Draft ready</Pill>
              </button>
            </li>
          ))}
        </ul>
      )}

      {open && (
        <Dialog title={`Reply to ${open.from}`} onClose={() => setOpen(null)}
          footer={<>
            <Button onClick={() => setOpen(null)}>Cancel</Button>
            <Button variant="primary" onClick={send} disabled={!text.trim()}><Send size={14} /> Send reply</Button>
          </>}>
          <div className="rounded-xl bg-[#FBFAF8] border border-[#ECEAE6] p-3 text-[12.5px]">
            <div className="flex justify-between text-[11.5px] text-[#8A877F]"><span>{open.subject}</span><span>{open.received}</span></div>
            <p className="mt-1 text-[#3D3B37]">{open.preview}</p>
          </div>
          <label className="block mt-4 text-[12px] font-medium text-[#3D3B37]">Your reply (drafted for you, edit before sending)</label>
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={8} maxLength={LIMITS.message}
            className="mt-1.5 w-full rounded-xl border border-[#E3E0DA] p-3 text-[13px] leading-relaxed outline-none focus:border-[#4F46E5]" />
        </Dialog>
      )}
    </Card>
  )
}
