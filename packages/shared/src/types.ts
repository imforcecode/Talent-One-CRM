import type { Tone } from './theme'

export type Role = 'recruitment' | 'sales' | 'hr' | 'management' | 'it_admin'

export interface User {
  id: string
  name: string
  title: string
  initials: string
  role: Role
  /** Avatar background colour. */
  color: string
}

export interface Kpi {
  id: string
  label: string
  value: string
  note?: string
  tone: Tone
  /** Small white pill in the top-right corner, e.g. "+12%" or "Goal 8". */
  badge?: string
  /** Recent values, drawn as a small trend line. */
  trend?: number[]
  /** 0–100. Draws a progress bar with the percentage when set. */
  progress?: number
}

export type JobStatus = 'Open' | 'On hold' | 'Filled'

export interface Requirement {
  label: string
  kind: 'Required' | 'Preferred'
  /** Words that, found in a CV's skills or headline, count as meeting it. */
  keywords: string[]
}

export interface Job {
  id: string
  code: string
  title: string
  client: string
  location: string
  /** Search text a recruiter would type for this job. */
  spec: string
  status: JobStatus
  openings: number
  salary: string
  posted: string
  owner: string
  summary: string
  requirements: Requirement[]
  /** Hide the client's name when the post is shared publicly. */
  confidential?: boolean
  /** YYYY-MM-DD applications close, if set. */
  closes?: string
  /** Where and when the post was shared, newest first. */
  shares?: JobShare[]
}

export type SocialNetwork = 'LinkedIn' | 'Facebook' | 'X' | 'WhatsApp' | 'Email' | 'Link'

export interface JobShare {
  network: SocialNetwork
  /** ISO date-time */
  at: string
  by: string
}

export type CandidateStatus = 'Available' | 'Interviewing' | 'Placed' | 'Not looking'

export interface WorkHistoryItem {
  role: string
  employer: string
  period: string
  summary: string
}

export interface ActivityItem {
  id: string
  text: string
  when: string
}

export interface Candidate {
  id: string
  name: string
  initials: string
  color: string
  headline: string
  location: string
  skills: string[]
  yearsExperience: number
  /** Fit score per job id, 0–100. */
  fit: Record<string, number>
  /** One-line reason the candidate fits, per job id. */
  why: Record<string, string>
  phone: string
  email: string
  status: CandidateStatus
  notice: string
  expectedSalary: string
  /** POPIA consent valid until this date (display text). */
  consentUntil: string
  cvFile: string
  updated: string
  history: WorkHistoryItem[]
  activity: ActivityItem[]
}

export type StageId = 'sourced' | 'screened' | 'interview' | 'submitted' | 'placed'

export interface Stage {
  id: StageId
  label: string
  color: string
}

/** A candidate put forward for a job, and how far they've got. */
export interface Application {
  id: string
  candidateId: string
  jobId: string
  stage: StageId
  /** Short note shown on the board card, e.g. "Teams · Thu 11:00". */
  next: string
  favourite: boolean
}

export type AgendaKind = 'call' | 'interview' | 'review' | 'client'

export interface AgendaItem {
  id: string
  time: string
  kind: AgendaKind
  title: string
  with: string
  /** e.g. "Microsoft Teams", "On site · Howick" */
  where?: string
  status?: { label: string; tone: Tone }
}

export interface ReplyDraft {
  id: string
  from: string
  subject: string
  received: string
  preview: string
  draft: string
}

export interface PipelineStage {
  id: string
  label: string
  count: number
  color: string
}

/** One line on the pipeline chart: a stage's weekly count. */
export interface PipelineSeries {
  id: string
  label: string
  /** Chart colour, from the validated categorical order (not the stage colour). */
  color: string
  values: number[]
}

export interface PipelineTrend {
  /** Week labels, oldest first (the Monday each week starts). */
  weeks: string[]
  series: PipelineSeries[]
}

