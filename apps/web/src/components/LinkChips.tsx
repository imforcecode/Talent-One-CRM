import { Link } from 'react-router'
import { Briefcase, User } from 'lucide-react'
import { linkLabel } from '@shared/recruitment'
import type { LinkRef } from '@shared/types'
import { useRecruitment } from '../state/recruitment'

/** Small chips that open the candidate or job a record is about. */
export function LinkChips({ links }: { links: LinkRef[] }) {
  const { state } = useRecruitment()
  if (links.length === 0) return null
  return (
    <div className="flex flex-wrap gap-1.5">
      {links.map((l) => (
        <Link key={`${l.kind}-${l.id}`} to={l.kind === 'candidate' ? `/candidates/${l.id}` : `/jobs/${l.id}`}
          className="inline-flex items-center gap-1 h-6 px-2 rounded-md bg-[#F1EFEB] text-[11.5px] font-medium text-[#3D3B37] hover:bg-[#E9E6E0]">
          {l.kind === 'candidate' ? <User size={12} /> : <Briefcase size={12} />}
          {linkLabel(state, l)}
        </Link>
      ))}
    </div>
  )
}
