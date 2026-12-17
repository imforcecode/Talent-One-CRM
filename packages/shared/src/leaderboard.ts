// Managers keep the Sales leaderboard right: add people, correct their
// numbers and goals, and take people off it. Everyone else only reads it.

import type { RecruitmentState } from './recruitment'
import type { Role } from './types'
import { can } from './permissions'
import { SALES_PERIODS, type BoardEntry, type SalesPeriod, type SalesStats } from './sales'

export type BoardAction =
  | { type: 'boardAdd'; entry: BoardEntry; by: Role }
  | { type: 'boardUpdate'; entry: BoardEntry; by: Role }
  | { type: 'boardRemove'; id: string; by: Role }

const TYPES = new Set<string>(['boardAdd', 'boardUpdate', 'boardRemove'])
export const isBoardAction = (a: { type: string }): a is BoardAction => TYPES.has(a.type)

export const EMPTY_STATS: SalesStats = { won: 0, wonValue: 0, calls: 0, meetings: 0, goal: 0 }

export function blankStats(): Record<SalesPeriod, SalesStats> {
  return Object.fromEntries(SALES_PERIODS.map((p) => [p, { ...EMPTY_STATS }])) as Record<SalesPeriod, SalesStats>
}

/** The lowest a field can be set to: deals won never drop below what's on the board. */
export function boardMin(board: BoardEntry[], id: string, period: SalesPeriod, key: keyof SalesStats): number {
  if (key !== 'won') return 0
  return board.find((x) => x.rep.id === id)?.stats[period].won ?? 0
}

/** What's wrong with an entry before it can be saved; empty when it's fine. */
export function boardErrors(e: BoardEntry, board: BoardEntry[]): string[] {
  const out: string[] = []
  if (!e.rep.name.trim()) out.push('Add a name.')
  if (board.some((x) => x.rep.id !== e.rep.id && x.rep.name.trim().toLowerCase() === e.rep.name.trim().toLowerCase())) out.push('That person is already on the board.')
  for (const p of SALES_PERIODS) {
    const s = e.stats[p]
    if (Object.values(s).some((n) => !Number.isFinite(n) || n < 0)) { out.push(`${p}: numbers can't be negative.`); break }
  }
  // Deals won only ever go up: a won deal stays won.
  const before = board.find((x) => x.rep.id === e.rep.id)
  if (before) {
    for (const p of SALES_PERIODS) {
      if (e.stats[p].won < before.stats[p].won) out.push(`${p}: deals won can't go below ${before.stats[p].won}.`)
    }
  }
  return out
}

export function boardReducer(state: RecruitmentState, action: BoardAction): RecruitmentState {
  // The server checks the same permission; this keeps a changed app honest too.
  if (!can(action.by, 'leaderboard.manage')) return state
  switch (action.type) {
    case 'boardAdd':
      if (boardErrors(action.entry, state.board).length) return state
      return { ...state, board: [...state.board, action.entry] }
    case 'boardUpdate':
      if (boardErrors(action.entry, state.board).length) return state
      return { ...state, board: state.board.map((x) => (x.rep.id === action.entry.rep.id ? action.entry : x)) }
    case 'boardRemove':
      return { ...state, board: state.board.filter((x) => x.rep.id !== action.id) }
  }
}

const COLOURS = ['#1D4ED8', '#0F766E', '#B45309', '#7C3AED', '#BE185D', '#0369A1']

/** A new person for the board, with no numbers yet. */
export function newBoardEntry(id: string, name: string, team: string, index: number): BoardEntry {
  const initials = name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join('') || '?'
  return { rep: { id, name: name.trim(), initials, color: COLOURS[index % COLOURS.length]!, team: team.trim() || 'Sales' }, stats: blankStats() }
}

/** The fields a manager edits for each period, with their labels. */
export const BOARD_FIELDS: { key: keyof SalesStats; label: string; rand?: boolean; neverDown?: boolean }[] = [
  { key: 'wonValue', label: 'Value won (R)', rand: true },
  { key: 'won', label: 'Deals won', neverDown: true },
  { key: 'calls', label: 'Calls' },
  { key: 'meetings', label: 'Meetings' },
  { key: 'goal', label: 'Goal (R)', rand: true },
]
