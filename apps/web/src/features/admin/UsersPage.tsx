import { useState } from 'react'
import { KeyRound, Plus, UserCheck, UserX } from 'lucide-react'
import { COMPANY_DOMAINS, type DirectoryUser } from '@shared/auth'
import { LIMITS, cleanText } from '@shared/limits'
import { inviteError, userChangeError } from '@shared/security'
import type { Role } from '@shared/types'
import { useUser } from '../../auth/session'
import { useRecruitment } from '../../state/recruitment'
import { useToast } from '../../components/Toast'
import { Dialog } from '../../components/Dialog'
import { PageHeader } from '../../components/PageHeader'
import { Field, SearchInput, Select, TextInput } from '../../components/form'
import { Avatar, Button, Card, Pill } from '../../components/ui'
import { ROLE_LABELS } from '../../config/navigation'
import { newId } from '../../lib/id'
import { useActor } from './useAdmin'

const ROLES: Role[] = ['recruitment', 'sales', 'hr', 'management', 'it_admin']
const COLOURS = ['#1D4ED8', '#0F766E', '#B45309', '#7C3AED', '#BE185D']

/** IT adds people, sets their department and switches accounts off. Nobody can sign up on their own. */
export function UsersPage() {
  const { state, dispatch } = useRecruitment()
  const me = useUser()
  const actor = useActor()
  const toast = useToast()
  const [query, setQuery] = useState('')
  const [inviting, setInviting] = useState(false)
  const [confirm, setConfirm] = useState<{ u: DirectoryUser; kind: 'off' | 'mfa' } | null>(null)
  const q = query.trim().toLowerCase()
  const rows = state.users.filter((u) => !q || `${u.name} ${u.email} ${ROLE_LABELS[u.role]}`.toLowerCase().includes(q))

  const change = (u: DirectoryUser, c: { role?: Role; active?: boolean }) => {
    const err = userChangeError(u, me.email, c)
    if (err) { toast(err); return }
    dispatch({ type: 'updateUser', id: u.id, ...c, ...actor() })
    toast(c.active === false ? `${u.name} can no longer sign in` : c.active ? `${u.name} can sign in again` : `${u.name} is now in ${ROLE_LABELS[c.role!]}`)
  }

  return (
    <div className="max-w-375 mx-auto">
      <PageHeader title="Users & Roles" subtitle={`Only ${COMPANY_DOMAINS.join(', ')} Microsoft 365 accounts you add here can sign in. Each person sees only their department's screens.`}
        actions={<Button variant="primary" onClick={() => setInviting(true)}><Plus size={15} /> Add person</Button>} />
      <div className="mb-4 w-full sm:w-80"><SearchInput value={query} onChange={(e) => setQuery(e.target.value)} maxLength={LIMITS.search} placeholder="Search people…" aria-label="Search people" /></div>
      <Card>
        <ul>
          {rows.map((u) => {
            const self = u.email.toLowerCase() === me.email.toLowerCase()
            return (
              <li key={u.id} className="flex flex-col md:flex-row md:items-center gap-3 px-5 py-3 border-t border-[#F3F1ED] first:border-t-0">
                <div className="flex items-center gap-3 md:w-96 min-w-0">
                  <Avatar initials={u.initials} color={u.active ? u.color : '#716E67'} />
                  <div className="min-w-0">
                    <div className="text-[13.5px] font-semibold truncate">{u.name}{self && <span className="text-[#1D4ED8] font-medium"> · you</span>}</div>
                    <div className="text-[12px] text-[#686661] truncate">{u.email} · {u.title}</div>
                  </div>
                </div>
                <div className="flex-1 flex items-center gap-2">
                  <Select value={u.role} disabled={self || !u.active} aria-label={`Department for ${u.name}`} onChange={(e) => change(u, { role: e.target.value as Role })}>
                    {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
                  </Select>
                  {!u.active && <Pill tone="red">Switched off</Pill>}
                </div>
                <div className="flex items-center gap-2">
                  {u.active && <Button onClick={() => setConfirm({ u, kind: 'mfa' })}><KeyRound size={14} /> Reset two-factor</Button>}
                  {u.active
                    ? <Button disabled={self} onClick={() => setConfirm({ u, kind: 'off' })}><UserX size={14} /> Switch off</Button>
                    : <Button onClick={() => change(u, { active: true })}><UserCheck size={14} /> Switch on</Button>}
                </div>
              </li>
            )
          })}
        </ul>
      </Card>
      <p className="mt-3 text-[12.5px] text-[#686661]">Switching someone off signs them out everywhere at once and keeps their records. You can't switch off or change your own account.</p>

      {inviting && <InviteDialog onClose={() => setInviting(false)} />}
      {confirm && (
        <Dialog title={confirm.kind === 'off' ? `Switch off ${confirm.u.name}?` : `Reset two-factor for ${confirm.u.name}?`} onClose={() => setConfirm(null)}
          footer={<>
            <Button onClick={() => setConfirm(null)}>Cancel</Button>
            <Button variant="primary" onClick={() => {
              if (confirm.kind === 'off') change(confirm.u, { active: false })
              else { dispatch({ type: 'resetMfa', id: confirm.u.id, ...actor() }); toast(`${confirm.u.name} will set up two-factor at their next sign-in`) }
              setConfirm(null)
            }}>{confirm.kind === 'off' ? 'Switch off' : 'Reset'}</Button>
          </>}>
          <p className="text-[13px]">{confirm.kind === 'off'
            ? `${confirm.u.name} is signed out on every device and can't sign in until you switch them on again. Their records stay.`
            : `${confirm.u.name} sets up Microsoft Authenticator again at their next sign-in. Check it's really them first, by phone or in person.`}</p>
        </Dialog>
      )}
    </div>
  )
}

function InviteDialog({ onClose }: { onClose: () => void }) {
  const { state, dispatch } = useRecruitment()
  const actor = useActor()
  const toast = useToast()
  const [f, setF] = useState({ name: '', email: '', title: '', role: 'recruitment' as Role })
  const err = inviteError(f, state.users)
  const save = () => {
    const name = f.name.trim()
    const initials = name.split(/\s+/).slice(0, 2).map((p) => p[0]!.toUpperCase()).join('')
    const user: DirectoryUser = { id: newId('u'), name, email: f.email.trim().toLowerCase(), title: f.title.trim() || ROLE_LABELS[f.role], role: f.role, initials, color: COLOURS[state.users.length % COLOURS.length]!, active: true }
    dispatch({ type: 'inviteUser', user, ...actor() })
    toast(`${name} added. They sign in with their Microsoft 365 account.`)
    onClose()
  }
  return (
    <Dialog title="Add a person" onClose={onClose} footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!!err} onClick={save}>Add</Button></>}>
      <div className="space-y-3">
        <Field label="Full name"><TextInput value={f.name} maxLength={LIMITS.name} onChange={(e) => setF({ ...f, name: cleanText(e.target.value, LIMITS.name) })} autoFocus /></Field>
        <Field label="Work email"><TextInput type="email" value={f.email} maxLength={LIMITS.email} placeholder={`name@${COMPANY_DOMAINS[0]}`} onChange={(e) => setF({ ...f, email: e.target.value.replace(/\s/g, '') })} /></Field>
        <Field label="Job title"><TextInput value={f.title} maxLength={LIMITS.title} onChange={(e) => setF({ ...f, title: cleanText(e.target.value, LIMITS.title) })} /></Field>
        <Field label="Department">
          <Select value={f.role} onChange={(e) => setF({ ...f, role: e.target.value as Role })} className="w-full">
            {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
          </Select>
        </Field>
        {err && (f.name || f.email) && <p className="text-[12.5px] text-[#B91C1C]">{err}</p>}
        <p className="text-[12px] text-[#6B6862]">There's no password to set. They sign in with their company Microsoft 365 account and two-factor.</p>
      </div>
    </Dialog>
  )
}
