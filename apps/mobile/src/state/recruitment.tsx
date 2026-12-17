import { createContext, useContext, useReducer, type Dispatch, type ReactNode } from 'react'
import { DIRECTORY, type DirectoryUser } from '@shared/auth'
import {
  initialStateFor, recruitmentReducer, type RecruitmentAction, type RecruitmentState,
} from '@shared/recruitment'
import { useSession } from '../auth/session'

type Store = { state: RecruitmentState; dispatch: Dispatch<RecruitmentAction> }

const RecruitmentContext = createContext<Store | null>(null)

/** Holds the CRM's records and the signed-in person's workspace for every screen. */
export function RecruitmentProvider({ children }: { children: ReactNode }) {
  const { user } = useSession()
  const who = user ?? DIRECTORY[0]!
  // A new person signing in starts from their own mailbox, calendar, calls and records.
  return <Store key={who.email} user={who}>{children}</Store>
}

function Store({ user, children }: { user: DirectoryUser; children: ReactNode }) {
  const [state, dispatch] = useReducer(recruitmentReducer, user, initialStateFor)
  return <RecruitmentContext.Provider value={{ state, dispatch }}>{children}</RecruitmentContext.Provider>
}

export function useRecruitment(): Store {
  const store = useContext(RecruitmentContext)
  if (!store) throw new Error('useRecruitment must be used inside RecruitmentProvider')
  return store
}
