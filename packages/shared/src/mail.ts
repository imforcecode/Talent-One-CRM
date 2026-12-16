// Mailbox rules shared by the web and phone apps: folders, compose, reply,
// forward and recipients. When Microsoft 365 is connected, the reducer actions
// that use these become Microsoft Graph calls (send, create draft, move).

import { ME } from './comms-data'
import type { RecruitmentState } from './recruitment'
import type { Attachment, LinkRef, MailFolder, MailMessage, Recipient } from './types'

export { ME }

/** What the compose window edits. */
export interface DraftInput {
  to: Recipient[]
  cc: Recipient[]
  subject: string
  body: string
  attachments: Attachment[]
  links: LinkRef[]
  replyToId?: string
}

export const FOLDERS: { id: MailFolder; label: string }[] = [
  { id: 'inbox', label: 'Inbox' },
  { id: 'drafts', label: 'Drafts' },
  { id: 'sent', label: 'Sent' },
  { id: 'archive', label: 'Archive' },
  { id: 'trash', label: 'Deleted' },
]

export const INBOX_VIEWS = ['All', 'Unread', 'Flagged', 'Replies drafted'] as const
export type InboxView = (typeof INBOX_VIEWS)[number]

export const SIGNATURE = '\n\nKind regards,\nSne Magubane\nSenior Recruiter · Talent One'

export function messagesIn(messages: MailMessage[], folder: MailFolder, view: InboxView = 'All', query = ''): MailMessage[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  return messages
    .filter((m) => m.folder === folder)
    .filter((m) => folder !== 'inbox' || view === 'All' || (view === 'Unread' ? m.unread : view === 'Flagged' ? m.flagged : !!m.draft))
    .filter((m) => {
      const text = [m.from, m.fromEmail, recipientLine(m.to), m.subject, m.body].join(' ').toLowerCase()
      return words.every((w) => text.includes(w))
    })
    .sort((a, b) => b.at.localeCompare(a.at))
}

/** The number shown next to a folder: unread for the inbox, all for drafts. */
export function folderBadge(messages: MailMessage[], folder: MailFolder): number {
  if (folder === 'inbox') return messages.filter((m) => m.folder === 'inbox' && m.unread).length
  if (folder === 'drafts') return messages.filter((m) => m.folder === 'drafts').length
  return 0
}

export function senderName(m: MailMessage): string {
  return m.from.split(' · ')[0]!
}

/** Who a list row names: the sender, or for drafts and sent mail, the recipients. */
export function listName(m: MailMessage): string {
  if (m.folder === 'sent' || m.folder === 'drafts' || (m.folder === 'trash' && m.fromEmail === ME.email)) {
    return m.to.length ? `To ${recipientLine(m.to)}` : '(No recipients)'
  }
  return m.from
}

export function recipientLine(rs: Recipient[]): string {
  return rs.map((r) => r.name || r.email).join(', ')
}

export function isEmail(s: string): boolean {
  return /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(s.trim())
}

/** Everyone you can write to: candidates, plus people you've had mail with. */
export function contacts(state: RecruitmentState): Recipient[] {
  const seen = new Map<string, Recipient>()
  const add = (r: Recipient) => { if (r.email && r.email !== ME.email && !seen.has(r.email.toLowerCase())) seen.set(r.email.toLowerCase(), r) }
  state.candidates.forEach((c) => add({ name: c.name, email: c.email }))
  state.messages.forEach((m) => {
    add({ name: senderName(m), email: m.fromEmail })
    m.to.forEach(add)
    m.cc.forEach(add)
  })
  return [...seen.values()]
}

export function suggestContacts(all: Recipient[], query: string, exclude: Recipient[] = []): Recipient[] {
  const q = query.trim().toLowerCase()
  if (!q) return []
  const taken = new Set(exclude.map((r) => r.email.toLowerCase()))
  return all
    .filter((r) => !taken.has(r.email.toLowerCase()) && (r.name.toLowerCase().includes(q) || r.email.toLowerCase().includes(q)))
    .slice(0, 6)
}

