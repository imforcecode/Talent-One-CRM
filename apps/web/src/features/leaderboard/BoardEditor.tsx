import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { BOARD_FIELDS, boardErrors, boardMin, newBoardEntry } from '@shared/leaderboard'
import { SALES_PERIODS, type BoardEntry, type SalesPeriod } from '@shared/sales'
import { useUser } from '../../auth/session'
import { useRecruitment } from '../../state/recruitment'
import { useToast } from '../../components/Toast'
import { Dialog } from '../../components/Dialog'
import { Chips, Field, TextInput } from '../../components/form'
import { Button } from '../../components/ui'
import { newId } from '../../lib/id'
import { LIMITS } from '@shared/limits'

/** Managers add someone to the Sales leaderboard, or change or remove them. */
export function BoardEditor({ entry, onClose }: { entry?: BoardEntry; onClose: () => void }) {
  const { state, dispatch } = useRecruitment()
  const user = useUser()
  const toast = useToast()
  const [draft, setDraft] = useState<BoardEntry>(() => entry ?? newBoardEntry(newId('rep'), '', '', state.board.length))
  const [period, setPeriod] = useState<SalesPeriod>('December')
  const [confirmRemove, setConfirmRemove] = useState(false)
  const errors = boardErrors(draft, state.board)

  const setName = (name: string) => setDraft((d) => ({ ...d, rep: { ...newBoardEntry(d.rep.id, name, d.rep.team, 0).rep, color: d.rep.color, team: d.rep.team, name } }))
  const setStat = (key: keyof BoardEntry['stats'][SalesPeriod], value: string) =>
    setDraft((d) => ({ ...d, stats: { ...d.stats, [period]: { ...d.stats[period], [key]: value === '' ? 0 : Number(value) } } }))

  const save = () => {
    const clean = { ...draft, rep: { ...draft.rep, name: draft.rep.name.trim(), team: draft.rep.team.trim() || 'Sales' } }
    dispatch({ type: entry ? 'boardUpdate' : 'boardAdd', entry: clean, by: user.role })
    toast(entry ? `${clean.rep.name} updated` : `${clean.rep.name} added to the leaderboard`)
    onClose()
  }
  const remove = () => {
    dispatch({ type: 'boardRemove', id: draft.rep.id, by: user.role })
    toast(`${draft.rep.name} removed from the leaderboard`)
    onClose()
  }

  return (
    <Dialog title={entry ? `Edit ${entry.rep.name}` : 'Add to leaderboard'} onClose={onClose}
      footer={
        <div className="flex w-full items-center gap-2">
          {entry && (confirmRemove
            ? <><span className="text-[12.5px] text-[#B91C1C]">Remove {entry.rep.name}?</span><Button onClick={remove} className="text-[#B91C1C]!">Yes, remove</Button></>
            : <Button onClick={() => setConfirmRemove(true)}><Trash2 size={14} /> Remove</Button>)}
          <div className="flex-1" />
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" disabled={errors.length > 0} onClick={save}>{entry ? 'Save' : 'Add'}</Button>
        </div>
      }>
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Name"><TextInput maxLength={LIMITS.name} value={draft.rep.name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Lerato Mokoena" autoFocus /></Field>
          <Field label="Team"><TextInput value={draft.rep.team} onChange={(e) => setDraft((d) => ({ ...d, rep: { ...d.rep, team: e.target.value } }))} placeholder="Sales Team A" /></Field>
        </div>
        <div>
          <div className="text-[12px] font-medium text-[#57554F] mb-1.5">Numbers for</div>
          <Chips options={SALES_PERIODS} value={period} onChange={setPeriod} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          {BOARD_FIELDS.map((f) => (
            <Field key={f.key} label={f.label}>
              <TextInput type="number" min={boardMin(state.board, draft.rep.id, period, f.key)} step={f.rand ? 1000 : 1} inputMode="numeric" aria-label={`${f.label}, ${period}`}
                value={String(draft.stats[period][f.key])} onChange={(e) => setStat(f.key, e.target.value)} />
              {f.neverDown && entry && <span className="block text-[11.5px] text-[#8A877F] mt-1">Can't go below {boardMin(state.board, draft.rep.id, period, f.key)}</span>}
            </Field>
          ))}
        </div>
        {errors.length > 0 && draft.rep.name !== '' && <p className="text-[12.5px] text-[#B91C1C]">{errors.join(' ')}</p>}
        <p className="text-[12px] text-[#8A877F]">The CRM fills these in from won leads and logged calls. Changes here correct the board for everyone.</p>
      </div>
    </Dialog>
  )
}
