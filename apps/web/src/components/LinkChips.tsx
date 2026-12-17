import { Link } from 'react-router'
import { Briefcase, Building2, Target, User } from 'lucide-react'
import { linkLabel } from '@shared/recruitment'
import type { LinkRef } from '@shared/types'

const PATH: Record<LinkRef['kind'], string> = { candidate: '/candidates', job: '/jobs', lead: '/leads', client: '/clients' }
const ICON = { candidate: User, job: Briefcase, lead: Target, client: Building2 }
import { useRecruitment } from '../state/recruitment'
import { useUser } from '../auth/session'
import { canOpen } from '../config/navigation'

/** Small chips that open the candidate, job, lead or client a record is about. */
export function LinkChips({ links }: { links: LinkRef[] }) {
  const { state } = useRecruitment()
  const { role } = useUser()
  // Leave out records this department can't open (HR never sees candidates or jobs).
  links = links.filter((l) => canOpen(role, PATH[l.kind]))
  if (links.length === 0) return null
  return (
    <div className="flex flex-wrap gap-1.5">
      {links.map((l) => {
        const Icon = ICON[l.kind]
        return (
        <Link key={`${l.kind}-${l.id}`} to={`${PATH[l.kind]}/${l.id}`}
          className="inline-flex items-center gap-1 h-6 px-2 rounded-md bg-[#F1EFEB] text-[11.5px] font-medium text-[#3D3B37] hover:bg-[#E9E6E0]">
          <Icon size={12} />
          {linkLabel(state, l)}
        </Link>
      )})}
    </div>
  )
}