/** Turns typed text ("Thandi <t@x.com>, mark@y.com") into recipients. Unknown words are left out. */
export function parseRecipients(text: string, all: Recipient[] = []): Recipient[] {
  return text.split(/[,;]/).map((part) => part.trim()).filter(Boolean).flatMap((part) => {
    const angled = part.match(/^(.*)<([^>]+)>$/)
    const email = (angled ? angled[2]! : part).trim()
    if (!isEmail(email)) return []
    const known = all.find((r) => r.email.toLowerCase() === email.toLowerCase())
    const name = angled?.[1]?.trim().replace(/^"|"$/g, '') || known?.name || ''
    return [{ name, email }]
  })
}

const sig = (signature: string) => (signature.trim() ? `\n\n${signature.trim()}` : '')

export function emptyDraft(to: Recipient[] = [], links: LinkRef[] = [], signature = SIGNATURE): DraftInput {
  return { to, cc: [], subject: '', body: sig(signature), attachments: [], links }
}

export function draftFromMessage(m: MailMessage): DraftInput {
  return { to: m.to, cc: m.cc, subject: m.subject, body: m.body, attachments: m.attachments, links: m.links, replyToId: m.replyToId }
}

export type ReplyMode = 'reply' | 'replyAll' | 'forward'

/** A new draft that replies to or forwards a message, with the original quoted. */
export function composeFrom(m: MailMessage, mode: ReplyMode, signature = SIGNATURE): DraftInput {
  const fromMe = m.fromEmail === ME.email
  const sender: Recipient = { name: senderName(m), email: m.fromEmail }
  const base = m.subject.replace(/^(re|fw|fwd):\s*/i, '')
  const quoted = `\n\n---\nFrom: ${m.from} <${m.fromEmail}>\nSent: ${m.at.slice(0, 10)} ${m.at.slice(11, 16)}\nTo: ${recipientLine(m.to)}\nSubject: ${m.subject}\n\n${m.body}`
  if (mode === 'forward') {
    return { to: [], cc: [], subject: `Fw: ${base}`, body: `${sig(signature)}${quoted}`, attachments: m.attachments, links: m.links, replyToId: m.id }
  }
  const to = fromMe ? m.to : [sender]
  const cc = mode === 'replyAll'
    ? [...(fromMe ? [] : m.to), ...m.cc].filter((r) => r.email !== ME.email && !to.some((t) => t.email === r.email))
    : []
  const body = m.draft && mode === 'reply' && !fromMe ? `${m.draft}${quoted}` : `${sig(signature)}${quoted}`
  return { to, cc, subject: `Re: ${base}`, body, attachments: [], links: m.links, replyToId: m.id }
}

export function draftHasContent(d: DraftInput, signature = SIGNATURE): boolean {
  return d.to.length > 0 || d.cc.length > 0 || d.subject.trim() !== '' || d.attachments.length > 0 ||
    (d.body.trim() !== '' && d.body.trim() !== signature.trim())
}

/** Why a draft can't be sent yet, or null when it can. */
export function sendProblem(d: DraftInput): string | null {
  if (d.to.length === 0) return 'Add at least one recipient'
  if ([...d.to, ...d.cc].some((r) => !isEmail(r.email))) return 'One of the addresses is not valid'
  if (!d.subject.trim() && !d.body.trim()) return 'Add a subject or a message'
  return null
}

/** 218000 → "213 KB" */
export function fileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

/** First line worth showing in a message list, skipping greetings and sign-offs. */
export function mailPreview(m: MailMessage): string {
  const lines = m.body.split('\n').map((l) => l.trim()).filter((l) => l && l !== '---')
  return lines.find((l) => l.length >= 25 && !/^(kind regards|regards)\b/i.test(l)) ?? lines[0] ?? ''
}
