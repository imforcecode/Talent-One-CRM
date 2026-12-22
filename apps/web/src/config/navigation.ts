import type { LucideIcon } from 'lucide-react'
import {
  House, Users, Briefcase, Heart, Mail, Calendar, Video, Phone, Sparkles,
  Trophy, Target, Send, ChartLine, UserCog, Shield, FileText, Settings, Radar, FileSignature, ShieldAlert, LifeBuoy, PhoneCall,
} from 'lucide-react'

import type { Role } from '@shared/types'
import { can, type Permission } from '@shared/permissions'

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
  hiring: { path: '/hiring', label: 'Companies hiring', icon: Radar },
  leads: { path: '/leads', label: 'Leads', icon: Target },
  clients: { path: '/clients', label: 'Clients', icon: Briefcase },
  proposals: { path: '/proposals', label: 'SLA proposals', icon: FileSignature },
  inbox: { path: '/inbox', label: 'Inbox', icon: Mail },
  calendar: { path: '/calendar', label: 'Calendar & Tasks', icon: Calendar },
  interviews: { path: '/interviews', label: 'Interviews', icon: Video },
  calls: { path: '/calls', label: 'Calls', icon: Phone },
  callRecords: { path: '/call-records', label: 'Call records', icon: PhoneCall },
  campaigns: { path: '/campaigns', label: 'Campaigns', icon: Send },
  reports: { path: '/reports', label: 'Reports', icon: ChartLine },
  helpers: { path: '/helpers', label: 'Smart Helpers', icon: Sparkles },
  leaderboard: { path: '/leaderboard', label: 'Leaderboard', icon: Trophy },
  users: { path: '/admin/users', label: 'Users & Roles', icon: UserCog },
  permissions: { path: '/admin/permissions', label: 'Permissions', icon: Shield },
  audit: { path: '/admin/audit', label: 'Audit Log', icon: FileText },
  security: { path: '/security', label: 'Security', icon: ShieldAlert },
  tickets: { path: '/tickets', label: 'Tickets', icon: LifeBuoy },
  support: { path: '/support', label: 'Help & support', icon: LifeBuoy },
  settings: { path: '/settings', label: 'Settings', icon: Settings },
} satisfies Record<string, NavItem>

const P = PAGES

export interface NavSection {
  /** Shown above the group. The first group has none. */
  title?: string
  items: NavItem[]
}

// Each department's menu, grouped the way people think about their work:
// the records they own, their day-to-day workspace, outreach and insights.
export const NAV_SECTIONS_BY_ROLE: Record<Role, NavSection[]> = {
  recruitment: [
    { items: [P.dashboard] },
    { title: 'Records', items: [P.candidates, P.jobs, P.matches] },
    { title: 'Workspace', items: [P.inbox, P.calendar, P.interviews, P.calls] },
    { title: 'Insights', items: [P.helpers, P.leaderboard] },
  ],
  sales: [
    { items: [P.dashboard] },
    { title: 'Records', items: [P.leads, P.clients, P.proposals, P.hiring] },
    { title: 'Workspace', items: [P.inbox, P.calendar, P.calls] },
    { title: 'Outreach', items: [P.campaigns] },
    { title: 'Insights', items: [P.helpers, P.leaderboard] },
  ],
  // HR finds companies that are hiring and hands them to Sales. No candidates or CVs.
  hr: [
    { items: [P.dashboard] },
    { title: 'Find work', items: [P.hiring, P.leads, P.proposals] },
    { title: 'Workspace', items: [P.inbox, P.calendar, P.calls] },
    { title: 'Insights', items: [P.reports, P.callRecords, P.helpers] },
  ],
  management: [
    { items: [P.dashboard] },
    { title: 'Records', items: [P.leads, P.proposals, P.hiring] },
    { title: 'Workspace', items: [P.inbox, P.calendar, P.calls] },
    { title: 'Outreach', items: [P.campaigns] },
    { title: 'Insights', items: [P.reports, P.callRecords, P.helpers, P.leaderboard] },
  ],
  it_admin: [
    { items: [P.dashboard] },
    { title: 'Control room', items: [P.security, P.tickets] },
    { title: 'Administration', items: [P.users, P.permissions, P.audit] },
    { title: 'Workspace', items: [P.inbox, P.calendar, P.calls] },
    { title: 'Insights', items: [P.helpers] },
  ],
}

/** Pages pinned to the bottom of the menu, when the role has them. */
export const NAV_FOOTER: NavItem[] = [P.support, P.settings]

// Which pages each department can open, in menu order.
export const NAV_BY_ROLE: Record<Role, NavItem[]> = Object.fromEntries(
  (Object.keys(NAV_SECTIONS_BY_ROLE) as Role[]).map((role) => [
    role,
    [...NAV_SECTIONS_BY_ROLE[role].flatMap((sec) => sec.items), ...(role === 'it_admin' ? [P.settings] : [P.support])],
  ]),
) as Record<Role, NavItem[]>

/** Record pages get a coloured icon tile in the menu, like folders. */
export const NAV_TINT: Partial<Record<string, { bg: string; fg: string }>> = {
  '/candidates': { bg: '#E8EEFF', fg: '#3B5BDB' },
  '/jobs': { bg: '#FDEEDC', fg: '#C2610C' },
  '/matches': { bg: '#FCE7EF', fg: '#C02659' },
  '/leads': { bg: '#F0EAFE', fg: '#6D3FD6' },
  '/hiring': { bg: '#E6F4FB', fg: '#0B6E99' },
  '/clients': { bg: '#E3F4EE', fg: '#0F7A5C' },
  '/proposals': { bg: '#FDF2E3', fg: '#B45309' },
  '/admin/users': { bg: '#E8EEFF', fg: '#3B5BDB' },
  '/admin/permissions': { bg: '#E3F4EE', fg: '#0F7A5C' },
  '/admin/audit': { bg: '#FDEEDC', fg: '#C2610C' },
  '/security': { bg: '#FDE8E8', fg: '#C81E1E' },
  '/tickets': { bg: '#F3EFFF', fg: '#6D28D9' },
}

export const ALL_PAGES: NavItem[] = Object.values(PAGES)

/**
 * Can this role open the page at this address? Only pages in the role's own
 * menu (and their detail pages) are allowed, so typing an address or
 * following an old link never shows another department's screens.
 */
export function canOpen(role: Role, path: string): boolean {
  const base = '/' + (path.split('?')[0]!.split('/')[1] ?? '')
  if (base === '/' || base === '/account') return true
  if (NAV_BY_ROLE[role].some((p) => p.path === base || (base === '/admin' && p.path.startsWith('/admin/')))) return true
  // Pages a role may open from a link even though they're not in its menu yet.
  // Recruitment opens the client a won deal was handed over with.
  if (base === '/clients' && role === 'recruitment') return true
  const perm = BY_PERMISSION[base]
  return !!perm && can(role, perm)
}

const BY_PERMISSION: Record<string, Permission> = {
  '/candidates': 'candidates.view', '/jobs': 'candidates.view', '/matches': 'candidates.view', '/interviews': 'candidates.view',
  '/clients': 'leads.edit', '/campaigns': 'campaigns.send', '/call-records': 'calls.records',
}
