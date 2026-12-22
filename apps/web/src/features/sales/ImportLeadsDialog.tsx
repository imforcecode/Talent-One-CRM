import { useState } from 'react'
import { FileUp } from 'lucide-react'
import { leadsFromCsv, type NewLead } from '@shared/sales'
import { useUser } from '../../auth/session'
import { useRecruitment } from '../../state/recruitment'
import { useToast } from '../../components/Toast'
import { Dialog } from '../../components/Dialog'
import { Button } from '../../components/ui'
import { newId, nowStamp } from '../../lib/id'

const MAX_BYTES = 2 * 1024 * 1024

/** Bulk receive: read leads from a CSV file, check them, then add the new ones. */
export function ImportLeadsDialog({ onClose }: { onClose: () => void }) {
  const user = useUser()
  const { state, dispatch } = useRecruitment()
  const toast = useToast()
  const [file, setFile] = useState('')
  const [result, setResult] = useState<{ leads: NewLead[]; skipped: number; error?: string } | null>(null)

  const known = new Set(state.leads.map((l) => l.company.toLowerCase()))
  const fresh = result?.leads.filter((l) => !known.has(l.company.toLowerCase())) ?? []
  const dupes = (result?.leads.length ?? 0) - fresh.length

  async function read(f: File | undefined) {
    if (!f) return
    setFile(f.name)
    if (f.size > MAX_BYTES) { setResult({ leads: [], skipped: 0, error: 'That file is over 2 MB. Split it into smaller files.' }); return }
    setResult(leadsFromCsv(await f.text(), state.userId))
  }

  function add() {
    dispatch({ type: 'importLeads', leads: fresh, ids: fresh.map(() => newId('ld')), at: nowStamp(), by: user.role, byName: user.name })
    toast(`${fresh.length} ${fresh.length === 1 ? 'lead' : 'leads'} imported`)
    onClose()
  }

  return (
    <Dialog title="Import leads" onClose={onClose}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={add} disabled={fresh.length === 0}>Import {fresh.length || ''} {fresh.length === 1 ? 'lead' : 'leads'}</Button></>}>
      <p className="text-[13px] text-[#57554F] mb-3">
        Choose a CSV file with a header row. It needs a <b>Company</b> column; Sector, City, Contact, Title, Email, Phone, Value and Roles are read when present. Companies you already have are skipped.
      </p>
      <label className="flex flex-col items-center justify-center gap-2 h-32 rounded-xl border-2 border-dashed border-[#E3E0DA] bg-[#FBFAF8] text-[13px] text-[#686661] cursor-pointer hover:border-[#4F46E5]">
        <FileUp size={20} />
        <span>{file || 'Choose a .csv file'}</span>
        <input type="file" accept=".csv,text/csv" className="sr-only" onChange={(e) => read(e.target.files?.[0])} />
      </label>
      {result?.error && <p role="alert" className="mt-3 text-[12.5px] text-[#B91C1C]">{result.error}</p>}
      {result && !result.error && (
        <div className="mt-3 text-[13px]">
          <p><b>{fresh.length}</b> new {fresh.length === 1 ? 'lead' : 'leads'} ready{dupes ? `, ${dupes} already in the CRM` : ''}{result.skipped ? `, ${result.skipped} rows without a company` : ''}.</p>
          {fresh.length > 0 && (
            <ul className="mt-2 max-h-40 overflow-y-auto divide-y divide-[#F3F1ED] rounded-xl border border-[#ECEAE6]">
              {fresh.slice(0, 50).map((l, i) => (
                <li key={i} className="px-3 py-2"><span className="font-medium">{l.company}</span><span className="text-[#6B6862]"> · {[l.contact.name, l.city].filter(Boolean).join(' · ')}</span></li>
              ))}
            </ul>
          )}
        </div>
      )}
    </Dialog>
  )
}
