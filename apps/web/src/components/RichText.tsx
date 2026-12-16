import { X } from 'lucide-react'
import { linkify } from '@shared/mail'
import type { SignatureImage } from '@shared/types'

/** Plain text with web addresses and emails turned into links. */
export function LinkifiedText({ text, className = '' }: { text: string; className?: string }) {
  return (
    <p className={`whitespace-pre-line ${className}`}>
      {linkify(text).map((part, i) => part.href
        ? <a key={i} href={part.href} target="_blank" rel="noopener noreferrer" className="text-[#4F46E5] underline underline-offset-2 break-all">{part.text}</a>
        : <span key={i}>{part.text}</span>)}
    </p>
  )
}

/** Signature pictures, each linked if it has an address. */
export function SignatureImages({ images, onRemove }: { images: SignatureImage[]; onRemove?: (id: string) => void }) {
  if (!images.length) return null
  return (
    <div className="flex flex-wrap items-end gap-3">
      {images.map((img) => {
        const pic = <img src={img.src} alt={img.name} style={{ height: img.height }} className="max-w-full object-contain" />
        return (
          <div key={img.id} className="relative group">
            {img.href ? <a href={img.href} target="_blank" rel="noopener noreferrer" title={img.href}>{pic}</a> : pic}
            {onRemove && (
              <button type="button" onClick={() => onRemove(img.id)} aria-label={`Remove ${img.name} from this email`}
                className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-[#141413] text-white grid place-items-center"><X size={11} /></button>
            )}
          </div>
        )
      })}
    </div>
  )
}
