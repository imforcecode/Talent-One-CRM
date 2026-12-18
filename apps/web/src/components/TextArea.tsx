import type { Ref, TextareaHTMLAttributes } from 'react'
import { LIMITS } from '@shared/limits'

export function TextArea(props: TextareaHTMLAttributes<HTMLTextAreaElement> & { ref?: Ref<HTMLTextAreaElement> }) {
  return (
    <textarea maxLength={LIMITS.message} {...props}
      className={`w-full rounded-xl border border-[#E3E0DA] bg-white p-3 text-[13px] leading-relaxed outline-none focus:border-[#4F46E5] ${props.className ?? ''}`} />
  )
}
