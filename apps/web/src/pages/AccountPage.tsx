import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { Building2, LogOut, Mic, Phone, ShieldCheck } from 'lucide-react'
import { NOTIFY_KINDS } from '@shared/notifications'
import { RECORDING_NOTICE } from '@shared/dialler'
import { ROLE_LABELS } from '../config/navigation'
import { useRecruitment } from '../state/recruitment'
import { useSession, useUser } from '../auth/session'
import { useToast } from '../components/Toast'
import { PageHeader } from '../components/PageHeader'
import { Avatar, Button, Card, CardHeader } from '../components/ui'
import { TextArea } from '../components/TextArea'

/** The signed-in person's own settings. Name, role and email come from Microsoft 365 and IT admin. */
export function AccountPage() {
  const user = useUser()
  const { signOut } = useSession()
  const { state, dispatch } = useRecruitment()
  const toast = useToast()
  const navigate = useNavigate()
  const { hash } = useLocation()
  const [signature, setSignature] = useState(state.account.signature)

  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [hash])

  return (
    <div className="max-w-215 mx-auto">
      <PageHeader title="My account" subtitle="Your profile, email signature and notifications" />

      <div className="space-y-4">
        <Card className="p-5 flex flex-col sm:flex-row sm:items-center gap-4">
          <Avatar initials={user.initials} color={user.color} size={56} />
          <div className="flex-1 min-w-0">
            <div className="text-[17px] font-semibold">{user.name}</div>
            <div className="text-[13px] text-[#686661]">{user.title} · {ROLE_LABELS[user.role]}</div>
            <div className="text-[12.5px] text-[#8A877F] mt-0.5">{user.email}</div>
          </div>
          <div className="text-[11.5px] text-[#8A877F] flex gap-1.5 sm:max-w-60">
            <Building2 size={13} className="shrink-0 mt-0.5" />
            Your name, title and role come from Microsoft 365 and IT admin. Ask IT admin to change them.
          </div>
        </Card>

        <Card>
          <CardHeader title="Email signature" />
          <div className="px-5 pb-5">
            <p className="text-[12.5px] text-[#686661] mb-2">Added to new emails, replies and forwards.</p>
            <TextArea value={signature} onChange={(e) => setSignature(e.target.value)} rows={4} aria-label="Email signature" />
            <div className="mt-3 flex gap-2">
              <Button variant="primary" disabled={signature === state.account.signature}
                onClick={() => { dispatch({ type: 'updateAccount', changes: { signature } }); toast('Signature saved') }}>Save signature</Button>
              {signature !== state.account.signature && <Button onClick={() => setSignature(state.account.signature)}>Undo changes</Button>}
            </div>
          </div>
        </Card>

        <div id="notifications" className="scroll-mt-20">
          <Card>
            <CardHeader title="Notifications" />
            <ul className="px-5 pb-3">
              {NOTIFY_KINDS.map((k) => {
                const on = state.account.notify[k.kind]
                return (
                  <li key={k.kind} className="flex items-center gap-4 py-3 border-t border-[#ECEAE6] first:border-t-0">
                    <div className="flex-1">
                      <div className="text-[13.5px] font-medium">{k.label}</div>
                      <div className="text-[12px] text-[#8A877F]">{k.detail}</div>
                    </div>
                    <button type="button" role="switch" aria-checked={on} aria-label={k.label}
                      onClick={() => dispatch({ type: 'updateAccount', changes: { notify: { ...state.account.notify, [k.kind]: !on } } })}
                      className={`w-10 h-6 rounded-full relative transition-colors ${on ? 'bg-[#141413]' : 'bg-[#D9D6D0]'}`}>
                      <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ${on ? 'left-4.5' : 'left-0.5'}`} />
                    </button>
                  </li>
                )
              })}
            </ul>
          </Card>
        </div>

        <Card>
          <CardHeader title="Calls" />
          <div className="px-5 pb-5 space-y-3 text-[13px]">
            <p className="flex gap-2"><Phone size={15} className="shrink-0 mt-0.5 text-[#8A877F]" /> People you call see <span className="font-semibold">{state.account.callerId}</span>.</p>
            <p className="flex gap-2"><Mic size={15} className="shrink-0 mt-0.5 text-[#8A877F]" /> Every call is recorded automatically to the CRM's storage. {RECORDING_NOTICE} If the caller objects, tap Stop rec.</p>
          </div>
        </Card>

        <Card>
          <CardHeader title="Sign-in and security" icon={<ShieldCheck size={15} className="text-[#15803D]" />} />
          <div className="px-5 pb-5 text-[13px] text-[#3D3B37] space-y-3">
            <p>You sign in with your Microsoft 365 work account and approve it in Microsoft Authenticator. Your password is managed by Microsoft, not by the CRM.</p>
            <Button onClick={() => { navigate('/signin', { replace: true }); signOut() }}><LogOut size={15} /> Sign out</Button>
          </div>
        </Card>
      </div>
    </div>
  )
}
