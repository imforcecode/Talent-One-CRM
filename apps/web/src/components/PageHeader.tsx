import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { ChevronLeft } from 'lucide-react'
import { listUrl } from '../lib/listParams'

export function PageHeader({ title, subtitle, actions, back }: {
  title: ReactNode
  subtitle?: ReactNode
  actions?: ReactNode
  back?: { to: string; label: string }
}) {
  return (
    <div className="mb-4 md:mb-5">
      {back && <BackLink {...back} />}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-[22px] md:text-[24px] font-bold tracking-tight">{title}</h1>
          {subtitle && <p className="text-[12.5px] md:text-[13px] text-[#686661] mt-0.5">{subtitle}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
    </div>
  )
}

export function BackLink({ to, label }: { to: string; label: string }) {
  return (
    <Link to={listUrl(to)} className="inline-flex items-center gap-1 text-[12.5px] text-[#686661] hover:text-[#141413] mb-2">
      <ChevronLeft size={15} /> {label}
    </Link>
  )
}
