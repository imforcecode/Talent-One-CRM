import type { LucideIcon } from 'lucide-react'
import {
  House, Users, Briefcase, Heart, Mail, Calendar, Video, Phone, Sparkles,
  Trophy, Target, Send, ChartLine, UserCog, Shield, FileText, Settings,
} from 'lucide-react'

import type { Role } from '@shared/types'

export type { Role }

export type NavItem = { path: string; label: string; icon: LucideIcon }

export const ROLE_LABELS: Record<Role, string> = {
  recruitment: 'Recruitment',
  sales: 'Sales',
  hr: 'HR',
  management: 'Management',
  it_admin: 'IT Admin',
}

// Every page in the app, once.
const PAGES = {
  dashboard: { path: '/', label: 'Dashboard', icon: House },
  candidates: { path: '/candidates', label: 'Candidates', icon: Users },
  jobs: { path: '/jobs', label: 'Jobs', icon: Briefcase },
  matches: { path: '/matches', label: 'Matches', icon: Heart },
  leads: { path: '/leads', label: 'Leads', icon: Target },
  clients: { path: '/clients', label: 'Clients', icon: Briefcase },
  inbox: { path: '/inbox', label: 'Inbox', icon: Mail },
  calendar: { path: '/calendar', label: 'Calendar & Tasks', icon: Calendar },
  interviews: { path: '/interviews', label: 'Interviews', icon: Video },
  calls: { path: '/calls', label: 'Calls', icon: Phone },
  campaigns: { path: '/campaigns', label: 'Campaigns', icon: Send },
  reports: { path: '/reports', label: 'Reports', icon: ChartLine },
  helpers: { path: '/helpers', label: 'Smart Helpers', icon: Sparkles },
  leaderboard: { path: '/leaderboard', label: 'Leaderboard', icon: Trophy },
  users: { path: '/admin/users', label: 'Users & Roles', icon: UserCog },
  permissions: { path: '/admin/permissions', label: 'Permissions', icon: Shield },
  audit: { path: '/admin/audit', label: 'Audit Log', icon: FileText },
  settings: { path: '/settings', label: 'Settings', icon: Settings },
} satisfies Record<string, NavItem>

const P = PAGES

// Which pages each department sees in its menu.
export const NAV_BY_ROLE: Record<Role, NavItem[]> = {
  recruitment: [P.dashboard, P.candidates, P.jobs, P.matches, P.inbox, P.calendar, P.interviews, P.calls, P.helpers, P.leaderboard],
  sales: [P.dashboard, P.leads, P.clients, P.inbox, P.calls, P.calendar, P.campaigns, P.helpers, P.leaderboard],
  hr: [P.dashboard, P.leads, P.inbox, P.calls, P.calendar, P.campaigns, P.reports, P.helpers, P.leaderboard],
  management: [P.dashboard, P.leads, P.inbox, P.calls, P.calendar, P.campaigns, P.reports, P.helpers, P.leaderboard],
  it_admin: [P.dashboard, P.calls, P.users, P.permissions, P.audit, P.helpers, P.settings],
}

export const ALL_PAGES: NavItem[] = Object.values(PAGES)
