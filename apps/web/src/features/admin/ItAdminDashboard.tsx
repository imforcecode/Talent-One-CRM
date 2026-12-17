import { Link } from 'react-router'
import { Check, ShieldCheck, UserCog } from 'lucide-react'
import { DIRECTORY, COMPANY_DOMAINS } from '@shared/auth'
import { firstName, greeting, longDate } from '@shared/recruiter-dashboard'
import { MATRIX, PERMISSION_LABELS, type Permission } from '@shared/permissions'
import type { Role } from '@shared/types'
import { useUser } from '../../auth/session'
import { Avatar, Card, CardHeader, Pill } from '../../components/ui'
import { ROLE_LABELS } from '../../config/navigation'

const ROLES: Role[] = ['recruitment', 'sales', 'hr', 'management', 'it_admin']

/** IT Admin: who can sign in and what each department may do. No candidate or client records. */
export function ItAdminDashboard() {
  const user = useUser()
  const active = DIRECTORY.filter((u) => u.active)

  return (
    <div className="max-w-375 mx-auto space-y-4">
      <div>
        <h1 className="text-[22px] md:text-[26px] font-bold tracking-tight">{greeting()}, {firstName(user)}</h1>
        <p className="text-[12.5px] md:text-[13px] text-[#686661] mt-0.5">
          {longDate()} · {active.length} people can sign in · {DIRECTORY.length - active.length} switched off
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 items-start">
        <div className="xl:col-span-2 space-y-4 min-w-0">
          <Card>
            <CardHeader title="Who does what" icon={<ShieldCheck size={15} className="text-[#0F7A5C]" />} action={<Link to="/admin/permissions" className="text-[12px] text-[#1D4ED8] font-medium">Permissions</Link>} />
            <div className="overflow-x-auto px-5 pb-5">
              <table className="w-full text-[12.5px]">
                <thead>
                  <tr className="text-left text-[#8A877F]">
                    <th className="font-medium py-2 pr-3">Permission</th>
                    {ROLES.map((r) => <th key={r} className="font-medium py-2 px-2 text-center whitespace-nowrap">{ROLE_LABELS[r]}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {(Object.keys(MATRIX) as Permission[]).map((p) => (
                    <tr key={p} className="border-t border-[#F3F1ED]">
                      <td className="py-2 pr-3">{PERMISSION_LABELS[p]}</td>
                      {ROLES.map((r) => (
                        <td key={r} className="py-2 px-2 text-center">
                          {MATRIX[p].includes(r) ? <Check size={15} className="inline text-[#0F7A5C]" aria-label="Yes" /> : <span className="text-[#C9C6BF]" aria-label="No">·</span>}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
        <div className="space-y-4 min-w-0">
          <Card>
            <CardHeader title="People" icon={<UserCog size={15} className="text-[#3B5BDB]" />} action={<Link to="/admin/users" className="text-[12px] text-[#1D4ED8] font-medium">Users & Roles</Link>} />
            <ul className="px-3 pb-3">
              {DIRECTORY.map((u) => (
                <li key={u.id} className="flex items-center gap-3 px-2 py-2">
                  <Avatar initials={u.initials} color={u.color} size={30} />
                  <div className="flex-1 min-w-0">
                    <div className="text-[13px] font-semibold truncate">{u.name}</div>
                    <div className="text-[11.5px] text-[#8A877F] truncate">{u.email}</div>
                  </div>
                  <Pill tone={u.active ? 'neutral' : 'red'}>{u.active ? ROLE_LABELS[u.role] : 'Switched off'}</Pill>
                </li>
              ))}
            </ul>
          </Card>
          <Card className="p-5 text-[12.5px] text-[#686661]">
            <b className="text-[#3D3B37]">Microsoft 365 sign-in only.</b> There is no sign-up. Only work accounts on {COMPANY_DOMAINS.join(', ')} that you've added here can sign in.
          </Card>
        </div>
      </div>
    </div>
  )
}
