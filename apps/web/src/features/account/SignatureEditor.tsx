import { useRef, useState } from 'react'
import { ImagePlus, Link2, Plus, Trash2 } from 'lucide-react'
import { MAX_SIGNATURE_IMAGE_BYTES, fileSize, isUrl, normalizeUrl, signatureText } from '@shared/mail'
import type { AccountSettings } from '@shared/recruitment'
import type { SignatureImage, SignatureLink } from '@shared/types'
import { useRecruitment } from '../../state/recruitment'
import { useToast } from '../../components/Toast'
import { Button } from '../../components/ui'
import { TextArea } from '../../components/TextArea'
import { LinkifiedText, SignatureImages } from '../../components/RichText'
import { newId } from '../../lib/id'
import { LIMITS } from '@shared/limits'

type Sig = Pick<AccountSettings, 'signature' | 'signatureLinks' | 'signatureImages'>

const input = 'h-9 px-3 rounded-lg border border-[#E3E0DA] bg-white text-[13px] outline-none focus:border-[#4F46E5] min-w-0'

/**
 * Email signature: text, links and pictures (a logo or a photo). Pictures are
 * kept as data until the server stores them in CRM storage and puts them
 * inline in sent emails.
 */
export function SignatureEditor() {
  const { state, dispatch } = useRecruitment()
  const toast = useToast()
  const saved: Sig = { signature: state.account.signature, signatureLinks: state.account.signatureLinks, signatureImages: state.account.signatureImages }
  const [sig, setSig] = useState<Sig>(saved)
  const [error, setError] = useState('')
  const file = useRef<HTMLInputElement>(null)
  const changed = JSON.stringify(sig) !== JSON.stringify(saved)

  const setLinks = (links: SignatureLink[]) => setSig((s) => ({ ...s, signatureLinks: links }))
  const setImages = (images: SignatureImage[]) => setSig({ ...sig, signatureImages: images })

  function addFiles(files: FileList | null) {
    setError('')
    for (const f of Array.from(files ?? [])) {
      if (!/^image\/(png|jpe?g|gif|webp)$/.test(f.type)) { setError(`${f.name} isn't a picture. Use PNG, JPG, GIF or WebP.`); continue }
      if (f.size > MAX_SIGNATURE_IMAGE_BYTES) { setError(`${f.name} is ${fileSize(f.size)}. Pictures must be under 1 MB.`); continue }
      const reader = new FileReader()
      reader.onload = () => setSig((s) => ({ ...s, signatureImages: [...s.signatureImages, { id: newId('img'), name: f.name, src: String(reader.result), height: 48 }] }))
      reader.readAsDataURL(f)
    }
    if (file.current) file.current.value = ''
  }

  function save() {
    const clean: Sig = {
      signature: sig.signature,
      signatureLinks: sig.signatureLinks.filter((l) => l.url.trim()).map((l) => ({ label: l.label.trim(), url: normalizeUrl(l.url) })),
      signatureImages: sig.signatureImages.map((i) => ({ ...i, href: i.href?.trim() ? normalizeUrl(i.href) : undefined })),
    }
    setSig(clean)
    dispatch({ type: 'updateAccount', changes: clean })
    toast('Signature saved')
  }

  const badLink = sig.signatureLinks.find((l) => l.url.trim() && !isUrl(l.url) && !l.url.includes('@'))

  return (
    <div className="px-5 pb-5 space-y-5">
      <div>
        <p className="text-[12.5px] text-[#686661] mb-2">Added to new emails, replies and forwards. Web addresses you type or paste become links.</p>
        <TextArea value={sig.signature} onChange={(e) => setSig({ ...sig, signature: e.target.value })} rows={4} aria-label="Email signature" />
      </div>

      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="text-[12.5px] font-semibold flex items-center gap-1.5"><Link2 size={14} /> Links</span>
          <button type="button" onClick={() => setLinks([...sig.signatureLinks, { label: '', url: '' }])} className="text-[12.5px] font-semibold text-[#4F46E5] flex items-center gap-1"><Plus size={13} /> Add link</button>
        </div>
        {sig.signatureLinks.length === 0 && <p className="text-[12px] text-[#8A877F]">For example your LinkedIn profile, the company website or a booking page.</p>}
        <ul className="space-y-2">
          {sig.signatureLinks.map((l, i) => (
            <li key={i} className="flex gap-2">
              <input value={l.label} maxLength={LIMITS.short} onChange={(e) => { const v = e.target.value; setSig((s) => ({ ...s, signatureLinks: s.signatureLinks.map((x, j) => j === i ? { ...x, label: v } : x) })) }}
                placeholder="Label, e.g. LinkedIn" aria-label={`Link ${i + 1} label`} className={`${input} w-40`} />
              <input value={l.url} maxLength={LIMITS.url} onChange={(e) => { const v = e.target.value; setSig((s) => ({ ...s, signatureLinks: s.signatureLinks.map((x, j) => j === i ? { ...x, url: v } : x) })) }}
                onPaste={(e) => {
                  // A pasted LinkedIn address labels itself. The address itself goes in through onChange.
                  if (/linkedin\.com/i.test(e.clipboardData.getData('text'))) {
                    setSig((s) => ({ ...s, signatureLinks: s.signatureLinks.map((x, j) => (j === i && !x.label.trim() ? { ...x, label: 'LinkedIn' } : x)) }))
                  }
                }}
                placeholder="Paste a web address" aria-label={`Link ${i + 1} address`} className={`${input} flex-1`} />
              <button type="button" onClick={() => setLinks(sig.signatureLinks.filter((_, j) => j !== i))} aria-label={`Remove link ${i + 1}`}
                className="w-9 h-9 grid place-items-center rounded-lg text-[#8A877F] hover:bg-[#F1EFEB]"><Trash2 size={14} /></button>
            </li>
          ))}
        </ul>
        {badLink && <p className="mt-1.5 text-[12px] text-[#B45309]">“{badLink.url}” doesn't look like a web address.</p>}
      </div>

      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="text-[12.5px] font-semibold flex items-center gap-1.5"><ImagePlus size={14} /> Pictures</span>
          <button type="button" onClick={() => file.current?.click()} className="text-[12.5px] font-semibold text-[#4F46E5] flex items-center gap-1"><Plus size={13} /> Upload picture</button>
          <input ref={file} type="file" accept="image/png,image/jpeg,image/gif,image/webp" multiple hidden onChange={(e) => addFiles(e.target.files)} aria-label="Upload a signature picture" />
        </div>
        {sig.signatureImages.length === 0 && <p className="text-[12px] text-[#8A877F]">A company logo, your photo or a badge. PNG, JPG, GIF or WebP, under 1 MB.</p>}
        {error && <p role="alert" className="text-[12px] text-[#B91C1C] mb-2">{error}</p>}
        <ul className="space-y-2">
          {sig.signatureImages.map((img) => (
            <li key={img.id} className="flex flex-wrap items-center gap-3 p-2 rounded-xl border border-[#ECEAE6]">
              <div className="w-20 h-12 grid place-items-center bg-[#FBFAF8] rounded-lg overflow-hidden"><img src={img.src} alt="" className="max-h-12 max-w-20 object-contain" /></div>
              <div className="flex-1 min-w-48 space-y-1.5">
                <div className="text-[12.5px] font-medium truncate">{img.name}</div>
                <label className="flex items-center gap-2 text-[11.5px] text-[#686661]">
                  Size
                  <input type="range" min={24} max={120} step={4} value={img.height} aria-label={`${img.name} size`}
                    onChange={(e) => setImages(sig.signatureImages.map((x) => x.id === img.id ? { ...x, height: Number(e.target.value) } : x))} className="flex-1 accent-[#4F46E5]" />
                  <span className="tabular-nums w-10">{img.height}px</span>
                </label>
                <input value={img.href ?? ''} maxLength={LIMITS.url} onChange={(e) => setImages(sig.signatureImages.map((x) => x.id === img.id ? { ...x, href: e.target.value } : x))}
                  placeholder="Link when clicked (optional)" aria-label={`${img.name} link`} className={`${input} w-full h-8`} />
              </div>
              <button type="button" onClick={() => setImages(sig.signatureImages.filter((x) => x.id !== img.id))} aria-label={`Remove ${img.name}`}
                className="w-9 h-9 grid place-items-center rounded-lg text-[#8A877F] hover:bg-[#F1EFEB]"><Trash2 size={14} /></button>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <div className="text-[12.5px] font-semibold mb-2">Preview</div>
        <div className="rounded-xl border border-[#ECEAE6] bg-[#FBFAF8] p-4 space-y-3">
          <LinkifiedText text={signatureText({ text: sig.signature, links: sig.signatureLinks.map((l) => ({ ...l, url: l.url && normalizeUrl(l.url) })), images: [] }) || 'No signature'}
            className="text-[13px] leading-relaxed text-[#3D3B37]" />
          <SignatureImages images={sig.signatureImages} />
        </div>
      </div>

      <div className="flex gap-2">
        <Button variant="primary" disabled={!changed} onClick={save}>Save signature</Button>
        {changed && <Button onClick={() => { setSig(saved); setError('') }}>Undo changes</Button>}
      </div>
    </div>
  )
}
