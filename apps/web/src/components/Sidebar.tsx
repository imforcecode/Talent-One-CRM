import { NavLink } from 'react-router'
import { Lock, Sparkles, Target } from 'lucide-react'
import { NAV_BY_ROLE, ROLE_LABELS } from '../config/navigation'
import { useUser } from '../auth/session'

export function Logo() {
  return (
    <div className="flex items-center gap-2.5">
      <span className="w-8 h-8 rounded-[10px] bg-[#141413] text-white grid place-items-center">
        <Target size={18} />
      </span>
      <div className="leading-tight">
        <div className="text-[15px] font-bold tracking-tight">Talent One</div>
        <div className="text-[10px] text-[#8A877F]">by IMFORCE</div>
      </div>
    </div>
  )
}

/** Department menu. Fixed on large screens, a slide-in drawer on smaller ones. */
export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const currentUser = useUser()
  const items = NAV_BY_ROLE[currentUser.role]

  return (
    <aside className="w-62 h-full shrink-0 bg-white border-r border-[#ECEAE6] flex flex-col">
      <div className="h-16 shrink-0 flex items-center px-5 border-b border-[#ECEAE6]">
        <Logo />
      </div>

      <div className="px-3 pt-4 flex-1 overflow-y-auto">
        <div className="flex items-center justify-between px-3 mb-2">
          <span className="text-[10px] font-semibold tracking-wider uppercase text-[#8A877F]">
            {ROLE_LABELS[currentUser.role]}
          </span>
          <span className="text-[9px] font-medium px-1.5 py-0.5 rounded bg-[#EEF4FF] text-[#1D4ED8] inline-flex items-center gap-1">
            <Lock size={10} /> Scoped
          </span>
        </div>

        <nav className="space-y-0.5">
          {items.map(({ path, label, icon: Icon }) => (
            <NavLink
              key={path}
              to={path}
              end={path === '/'}
              onClick={onNavigate}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] ${
                  isActive ? 'bg-[#141413] text-white font-semibold' : 'text-[#3D3B37] hover:bg-[#F1EFEB]'
                }`
              }
            >
              <Icon size={17} strokeWidth={1.8} />
              {label}
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="p-3">
        <div className="rounded-xl border border-[#ECEAE6] bg-[#FBFAF8] p-3">
          <div className="flex items-center gap-2 text-[12px] font-semibold">
            <Sparkles size={14} className="text-[#4F46E5]" /> Background jobs
          </div>
          <div className="mt-2 space-y-1.5 text-[11px] text-[#686661]">
            <div className="flex justify-between"><span>CV parsing queue</span><span className="text-[#141413] font-medium">3 left</span></div>
            <div className="h-1 rounded-full bg-[#ECEAE6]"><div className="h-1 rounded-full bg-[#4F46E5] w-[78%]" /></div>
          </div>
        </div>
      </div>
    </aside>
  )
}
