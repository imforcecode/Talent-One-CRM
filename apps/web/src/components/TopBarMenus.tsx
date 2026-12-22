import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import {
  Bell, Briefcase, Building2, CalendarCheck, Target, ChevronDown, LogOut, Mail, Phone, Search, Settings, User, Users, Video,
  Radar, FileSignature,
} from 'lucide-react'
import { TODAY } from '@shared/comms-data'
import { SEARCH_GROUPS, searchAll, type SearchHit, type SearchKind } from '@shared/search'
import { notificationsFor, type AppNotification, type NotifyKind } from '@shared/notifications'
import { ROLE_LABELS } from '../config/navigation'
import { useRecruitment } from '../state/recruitment'
import { useSession, useUser } from '../auth/session'
import { Avatar } from './ui'
import { LIMITS } from '@shared/limits'

/** Closes a popover on a click outside it or on Escape. */
function useDismiss(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) close() }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close() }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey) }
  }, [open, close])
  return ref
}

const HIT_ICON: Record<SearchKind, typeof Users> = { candidate: Users, job: Briefcase, lead: Target, client: Building2, message: Mail, call: Phone }

const PLACEHOLDER: Partial<Record<string, string>> = { sales: 'Search leads, clients, emails, calls…', hr: 'Search leads, emails, calls…', management: 'Search leads, clients, emails, calls…', it_admin: 'Search emails, calls…' }

// ---------------------------------------------------------------- Search

