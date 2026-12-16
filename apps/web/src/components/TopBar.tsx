import { Bell, ChevronDown, Search } from 'lucide-react'
import { currentUser } from '../config/currentUser'

export function TopBar() {
  return (
    <header className="h-16 shrink-0 bg-white/80 backdrop-blur border-b border-[#ECEAE6] flex items-center gap-4 px-6">
      <div className="flex-1 max-w-115 mx-auto flex items-center gap-2 h-9 px-3 rounded-lg border border-[#ECEAE6] bg-[#FBFAF8] text-[13px] text-[#9C9991]">
        <Search size={16} />
        <input
          className="flex-1 bg-transparent outline-none text-[#141413] placeholder:text-[#9C9991]"
          placeholder="Search candidates, clients, jobs…"
        />
      </div>

      <button className="relative w-9 h-9 rounded-lg border border-[#ECEAE6] grid place-items-center text-[#57554F]">
        <Bell size={16} />
        <span className="absolute top-1.5 right-2 w-2 h-2 rounded-full bg-[#DC2626] ring-2 ring-white" />
      </button>

      <div className="flex items-center gap-2.5 pl-3 border-l border-[#ECEAE6]">
        <span className="w-8 h-8 rounded-full bg-[#1D4ED8] text-white text-[11px] font-semibold grid place-items-center">
          {currentUser.initials}
        </span>
        <div className="leading-tight">
          <div className="text-[13px] font-semibold">{currentUser.name}</div>
          <div className="text-[11px] text-[#8A877F]">{currentUser.title}</div>
        </div>
        <ChevronDown size={16} className="text-[#9C9991]" />
      </div>
    </header>
  )
}
