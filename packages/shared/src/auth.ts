// Who may sign in. There is no sign-up: only work accounts on the company's
// Microsoft 365 domain, and only people IT admin has added to the CRM with a
// role. Microsoft checks the password and the second factor; the CRM's server
// then checks this list on every request. Until the Microsoft 365 app
// registration is connected, the apps simulate the Microsoft step.

import { RECRUITER } from './recruiter-dashboard'
import type { User } from './types'

/** Email domains of the company's Microsoft 365 tenant. */
export const COMPANY_DOMAINS = ['talentone.example']

export interface DirectoryUser extends User {
  email: string
  /** IT admin can switch an account off without deleting it. */
  active: boolean
}

/** People IT admin has added to the CRM. Fictional for now. */
export const DIRECTORY: DirectoryUser[] = [
  { ...RECRUITER, email: 'sne.magubane@talentone.example', active: true },
  { id: 'u-kabelo', name: 'Cora-Lee', title: 'Sales Executive', initials: 'CL', role: 'sales', color: '#0F766E', email: 'cora-lee@talentone.example', active: true },
  { id: 'u-naledi', name: 'Naledi Khumalo', title: 'HR Manager', initials: 'NK', role: 'hr', color: '#6D28D9', email: 'naledi.khumalo@talentone.example', active: true },
  { id: 'u-ruth', name: 'Ruth Pillay', title: 'Managing Director', initials: 'RP', role: 'management', color: '#B45309', email: 'ruth.pillay@talentone.example', active: true },
  { id: 'u-thabo', name: 'Thabo Nkosi', title: 'IT Administrator', initials: 'TN', role: 'it_admin', color: '#BE123C', email: 'thabo.nkosi@talentone.example', active: true },
  { id: 'u-jacques', name: 'Jacques Botha', title: 'Recruiter (left)', initials: 'JB', role: 'recruitment', color: '#57534E', email: 'jacques.botha@talentone.example', active: false },
]

export type WorkAccountCheck =
  | { ok: true; user: DirectoryUser }
  | { ok: false; reason: 'format' | 'domain' | 'not_added' | 'disabled'; message: string }

/** The CRM's own check, after Microsoft has confirmed who the person is. */
export function checkWorkAccount(email: string, directory = DIRECTORY): WorkAccountCheck {
  const e = email.trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return { ok: false, reason: 'format', message: 'Enter your work email address.' }
  const domain = e.split('@')[1]!
  if (!COMPANY_DOMAINS.includes(domain)) {
    return { ok: false, reason: 'domain', message: 'Only Talent One work accounts can sign in. Personal and other company accounts are not allowed.' }
  }
  const user = directory.find((u) => u.email === e)
  if (!user) return { ok: false, reason: 'not_added', message: 'Your work account has not been added to the CRM yet. Ask IT admin to add you.' }
  if (!user.active) return { ok: false, reason: 'disabled', message: 'This account has been switched off. Contact IT admin if you think this is a mistake.' }
  return { ok: true, user }
}

/** Two-digit number the person types into Microsoft Authenticator. */
export function approvalNumber(seed: string): number {
  let h = 0
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) % 90
  return 10 + h
}

export const SIGN_IN_FINE_PRINT =
  'There is no sign-up. Sign-in uses your Microsoft 365 work account with two-step verification, and only people IT admin has added can get in. Every sign-in is logged.'

/** Failed tries allowed before sign-in pauses, and for how long. The server keeps its own count. */
export const SIGN_IN_MAX_TRIES = 5
export const SIGN_IN_PAUSE_SECONDS = 60

/** Seconds until another try is allowed, given the times (ms) of recent failed tries. 0 when it's allowed now. */
export function signInWait(failures: number[], now: number): number {
  const recent = failures.filter((t) => now - t < SIGN_IN_PAUSE_SECONDS * 1000)
  if (recent.length < SIGN_IN_MAX_TRIES) return 0
  return Math.ceil((recent[recent.length - SIGN_IN_MAX_TRIES]! + SIGN_IN_PAUSE_SECONDS * 1000 - now) / 1000)
}

/** Where to go after sign-in: only a page inside the CRM, never another site (no //host or \ tricks). */
export function safeNext(next: string | null | undefined): string {
  const n = (next ?? '').trim()
  return n.startsWith('/') && !n.startsWith('//') && !n.includes('\\') && !/^\/+[a-z]+:/i.test(n) ? n : '/'
}