/** The top bar's search. On phones it opens from an icon and fills the bar. */
export function GlobalSearch({ phone, onDone }: { phone?: boolean; onDone?: () => void }) {
  const { state } = useRecruitment()
  const { role } = useUser()
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  const ref = useDismiss(open, () => setOpen(false))
  const hits = useMemo(() => searchAll(state, q, 4, role), [state, q, role])

  // Ctrl+K or Cmd+K jumps to search from anywhere.
  useEffect(() => {
    if (phone) { input.current?.focus(); return }
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); input.current?.focus(); setOpen(true) }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [phone])

  function go(hit: SearchHit) {
    if (hit.kind === 'candidate') navigate(`/candidates/${hit.id}`)
    else if (hit.kind === 'job') navigate(`/jobs/${hit.id}`)
    else if (hit.kind === 'lead') navigate(`/leads/${hit.id}`)
    else if (hit.kind === 'client') navigate(`/clients/${hit.id}`)
    else if (hit.kind === 'call') navigate(`/calls/${hit.id}`)
    else {
      const m = state.messages.find((x) => x.id === hit.id)
      navigate(`/inbox?folder=${m?.folder ?? 'inbox'}&m=${hit.id}`)
    }
    setOpen(false)
    setQ('')
    input.current?.blur()
    onDone?.()
  }

  return (
    <div ref={ref} className={`relative flex-1 ${phone ? '' : 'hidden sm:block max-w-115 mx-auto'}`}>
      <label className="flex items-center gap-2 h-9 px-3 rounded-lg border border-[#ECEAE6] bg-[#FBFAF8] text-[13px] text-[#6B6862] focus-within:border-[#141413] focus-within:bg-white">
        <Search size={16} />
        <input ref={input} value={q} maxLength={LIMITS.search} role="combobox" aria-expanded={open && q.trim() !== ''} aria-controls={phone ? 'search-results-phone' : 'search-results'} aria-label="Search the CRM"
          onChange={(e) => { setQ(e.target.value); setOpen(true); setActive(0) }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, hits.length - 1)) }
            if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)) }
            if (e.key === 'Enter' && hits[active]) go(hits[active])
            if (e.key === 'Escape') onDone?.()
          }}
          className="flex-1 min-w-0 bg-transparent outline-none text-[#141413] placeholder:text-[#716E67]"
          placeholder={PLACEHOLDER[role] ?? 'Search candidates, jobs, emails, calls…'} />
        <kbd className="hidden md:inline text-[11px] px-1.5 py-0.5 rounded border border-[#E3E0DA] bg-white">Ctrl K</kbd>
      </label>
      {open && q.trim() !== '' && (
        <div id={phone ? 'search-results-phone' : 'search-results'} role="listbox" className="absolute left-0 right-0 top-11 z-50 bg-white rounded-xl border border-[#ECEAE6] shadow-lg py-1.5 max-h-[70vh] overflow-y-auto">
          {hits.length === 0 && <p className="px-4 py-3 text-[13px] text-[#686661]">Nothing matches “{q.trim()}”.</p>}
          {SEARCH_GROUPS.map((g) => {
            const group = hits.filter((h) => h.kind === g.kind)
            if (!group.length) return null
            const Icon = HIT_ICON[g.kind]
            return (
              <div key={g.kind}>
                <div className="px-4 pt-2 pb-1 text-[11px] font-semibold uppercase tracking-wide text-[#6B6862]">{g.label}</div>
                {group.map((h) => {
                  const i = hits.indexOf(h)
                  return (
                    <button key={`${h.kind}-${h.id}`} type="button" role="option" aria-selected={i === active}
                      onMouseEnter={() => setActive(i)} onClick={() => go(h)}
                      className={`w-full flex items-center gap-3 px-4 py-2 text-left ${i === active ? 'bg-[#F5F4F1]' : ''}`}>
                      <Icon size={15} className="shrink-0 text-[#6B6862]" />
                      <span className="min-w-0">
                        <span className="block text-[13px] font-medium truncate">{h.title}</span>
                        <span className="block text-[12px] text-[#6B6862] truncate">{h.detail}</span>
                      </span>
                    </button>
                  )
                })}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

// ---------------------------------------------------------- Notifications

const NOTE_ICON: Record<NotifyKind, typeof Bell> = { email: Mail, interviews: Video, tasks: CalendarCheck, calls: Phone, signals: Radar, proposals: FileSignature }

export function NotificationsMenu() {
  const { state, dispatch } = useRecruitment()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const ref = useDismiss(open, () => setOpen(false))
  const role = useUser().role
  const list = notificationsFor(state, TODAY, role)
  const unread = list.filter((n) => !state.readNotifications.includes(n.id))

  function openNote(n: AppNotification) {
    dispatch({ type: 'markNotificationsRead', ids: [n.id] })
    setOpen(false)
    const t = n.target
    navigate(t.kind === 'message' ? `/inbox?m=${t.id}` : t.kind === 'interview' ? `/interviews/${t.id}` : t.kind === 'call' ? `/calls/${t.id}` : t.kind === 'lead' ? `/leads/${t.id}` : t.kind === 'signal' ? `/hiring?s=${t.id}` : '/calendar')
  }

  return (
    <div ref={ref} className="relative">
      <button type="button" aria-label={`Notifications, ${unread.length} new`} aria-expanded={open} onClick={() => setOpen(!open)}
        className={`relative w-9 h-9 rounded-lg border grid place-items-center ${open ? 'bg-[#141413] border-[#141413] text-white' : 'border-[#ECEAE6] text-[#57554F]'}`}>
        <Bell size={16} />
        {unread.length > 0 && (
          <span className="absolute -top-1.5 -right-1.5 min-w-4.5 h-4.5 px-1 rounded-full bg-[#DC2626] text-white text-[11px] font-bold grid place-items-center ring-2 ring-white">
            {unread.length > 9 ? '9+' : unread.length}
          </span>
        )}
      </button>
      {open && (
        <div className="fixed sm:absolute inset-x-3 sm:inset-x-auto sm:right-0 top-16 sm:top-11 z-50 sm:w-90 bg-white rounded-xl border border-[#ECEAE6] shadow-lg">
          <div className="flex items-center justify-between px-4 h-11 border-b border-[#ECEAE6]">
            <span className="text-[13.5px] font-semibold">Notifications</span>
            {unread.length > 0 && (
              <button type="button" onClick={() => dispatch({ type: 'markNotificationsRead', ids: list.map((n) => n.id) })}
                className="text-[12px] font-semibold text-[#4F46E5]">Mark all read</button>
            )}
          </div>
          <ul className="max-h-[60vh] overflow-y-auto py-1">
            {list.length === 0 && <li className="px-4 py-6 text-center text-[13px] text-[#686661]">You're all caught up.</li>}
            {list.map((n) => {
              const Icon = NOTE_ICON[n.kind]
              const isNew = !state.readNotifications.includes(n.id)
              return (
                <li key={n.id}>
                  <button type="button" onClick={() => openNote(n)} className="w-full flex gap-3 px-4 py-2.5 text-left hover:bg-[#F5F4F1]">
                    <span className="w-8 h-8 rounded-full bg-[#F1EFEB] grid place-items-center shrink-0 text-[#57554F]"><Icon size={14} /></span>
                    <span className="min-w-0 flex-1">
                      <span className={`block text-[13px] truncate ${isNew ? 'font-semibold' : 'text-[#3D3B37]'}`}>{n.title}</span>
                      <span className="block text-[12px] text-[#6B6862] truncate">{n.detail}</span>
                    </span>
                    {isNew && <span className="w-2 h-2 rounded-full bg-[#4F46E5] mt-1.5 shrink-0" aria-label="New" />}
                  </button>
                </li>
              )
            })}
          </ul>
          <button type="button" onClick={() => { setOpen(false); navigate('/account#notifications') }}
            className="w-full h-10 border-t border-[#ECEAE6] text-[12px] text-[#686661] hover:text-[#141413] flex items-center justify-center gap-1.5">
            <Settings size={13} /> Notification settings
          </button>
        </div>
      )}
    </div>
  )
}

// ------------------------------------------------------------- Profile

export function ProfileMenu() {
  const user = useUser()
  const { signOut } = useSession()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const ref = useDismiss(open, () => setOpen(false))

  return (
    <div ref={ref} className="relative md:pl-3 md:border-l border-[#ECEAE6]">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Your account"
        className="flex items-center gap-2.5 rounded-lg p-1 -m-1 hover:bg-[#F5F4F1]">
        <Avatar initials={user.initials} color={user.color} />
        <span className="hidden md:block leading-tight text-left">
          <span className="block text-[13px] font-semibold">{user.name}</span>
          <span className="block text-[12px] text-[#6B6862]">{user.title}</span>
        </span>
        <ChevronDown size={16} className={`hidden md:block text-[#6B6862] transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-11 z-50 w-64 bg-white rounded-xl border border-[#ECEAE6] shadow-lg py-1.5">
          <div className="px-4 py-2 border-b border-[#ECEAE6] mb-1">
            <div className="text-[13px] font-semibold">{user.name}</div>
            <div className="text-[12px] text-[#6B6862] truncate">{user.email}</div>
            <div className="text-[12px] text-[#6B6862]">{ROLE_LABELS[user.role]}</div>
          </div>
          <MenuItem icon={<User size={15} />} onClick={() => { setOpen(false); navigate('/account') }}>My account</MenuItem>
          <MenuItem icon={<LogOut size={15} />} onClick={() => { setOpen(false); navigate('/signin', { replace: true }); signOut() }}>Sign out</MenuItem>
        </div>
      )}
    </div>
  )
}

function MenuItem({ icon, onClick, children }: { icon: ReactNode; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" role="menuitem" onClick={onClick} className="w-full flex items-center gap-2.5 px-4 py-2 text-[13px] text-[#3D3B37] hover:bg-[#F5F4F1]">
      <span className="text-[#6B6862]">{icon}</span>{children}
    </button>
  )
}
