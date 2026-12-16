import { useState } from 'react'
import { Bell, ChevronDown, Menu, Phone, Search } from 'lucide-react'
import { Dialler } from './Dialler'
import { currentUser } from '../config/currentUser'
import { Avatar } from './ui'
import { Logo } from './Sidebar'

export function TopBar({ onMenu }: { onMenu: () => void }) {
  const [dialling, setDialling] = useState(false)
  return (
    <header className="h-16 shrink-0 bg-white/80 backdrop-blur border-b border-[#ECEAE6] flex items-center gap-3 px-4 md:px-6 sticky top-0 z-20">
      <button type="button" onClick={onMenu} aria-label="Open menu"
        className="lg:hidden w-9 h-9 rounded-lg border border-[#ECEAE6] grid place-items-center text-[#57554F]">
        <Menu size={17} />
      </button>
      <div className="lg:hidden sm:hidden flex-1"><Logo /></div>

      <label className="hidden sm:flex flex-1 max-w-115 mx-auto items-center gap-2 h-9 px-3 rounded-lg border border-[#ECEAE6] bg-[#FBFAF8] text-[13px] text-[#9C9991]">
        <Search size={16} />
        <input
          className="flex-1 min-w-0 bg-transparent outline-none text-[#141413] placeholder:text-[#9C9991]"
          placeholder="Search candidates, clients, jobs…"
        />
        <kbd className="hidden md:inline text-[10px] px-1.5 py-0.5 rounded border border-[#E3E0DA] bg-white">⌘K</kbd>
      </label>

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

      <button type="button" aria-label="Notifications"
        className="relative w-9 h-9 rounded-lg border border-[#ECEAE6] grid place-items-center text-[#57554F]">
        <Bell size={16} />
        <span className="absolute top-1.5 right-2 w-2 h-2 rounded-full bg-[#DC2626] ring-2 ring-white" />
      </button>

      <div className="flex items-center gap-2.5 md:pl-3 md:border-l border-[#ECEAE6]">
        <Avatar initials={currentUser.initials} color={currentUser.color} />
        <div className="hidden md:block leading-tight">
          <div className="text-[13px] font-semibold">{currentUser.name}</div>
          <div className="text-[11px] text-[#8A877F]">{currentUser.title}</div>
        </div>
        <ChevronDown size={16} className="hidden md:block text-[#9C9991]" />
      </div>
    </header>
  )
}