export interface LeaderboardEntry {
  id: string
  name: string
  team: string
  placements: number
  revenue: string
}

export interface MatchResult {
  candidate: Candidate
  fit: number
  why: string
}

// ---------------------------------------------------------------------------
// Inbox, calendar, interviews and calls

/** Something a record is about: a candidate or a job. */
export interface LinkRef {
  kind: 'candidate' | 'job' | 'lead' | 'client'
  id: string
}

export type MessageCategory = 'Client' | 'Candidate' | 'Internal'

export interface Recipient {
  name: string
  email: string
}

export interface Attachment {
  name: string
  /** Bytes */
  size: number
}

export type MailFolder = 'inbox' | 'drafts' | 'sent' | 'archive' | 'trash'

/** A picture in an email signature, such as a logo or a photo. */
export interface SignatureImage {
  id: string
  name: string
  /** Data URL until uploaded to CRM storage, then the stored file's address. */
  src: string
  /** Display height in pixels. */
  height: number
  /** Where the picture links to, if anywhere. */
  href?: string
}

export interface SignatureLink {
  label: string
  url: string
}

export interface MailMessage {
  id: string
  folder: MailFolder
  from: string
  fromEmail: string
  to: Recipient[]
  cc: Recipient[]
  attachments: Attachment[]
  subject: string
  /** ISO date-time, used for sorting and grouping. */
  at: string
  body: string
  unread: boolean
  flagged: boolean
  category: MessageCategory
  links: LinkRef[]
  /** A reply the assistant drafted. The recruiter edits and sends it. */
  draft?: string
  /** Set once the recruiter has replied. */
  repliedAt?: string
  /** The message this one answers or forwards. */
  replyToId?: string
  /** Where a deleted message came from, so it can be restored. */
  trashedFrom?: MailFolder
  /** Pictures from the sender's signature, shown after the text. */
  signatureImages?: SignatureImage[]
}

export type EventKind = 'call' | 'interview' | 'review' | 'client' | 'admin'

export interface CalendarEvent {
  id: string
  /** YYYY-MM-DD */
  date: string
  /** HH:MM, 24-hour */
  start: string
  end: string
  kind: EventKind
  title: string
  with: string
  where?: string
  links: LinkRef[]
  /** Set when the event is an interview. */
  interviewId?: string
}

export interface Task {
  id: string
  title: string
  /** YYYY-MM-DD */
  due: string
  priority: 'High' | 'Normal'
  done: boolean
  links: LinkRef[]
}

export type InterviewMode = 'Teams' | 'On site' | 'Phone'

export interface ScoreItem {
  criterion: string
  /** 1–5, 0 when not scored yet */
  score: number
}

export type Recommendation = 'Advance' | 'Hold' | 'Decline'

export interface Interview {
  id: string
  applicationId: string
  candidateId: string
  jobId: string
  date: string
  start: string
  end: string
  mode: InterviewMode
  where: string
  interviewers: string[]
  status: 'Scheduled' | 'Completed' | 'Cancelled'
  scorecard: ScoreItem[]
  notes: string
  recommendation?: Recommendation
}

export interface TranscriptLine {
  /** Seconds from the start of the recording. */
  at: number
  speaker: string
  text: string
}

export interface CallRecord {
  id: string
  direction: 'Outgoing' | 'Incoming' | 'Missed'
  contact: string
  number: string
  date: string
  time: string
  /** Seconds. 0 for a missed call. */
  duration: number
  links: LinkRef[]
  recorded: boolean
  summary?: string
  actions?: string[]
  transcript?: TranscriptLine[]
  notes: string
}

// ---------------------------------------------------------------------------
// Sales

export type LeadStage = 'new' | 'contacted' | 'qualified' | 'proposal' | 'negotiation' | 'won' | 'lost'

/** Where a lead came from. HR and managers hand leads over to Sales. */
export type LeadSource = 'HR handoff' | 'Manager' | 'Market search' | 'Inbound' | 'Referral' | 'Import'

