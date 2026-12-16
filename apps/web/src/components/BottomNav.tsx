import { NavLink } from 'react-router'
import { Menu } from 'lucide-react'
import { NAV_BY_ROLE } from '../config/navigation'
import { useUser } from '../auth/session'

/** Phone-size tab bar: the first four menu items plus "More", which opens the full menu. */
export function BottomNav({ onMore }: { onMore: () => void }) {
  const currentUser = useUser()
  const items = NAV_BY_ROLE[currentUser.role].slice(0, 4)
  const tab = 'flex flex-col items-center justify-center gap-1 text-[10.5px]'

  return (
    <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-[#ECEAE6] grid grid-cols-5 pb-[env(safe-area-inset-bottom)]">
      {items.map(({ path, label, icon: Icon }) => (
        <NavLink key={path} to={path} end={path === '/'}
          className={({ isActive }) => `${tab} h-16 ${isActive ? 'text-[#141413] font-semibold' : 'text-[#8A877F]'}`}>
          <Icon size={20} strokeWidth={1.8} />
          {label === 'Dashboard' ? 'Home' : label}
        </NavLink>
      ))}
      <button type="button" onClick={onMore} className={`${tab} h-16 text-[#8A877F]`}>
        <Menu size={20} strokeWidth={1.8} />
        More
      </button>
    </nav>
  )
}
