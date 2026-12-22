import { Check, Lock } from 'lucide-react'
import { MATRIX, PERMISSION_LABELS, type Permission } from '@shared/permissions'
import type { Role } from '@shared/types'
import { PageHeader } from '../../components/PageHeader'
import { Card } from '../../components/ui'
import { ROLE_LABELS } from '../../config/navigation'

const ROLES: Role[] = ['recruitment', 'sales', 'hr', 'management', 'it_admin']

/** Who may do what. Read-only here: changing it is a code change that goes through review. */
export function PermissionsPage() {
  return (
    <div className="max-w-375 mx-auto">
      <PageHeader title="Permissions" subtitle="What each department can do. The server checks this on every request." />
      <Card>
        <div tabIndex={0} role="region" aria-label="Permissions table" className="overflow-x-auto p-5">
          <table className="w-full text-[13px]">
            <thead>
              <tr className="text-left text-[#6B6862]">
                <th className="font-medium py-2 pr-3">Permission</th>
                {ROLES.map((r) => <th key={r} className="font-medium py-2 px-2 text-center whitespace-nowrap">{ROLE_LABELS[r]}</th>)}
              </tr>
            </thead>
            <tbody>
              {(Object.keys(MATRIX) as Permission[]).map((p) => (
                <tr key={p} className="border-t border-[#F3F1ED]">
                  <td className="py-2.5 pr-3">{PERMISSION_LABELS[p]}</td>
                  {ROLES.map((r) => (
                    <td key={r} className="py-2.5 px-2 text-center">
                      {MATRIX[p].includes(r) ? <Check size={15} className="inline text-[#0F7A5C]" aria-label="Yes" /> : <span className="text-[#C9C6BF]" aria-label="No">·</span>}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <p className="mt-3 text-[12.5px] text-[#686661] flex items-center gap-1.5"><Lock size={13} /> To change a rule, ask for it in a ticket. It's a reviewed change to the app, so nobody can quietly widen their own access.</p>
    </div>
  )
}
