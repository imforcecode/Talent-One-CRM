import { useState } from 'react'
import { Menu, Phone, Search } from 'lucide-react'
import { Dialler } from './Dialler'
import { GlobalSearch, NotificationsMenu, ProfileMenu } from './TopBarMenus'
import { Logo } from './Sidebar'

export function TopBar({ onMenu }: { onMenu: () => void }) {
  const [dialling, setDialling] = useState(false)
  const [searching, setSearching] = useState(false)
  return (
    <header className="h-16 shrink-0 bg-white/80 backdrop-blur border-b border-[#ECEAE6] flex items-center gap-3 px-4 md:px-6 sticky top-0 z-20">
      <button type="button" onClick={onMenu} aria-label="Open menu"
        className="hidden md:grid lg:hidden w-9 h-9 rounded-lg border border-[#ECEAE6] place-items-center text-[#57554F]">
        <Menu size={17} />
      </button>
      <div className="lg:hidden sm:hidden flex-1"><Logo /></div>

      <GlobalSearch />
      <button type="button" aria-label="Search" onClick={() => setSearching(true)}
        className="sm:hidden w-9 h-9 rounded-lg border border-[#ECEAE6] grid place-items-center text-[#57554F]">
        <Search size={16} />
      </button>
      {searching && (
        <div className="sm:hidden absolute inset-0 z-50 bg-white flex items-center gap-2 px-4">
          <GlobalSearch phone onDone={() => setSearching(false)} />
          <button type="button" onClick={() => setSearching(false)} className="h-9 px-1 text-[13px] font-semibold text-[#1D4ED8]">Cancel</button>
        </div>
      )}

      <div className="relative">
        <button type="button" aria-label="Dialler" aria-expanded={dialling} onClick={() => setDialling(!dialling)}
          className={`w-9 h-9 rounded-lg border grid place-items-center ${dialling ? 'bg-[#141413] border-[#141413] text-white' : 'border-[#ECEAE6] text-[#57554F]'}`}>
          <Phone size={16} />
        </button>
        {dialling && (
          <div className="fixed sm:absolute inset-x-3 sm:inset-x-auto sm:right-0 top-16 sm:top-11 z-50 flex justify-center">
            <Dialler onClose={() => setDialling(false)} />
          </div>
        )}
      </div>

      <NotificationsMenu />
      <ProfileMenu />
    </header>
  )
}
