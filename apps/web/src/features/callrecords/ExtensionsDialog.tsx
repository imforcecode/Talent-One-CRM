import { useState } from 'react'
import { Plus } from 'lucide-react'
import type { Role } from '@shared/types'
import { LIMITS, digitsOnly } from '@shared/limits'
import { departmentLabel, type Extension } from '@shared/call-records'
import { useRecruitment } from '../../state/recruitment'
import { useToast } from '../../components/Toast'
import { Dialog } from '../../components/Dialog'
import { Select, TextInput } from '../../components/form'
import { Button } from '../../components/ui'
import { useActor } from '../admin/useAdmin'

const DEPARTMENTS: Role[] = ['management', 'recruitment', 'sales', 'hr', 'it_admin']

/** Who sits on which extension. Move an extension to someone new, turn it off, or add one. */
export function ExtensionsDialog({ onClose }: { onClose: () => void }) {
  const { state, dispatch } = useRecruitment()
  const actor = useActor()
  const toast = useToast()
  const [editing, setEditing] = useState<Extension | null>(null)
  const [isNew, setIsNew] = useState(false)
  const taken = !!editing && isNew && state.extensions.some((e) => e.ext === editing.ext)
  const valid = !!editing && /^\d{2,6}$/.test(editing.ext) && editing.name.trim().length > 0 && !taken

  function save() {
    if (!editing || !valid) return
    dispatch({ type: 'extensionUpdate', ext: editing, ...actor() })
    toast(`Extension ${editing.ext} saved`)
    setEditing(null)
  }

  if (editing) {
    return (
      <Dialog title={isNew ? 'Add an extension' : `Extension ${editing.ext}`} onClose={() => setEditing(null)}
        footer={<><Button onClick={() => setEditing(null)}>Back</Button><Button variant="primary" onClick={save} disabled={!valid}>Save</Button></>}>
        <div className="grid gap-3">
          <label className="block"><span className="text-[12px] font-medium text-[#3D3B37]">Extension number</span>
            <div className="mt-1.5"><TextInput value={editing.ext} disabled={!isNew} inputMode="numeric" maxLength={6} onChange={(e) => setEditing({ ...editing, ext: digitsOnly(e.target.value, 6) })} /></div>
            {taken && <span className="block text-[12px] text-[#B91C1C] mt-1">Extension {editing.ext} is already in use.</span>}</label>
          <label className="block"><span className="text-[12px] font-medium text-[#3D3B37]">Person or line</span>
            <div className="mt-1.5"><TextInput value={editing.name} maxLength={LIMITS.name} onChange={(e) => setEditing({ ...editing, name: e.target.value, userId: undefined })} placeholder="e.g. Reception or a person's name" /></div></label>
          <label className="block"><span className="text-[12px] font-medium text-[#3D3B37]">Department</span>
            <div className="mt-1.5"><Select value={editing.department} onChange={(e) => setEditing({ ...editing, department: e.target.value as Role })} className="w-full">
              {DEPARTMENTS.map((d) => <option key={d} value={d}>{departmentLabel(d)}</option>)}
            </Select></div></label>
          <label className="block"><span className="text-[12px] font-medium text-[#3D3B37]">Label (optional)</span>
            <div className="mt-1.5"><TextInput value={editing.label ?? ''} maxLength={LIMITS.short} onChange={(e) => setEditing({ ...editing, label: e.target.value })} placeholder="e.g. Main line" /></div></label>
          <label className="flex items-center gap-2 text-[13px]"><input type="checkbox" checked={editing.active} onChange={(e) => setEditing({ ...editing, active: e.target.checked })} className="accent-[#141413]" /> In use</label>
          {!isNew && <p className="text-[12px] text-[#686661]">Past calls keep the name they were made under. New calls on {editing.ext} go to whoever is set here.</p>}
        </div>
      </Dialog>
    )
  }

  return (
    <Dialog title="Extensions" onClose={onClose}
      footer={<Button variant="primary" onClick={() => { setIsNew(true); setEditing({ ext: '', name: '', department: 'sales', active: true }) }}><Plus size={15} /> Add extension</Button>}>
      <ul className="divide-y divide-[#F3F1ED] -my-2">
        {state.extensions.map((e) => (
          <li key={e.ext}>
            <button type="button" onClick={() => { setIsNew(false); setEditing(e) }} className="w-full flex items-center gap-3 py-2.5 text-left hover:bg-[#FBFAF8] rounded-lg px-1">
              <span className="w-12 font-semibold tabular-nums">{e.ext}</span>
              <span className="flex-1 min-w-0"><span className={`block text-[13px] font-medium truncate ${e.active ? '' : 'text-[#8A877F]'}`}>{e.name}</span>
                <span className="block text-[11.5px] text-[#8A877F]">{departmentLabel(e.department)}{e.label ? ` · ${e.label}` : ''}</span></span>
              <span className={`text-[11.5px] font-semibold ${e.active ? 'text-[#0F766E]' : 'text-[#8A877F]'}`}>{e.active ? 'In use' : 'Off'}</span>
            </button>
          </li>
        ))}
      </ul>
    </Dialog>
  )
}
