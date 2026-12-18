import { NavLink } from 'react-router'
import { Lock, Sparkles, Target, UserRound } from 'lucide-react'
import { NAV_BY_ROLE, NAV_FOOTER, NAV_SECTIONS_BY_ROLE, NAV_TINT, ROLE_LABELS, type NavItem } from '../config/navigation'
import { useRecruitment } from '../state/recruitment'
import { useUser } from '../auth/session'
import { TODAY } from '@shared/comms-data'
import { slaInbox } from '@shared/sla'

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
  const { state } = useRecruitment()
  const sections = NAV_SECTIONS_BY_ROLE[currentUser.role]
  const unread = state.messages.filter((m) => m.folder === 'inbox' && m.unread).length
  const followUps = state.leads.filter((l) => l.ownerId === state.userId && l.stage !== 'won' && l.stage !== 'lost' && l.nextDue && l.nextDue <= TODAY).length
  const newSignals = state.signals.filter((s) => s.status === 'new').length
  const badges: Record<string, number> = { '/security': state.alerts.filter((a) => a.status === 'open').length, '/tickets': state.tickets.filter((t) => t.status === 'open').length, '/inbox': unread, '/hiring': newSignals, '/proposals': slaInbox(state, currentUser.role, currentUser.name).length, ...(currentUser.role === 'sales' ? { '/leads': followUps } : {}) }
  const queue = currentUser.role === 'sales'
    ? { label: 'Lead enrichment', left: state.leads.filter((l) => l.ownerId === state.userId && l.stage === 'new').length, pct: 64 }
    : currentUser.role === 'recruitment'
      ? { label: 'CV parsing queue', left: 3, pct: 78 }
      : currentUser.role === 'it_admin'
        ? { label: 'Security agents', left: Object.values(state.agentsOn).filter(Boolean).length, pct: 100, unit: 'on' }
        : { label: 'Job post scout', left: newSignals, pct: 100 }
  const footer = NAV_FOOTER.filter((p) => NAV_BY_ROLE[currentUser.role].includes(p))

  return (
    <aside className="w-62 h-full shrink-0 bg-[#FBFAF8] border-r border-[#ECEAE6] flex flex-col">
      <div className="h-16 shrink-0 flex items-center px-5 border-b border-[#ECEAE6]">
        <Logo />
      </div>

      <div className="px-3 pt-3 pb-2 flex-1 overflow-y-auto">
        <div className="flex items-center justify-between px-2.5 mb-1">
          <span className="text-[12px] font-medium text-[#8A877F]">{ROLE_LABELS[currentUser.role]}</span>
          <span className="text-[9.5px] font-medium px-1.5 py-0.5 rounded bg-[#EEF4FF] text-[#1D4ED8] inline-flex items-center gap-1">
            <Lock size={10} /> Scoped
          </span>
        </div>

        <nav aria-label="Main menu">
          {sections.map((section, i) => (
            <div key={section.title ?? i} className={section.title ? 'mt-5' : 'mt-1'}>
              {section.title && <div className="px-2.5 mb-1 text-[12px] font-medium text-[#8A877F]">{section.title}</div>}
              <ul className="space-y-px">
                {section.items.map((item) => (
                  <li key={item.path}><MenuLink item={item} badge={badges[item.path]} onNavigate={onNavigate} /></li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      <div className="px-3 pt-2 pb-3 border-t border-[#ECEAE6] space-y-2">
        <div className="flex flex-wrap gap-x-1">
          {footer.map((item) => <MenuLink key={item.path} item={item} onNavigate={onNavigate} compact />)}
          <MenuLink item={{ path: '/account', label: 'My account', icon: UserRound }} onNavigate={onNavigate} compact />
        </div>
        <div className="px-2.5 text-[11.5px] text-[#686661]">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5"><Sparkles size={13} className="text-[#4F46E5]" /> {queue.label}</span>
            <span className="font-semibold text-[#141413] tabular-nums">{queue.left} {'unit' in queue ? queue.unit : 'left'}</span>
          </div>
          <div className="mt-1.5 h-1 rounded-full bg-[#ECEAE6]"><div className="h-1 rounded-full bg-[#4F46E5]" style={{ width: `${queue.pct}%` }} /></div>
        </div>
      </div>
    </aside>
  )
}

function MenuLink({ item, badge, onNavigate, compact }: { item: NavItem; badge?: number; onNavigate?: () => void; compact?: boolean }) {
  const { path, label, icon: Icon } = item
  const tint = NAV_TINT[path]
  return (
    <NavLink to={path} end={path === '/'} onClick={onNavigate}
      className={({ isActive }) =>
        `flex items-center gap-2.5 px-2.5 ${compact ? 'h-8 text-[12.5px]' : 'h-9 text-[13.5px]'} rounded-lg ${
          isActive ? 'bg-[#ECEAE5] text-[#141413] font-semibold' : 'text-[#3D3B37] hover:bg-[#F1EFEB]'
        }`}>
      {tint ? (
        <span className="w-5.5 h-5.5 rounded-md grid place-items-center shrink-0" style={{ background: tint.bg, color: tint.fg }}>
          <Icon size={13} strokeWidth={2.2} />
        </span>
      ) : (
        <Icon size={compact ? 15 : 17} strokeWidth={1.8} className="shrink-0 text-[#57554F]" />
      )}
      <span className="flex-1 truncate">{label}</span>
      {!!badge && (
        <span className="min-w-5 h-5 px-1.5 rounded-md bg-[#141413] text-white text-[10.5px] font-semibold grid place-items-center tabular-nums">
          {badge > 99 ? '99+' : badge}
        </span>
      )}
    </NavLink>
  )
}