export interface Contact {
  name: string
  title: string
  email: string
  /** Empty when we don't have a number yet. */
  phone: string
}

export type ActivityKind = 'note' | 'call' | 'email' | 'meeting' | 'stage' | 'created'

export interface Activity {
  id: string
  /** ISO date-time */
  at: string
  kind: ActivityKind
  text: string
  /** Who did it */
  by: string
}

export interface Lead {
  id: string
  company: string
  sector: string
  city: string
  contact: Contact
  stage: LeadStage
  /** Expected fee value in rand, before VAT */
  value: number
  /** The roles the company wants to fill, e.g. "6 artisans" */
  roles: string
  nextStep: string
  /** YYYY-MM-DD, or empty when there's no next step */
  nextDue: string
  /** HH:MM, optional */
  nextTime?: string
  ownerId: string
  source: LeadSource
  /** Who handed it over, for HR and manager handoffs */
  handedOverBy?: string
  hot: boolean
  /** YYYY-MM-DD */
  createdAt: string
  /** YYYY-MM-DD, set when won or lost */
  closedAt?: string
  lostReason?: string
  activity: Activity[]
}

export type ClientHealth = 'Healthy' | 'Watch' | 'At risk'

export interface Client {
  id: string
  company: string
  sector: string
  city: string
  contacts: Contact[]
  /** YYYY-MM-DD */
  since: string
  ownerId: string
  /** Fee terms, e.g. "12% of annual salary · 60-day guarantee" */
  terms: string
  /** YYYY-MM-DD the service agreement is up for renewal */
  renewal: string
  placementsYtd: number
  /** Rand invoiced this year */
  revenueYtd: number
  health: ClientHealth
  /** Roles asked for that Recruitment hasn't opened as jobs yet */
  requestedRoles: string[]
  leadId?: string
  activity: Activity[]
}

export type CampaignStatus = 'Draft' | 'Scheduled' | 'Sent'

/** Who a campaign goes to: leads in these stages (and sector), plus clients if ticked. */
export interface CampaignAudience {
  stages: LeadStage[]
  sector: string
  clients: boolean
}

export interface Campaign {
  id: string
  name: string
  subject: string
  /** Plain text. {{first_name}} and {{company}} are filled in per recipient. */
  body: string
  audience: CampaignAudience
  status: CampaignStatus
  /** ISO date-time it was or will be sent */
  sendAt?: string
  recipients: number
  opened: number
  replied: number
  ownerId: string
}

// ---------------------------------------------------------------------------
// Job post scout: companies found hiring online, for HR and Sales to approach

export type SignalSource = 'LinkedIn' | 'Facebook' | 'X' | 'Company website' | 'Job board' | 'News'

export type SignalStatus = 'new' | 'contacted' | 'handed' | 'dismissed'

export interface JobSignal {
  id: string
  company: string
  sector: string
  city: string
  /** What they're hiring, as posted, e.g. "3 diesel mechanics" */
  roles: string
  /** How many people the posts ask for, all roles together */
  headcount: number
  source: SignalSource
  /** e.g. "LinkedIn post by the company page" */
  sourceDetail: string
  /** Link to the post, so anyone can check it */
  url: string
  /** ISO date-time the company posted it */
  postedAt: string
  /** ISO date-time the scout found it */
  foundAt: string
  /** Who to approach. Public business contact details only (POPIA). */
  contact: Contact & { foundOn: string }
  /** Why this is worth a call, in one line */
  angle: string
  /** People in our talent pool who fit, counted on the server. HR sees the number only, never the CVs. */
  poolMatches: number
  /** Posted more than once, or reposted: a sign they're struggling to fill it */
  urgent: boolean
  status: SignalStatus
  /** Set when handed to Sales */
  leadId?: string
  /** Who acted on it, and how */
  actedBy?: string
  actedAt?: string
  dismissReason?: string
}
