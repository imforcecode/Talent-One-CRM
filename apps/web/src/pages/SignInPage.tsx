import { useEffect, useState, type FormEvent } from 'react'
import { Navigate, useNavigate, useSearchParams } from 'react-router'
import { ArrowLeft, Loader2, Lock, ShieldCheck, Smartphone } from 'lucide-react'
import { SIGN_IN_FINE_PRINT, approvalNumber, checkWorkAccount, safeNext, signInWait, type DirectoryUser } from '@shared/auth'
import { useSession } from '../auth/session'
import { Logo } from '../components/Sidebar'
import { LIMITS } from '@shared/limits'

type Step = { kind: 'email' } | { kind: 'microsoft'; user: DirectoryUser } | { kind: 'approve'; user: DirectoryUser }

/**
 * Sign-in for the web and desktop apps. There is no sign-up: the person signs
 * in with their Microsoft 365 work account, approves it in Microsoft
 * Authenticator, and only gets in if IT admin has added them to the CRM.
 */
export function SignInPage() {
  const { user, signIn } = useSession()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const next = safeNext(params.get('next'))
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [step, setStep] = useState<Step>({ kind: 'email' })
  const [failures, setFailures] = useState<number[]>([])

  // Stand-in for Microsoft's sign-in window: a short pause, then two-step approval.
  useEffect(() => {
    if (step.kind !== 'microsoft') return
    const t = window.setTimeout(() => setStep({ kind: 'approve', user: step.user }), 1200)
    return () => window.clearTimeout(t)
  }, [step])

  if (user) return <Navigate to={next} replace />

  function submit(e: FormEvent) {
    e.preventDefault()
    const wait = signInWait(failures, Date.now())
    if (wait > 0) { setError(`Too many tries. Wait ${wait} seconds and try again.`); return }
    const check = checkWorkAccount(email)
    if (!check.ok) { setFailures((f) => [...f, Date.now()]); setError(check.message); return }
    setError('')
    setStep({ kind: 'microsoft', user: check.user })
  }

  function approved(u: DirectoryUser) {
    signIn(u)
    navigate(next, { replace: true })
  }

  return (
    <div className="min-h-dvh bg-[#F9F8F6] flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-100">
        <div className="flex justify-center mb-8"><Logo /></div>
        <div className="bg-white rounded-2xl border border-[#ECEAE6] shadow-[0_1px_2px_rgba(20,20,19,0.04)] p-7">
          {step.kind === 'email' && (
            <form onSubmit={submit} noValidate>
              <h1 className="text-[20px] font-semibold tracking-tight">Sign in</h1>
              <p className="mt-1 text-[13px] text-[#686661]">Use your Talent One work account.</p>
              <label htmlFor="email" className="block mt-6 text-[12px] font-semibold text-[#3D3B37]">Work email</label>
              <input id="email" type="email" autoComplete="username" autoFocus value={email} maxLength={LIMITS.email}
                onChange={(e) => { setEmail(e.target.value); setError('') }} placeholder="name@talentone.example"
                aria-invalid={!!error} aria-describedby={error ? 'email-error' : undefined}
                className={`mt-1.5 w-full h-11 px-3 rounded-xl border bg-white text-[14px] outline-none focus:ring-2 focus:ring-[#141413]/10 ${error ? 'border-[#DC2626]' : 'border-[#E3E0DA] focus:border-[#141413]'}`} />
              {error && <p id="email-error" role="alert" className="mt-2 text-[12.5px] text-[#B91C1C]">{error}</p>}
              <button type="submit" className="mt-5 w-full h-11 rounded-xl bg-[#141413] text-white text-[14px] font-semibold flex items-center justify-center gap-2.5 hover:bg-[#2A2A28]">
                <MicrosoftMark /> Sign in with Microsoft
              </button>
            </form>
          )}

          {step.kind === 'microsoft' && (
            <div className="py-6 flex flex-col items-center text-center" role="status">
              <Loader2 size={28} className="animate-spin text-[#686661]" />
              <p className="mt-4 text-[14px] font-semibold">Checking with Microsoft…</p>
              <p className="mt-1 text-[12.5px] text-[#686661]">{step.user.email}</p>
            </div>
          )}

          {step.kind === 'approve' && (
            <div className="text-center">
              <button type="button" onClick={() => setStep({ kind: 'email' })} className="flex items-center gap-1 text-[12.5px] text-[#686661] hover:text-[#141413]">
                <ArrowLeft size={14} /> Use another account
              </button>
              <span className="mt-4 mx-auto w-12 h-12 rounded-full bg-[#EEF4FF] text-[#1D4ED8] grid place-items-center"><Smartphone size={22} /></span>
              <h1 className="mt-3 text-[18px] font-semibold">Approve sign-in</h1>
              <p className="mt-1 text-[13px] text-[#686661]">Open Microsoft Authenticator on your phone and enter this number.</p>
              <div className="mt-4 text-[44px] font-bold tabular-nums tracking-wider" aria-label={`Number ${approvalNumber(step.user.email)}`}>{approvalNumber(step.user.email)}</div>
              <p className="text-[12px] text-[#8A877F]">{step.user.email}</p>
              <button type="button" onClick={() => approved(step.user)}
                className="mt-5 w-full h-11 rounded-xl bg-[#141413] text-white text-[14px] font-semibold hover:bg-[#2A2A28]">
                I've approved it
              </button>
              <p className="mt-2 text-[11px] text-[#9C9991]">Demo: Microsoft's approval is simulated until the company's Microsoft 365 is connected.</p>
            </div>
          )}
        </div>

        <div className="mt-5 flex gap-2 text-[11.5px] leading-relaxed text-[#8A877F]">
          <Lock size={13} className="shrink-0 mt-0.5" />
          <p>{SIGN_IN_FINE_PRINT}</p>
        </div>
        <p className="mt-2 flex items-center gap-1.5 text-[11.5px] text-[#8A877F]"><ShieldCheck size={13} /> Personal information is handled under POPIA.</p>
      </div>
    </div>
  )
}

/** Microsoft's four-square mark, as Microsoft's sign-in button guidelines ask. */
function MicrosoftMark() {
  return (
    <svg width="16" height="16" viewBox="0 0 21 21" aria-hidden>
      <rect x="1" y="1" width="9" height="9" fill="#F25022" />
      <rect x="11" y="1" width="9" height="9" fill="#7FBA00" />
      <rect x="1" y="11" width="9" height="9" fill="#00A4EF" />
      <rect x="11" y="11" width="9" height="9" fill="#FFB900" />
    </svg>
  )
}
