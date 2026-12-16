import { NavLink } from 'react-router'
import { Lock, Target } from 'lucide-react'
import { NAV_BY_ROLE, ROLE_LABELS } from '../config/navigation'
import { currentUser } from '../config/currentUser'

export function Sidebar() {
  const items = NAV_BY_ROLE[currentUser.role]

  return (
    <aside className="w-62 shrink-0 bg-white border-r border-[#ECEAE6] flex flex-col">
      <div className="h-16 flex items-center gap-2.5 px-5 border-b border-[#ECEAE6]">
        <span className="w-8 h-8 rounded-[10px] bg-[#141413] text-white grid place-items-center">
          <Target size={18} />
        </span>
        <div className="leading-tight">
          <div className="text-[15px] font-bold tracking-tight">Talent One</div>
          <div className="text-[10px] text-[#8A877F]">by IMFORCE</div>
        </div>
      </div>

      <div className="px-3 pt-4">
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
    </aside>
  )
}
