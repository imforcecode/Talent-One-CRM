// Mailbox rules shared by the web and phone apps: folders, compose, reply,
// forward and recipients. When Microsoft 365 is connected, the reducer actions
// that use these become Microsoft Graph calls (send, create draft, move).

import { ME } from './comms-data'
import type { RecruitmentState } from './recruitment'
import type { Attachment, LinkRef, MailFolder, MailMessage, Recipient, SignatureImage, SignatureLink } from './types'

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
  signatureImages?: SignatureImage[]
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

/** Everything in a signature: text, links (added after the text) and pictures. */
export interface SignatureParts {
  text: string
  links: SignatureLink[]
  images: SignatureImage[]
}

export const DEFAULT_SIGNATURE: SignatureParts = { text: SIGNATURE.trim(), links: [], images: [] }

/** The signature as plain text: the text, then one line per link. */
export function signatureText(p: SignatureParts): string {
  const lines = p.links.filter((l) => l.url.trim()).map((l) => (l.label.trim() ? `${l.label.trim()}: ${l.url.trim()}` : l.url.trim()))
  return [p.text.trim(), ...lines].filter(Boolean).join('\n')
}

/** Adds https:// to a pasted address like "www.talentone.example". */
export function normalizeUrl(raw: string): string {
  const u = raw.trim()
  if (!u) return ''
  if (/^(https?:|mailto:|tel:)/i.test(u)) return u
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(u)) return `mailto:${u}`
  return `https://${u}`
}

export function isUrl(raw: string): boolean {
  return /^(https?:\/\/|www\.)[^\s]+\.[^\s]+/i.test(raw.trim()) || /^[a-z0-9-]+(\.[a-z0-9-]+)+(\/[^\s]*)?$/i.test(raw.trim())
}

/** Splits text so web addresses and emails can be shown as links. */
export function linkify(text: string): { text: string; href?: string }[] {
  const out: { text: string; href?: string }[] = []
  const re = /(https?:\/\/[^\s<>()]+[^\s<>().,;:!?'"]|www\.[^\s<>()]+[^\s<>().,;:!?'"]|[^\s@<>()]+@[^\s@<>()]+\.[a-z]{2,})/gi
  let last = 0
  for (const m of text.matchAll(re)) {
    if (m.index! > last) out.push({ text: text.slice(last, m.index) })
    out.push({ text: m[0], href: normalizeUrl(m[0]) })
    last = m.index! + m[0].length
  }
  if (last < text.length) out.push({ text: text.slice(last) })
  return out
}

/** Pictures larger than this are refused, so emails stay small. */
export const MAX_SIGNATURE_IMAGE_BYTES = 1024 * 1024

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
export function listName(m: MailMessage, me: Recipient = ME): string {
  if (m.folder === 'sent' || m.folder === 'drafts' || (m.folder === 'trash' && m.fromEmail === me.email)) {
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

/** Everyone you can write to: candidates (for recruiters), lead and client contacts, and people you've had mail with. */
export function contacts(state: RecruitmentState): Recipient[] {
  const seen = new Map<string, Recipient>()
  const add = (r: Recipient) => { if (r.email && r.email !== state.me.email && !seen.has(r.email.toLowerCase())) seen.set(r.email.toLowerCase(), r) }
  if (state.me.email === ME.email) state.candidates.forEach((c) => add({ name: c.name, email: c.email }))
  else {
    state.leads.forEach((l) => add({ name: l.contact.name, email: l.contact.email }))
    state.clients.forEach((c) => c.contacts.forEach((p) => add({ name: p.name, email: p.email })))
  }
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

const sig = (p: SignatureParts) => { const t = signatureText(p); return t ? `\n\n${t}` : '' }

export function emptyDraft(to: Recipient[] = [], links: LinkRef[] = [], signature = DEFAULT_SIGNATURE): DraftInput {
  return { to, cc: [], subject: '', body: sig(signature), attachments: [], links, signatureImages: signature.images }
}

export function draftFromMessage(m: MailMessage): DraftInput {
  return { to: m.to, cc: m.cc, subject: m.subject, body: m.body, attachments: m.attachments, links: m.links, replyToId: m.replyToId, signatureImages: m.signatureImages }
}

export type ReplyMode = 'reply' | 'replyAll' | 'forward'

/** A new draft that replies to or forwards a message, with the original quoted. */
export function composeFrom(m: MailMessage, mode: ReplyMode, signature = DEFAULT_SIGNATURE, me: Recipient = ME): DraftInput {
  const fromMe = m.fromEmail === me.email
  const sender: Recipient = { name: senderName(m), email: m.fromEmail }
  const base = m.subject.replace(/^(re|fw|fwd):\s*/i, '')
  const quoted = `\n\n---\nFrom: ${m.from} <${m.fromEmail}>\nSent: ${m.at.slice(0, 10)} ${m.at.slice(11, 16)}\nTo: ${recipientLine(m.to)}\nSubject: ${m.subject}\n\n${m.body}`
  if (mode === 'forward') {
    return { to: [], cc: [], subject: `Fw: ${base}`, body: `${sig(signature)}${quoted}`, attachments: m.attachments, links: m.links, replyToId: m.id, signatureImages: signature.images }
  }
  const to = fromMe ? m.to : [sender]
  const cc = mode === 'replyAll'
    ? [...(fromMe ? [] : m.to), ...m.cc].filter((r) => r.email !== me.email && !to.some((t) => t.email === r.email))
    : []
  const body = m.draft && mode === 'reply' && !fromMe ? `${m.draft}${quoted}` : `${sig(signature)}${quoted}`
  return { to, cc, subject: `Re: ${base}`, body, attachments: [], links: m.links, replyToId: m.id, signatureImages: signature.images }
}

export function draftHasContent(d: DraftInput, signature = DEFAULT_SIGNATURE): boolean {
  return d.to.length > 0 || d.cc.length > 0 || d.subject.trim() !== '' || d.attachments.length > 0 ||
    (d.body.trim() !== '' && d.body.trim() !== signatureText(signature).trim())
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
