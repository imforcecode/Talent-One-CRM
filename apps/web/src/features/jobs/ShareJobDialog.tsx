import { useState } from 'react'
import { Check, Copy, Link2, Mail, MessageCircle } from 'lucide-react'
import type { ComponentType } from 'react'
import { NEEDS_PASTE, SOCIAL_NETWORKS, jobPostText, jobUrl, shareLink } from '@shared/jobs'
import type { Job, SocialNetwork } from '@shared/types'
import { useUser } from '../../auth/session'
import { useRecruitment } from '../../state/recruitment'
import { useToast } from '../../components/Toast'
import { Dialog } from '../../components/Dialog'
import { TextArea } from '../../components/TextArea'
import { Button, Pill } from '../../components/ui'
import { nowStamp } from '../../lib/id'
import { openExternal } from '../../lib/openExternal'

/** Plain letter marks for the networks; lucide no longer ships brand logos. */
const mark = (letter: string) => function Mark({ size = 15 }: { size?: number }) {
  return <span aria-hidden style={{ width: size, height: size, fontSize: size * 0.6 }} className="inline-grid place-items-center rounded-[4px] border-[1.5px] border-current font-bold leading-none">{letter}</span>
}
const ICON: Record<SocialNetwork, ComponentType<{ size?: number }>> = { LinkedIn: mark('in'), Facebook: mark('f'), X: mark('X'), WhatsApp: MessageCircle, Email: Mail, Link: Link2 }
const LABEL: Record<SocialNetwork, string> = { LinkedIn: 'LinkedIn', Facebook: 'Facebook', X: 'X', WhatsApp: 'WhatsApp', Email: 'Email', Link: 'Copy link' }

export function ShareJobDialog({ job, onClose }: { job: Job; onClose: () => void }) {
  const user = useUser()
  const { dispatch } = useRecruitment()
  const toast = useToast()
  const [network, setNetwork] = useState<SocialNetwork>('LinkedIn')
  const [text, setText] = useState(() => jobPostText(job, 'LinkedIn'))
  const [copied, setCopied] = useState(false)

  function pick(n: SocialNetwork) {
    setNetwork(n)
    setText(jobPostText(job, n))
    setCopied(false)
  }

  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value)
      return true
    } catch {
      return false
    }
  }

  async function share() {
    const log = () => dispatch({ type: 'logJobShare', jobId: job.id, network, by: user.role, byName: user.name, at: nowStamp() })
    if (network === 'Link') {
      const ok = await copy(jobUrl(job))
      if (ok) { log(); toast('Link copied') } else toast('Couldn’t copy. Select the link and copy it.')
      return
    }
    if (NEEDS_PASTE.includes(network)) {
      const ok = await copy(text)
      toast(ok ? `Post copied. Paste it into ${network}.` : `Copy the post text, then paste it into ${network}.`)
    }
    await openExternal(shareLink(job, network, text))
    log()
  }

  const Icon = ICON[network]
  return (
    <Dialog title={`Share ${job.title}`} onClose={onClose}
      footer={<><Button onClick={onClose}>Close</Button><Button variant="primary" onClick={share}><Icon size={15} /> {network === 'Link' ? 'Copy link' : `Share on ${network}`}</Button></>}>
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Where to share">
          {SOCIAL_NETWORKS.map((n) => {
            const I = ICON[n]
            const on = n === network
            return (
              <button key={n} type="button" role="radio" aria-checked={on} aria-label={LABEL[n]} onClick={() => pick(n)}
                className={`h-10 rounded-xl border text-[13px] font-medium inline-flex items-center justify-center gap-2 ${on ? 'bg-[#141413] border-[#141413] text-white' : 'border-[#E2DFD9] hover:bg-[#FBFAF8]'}`}>
                <I size={15} /> {LABEL[n]}
              </button>
            )
          })}
        </div>
        {network === 'Link' ? (
          <div className="rounded-xl bg-[#FBFAF8] border border-[#ECEAE6] p-3 flex items-center gap-2">
            <span className="flex-1 text-[13px] break-all select-all">{jobUrl(job)}</span>
            <Button className="h-8!" onClick={async () => setCopied(await copy(jobUrl(job)))}>{copied ? <Check size={14} /> : <Copy size={14} />}</Button>
          </div>
        ) : (
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[12.5px] font-semibold text-[#3D3B37]">Post text</span>
              {network === 'X' && <Pill tone={text.length + 24 > 280 ? 'red' : 'neutral'}>{text.length + 24}/280</Pill>}
            </div>
            <TextArea value={text} onChange={(e) => setText(e.target.value)} rows={network === 'X' ? 3 : 9} aria-label="Post text" />
            <p className="text-[12px] text-[#6B6862] mt-1.5">
              {NEEDS_PASTE.includes(network)
                ? `${network} only takes the link, so we copy this text for you to paste in their window.`
                : `Opens ${network === 'Email' ? 'your mail app' : network} with this text filled in.`}
            </p>
          </div>
        )}
        {job.confidential && <p className="text-[12px] text-[#686661]">The client's name is hidden: this post says “a confidential client”.</p>}
        <p className="text-[12px] text-[#6B6862]">Applicants land on the careers page and give POPIA consent before their CV reaches you.</p>
      </div>
    </Dialog>
  )
}
