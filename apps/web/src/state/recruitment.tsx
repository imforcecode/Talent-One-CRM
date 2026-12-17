import { createContext, useContext, useReducer, type Dispatch, type ReactNode } from 'react'
import { useUser } from '../auth/session'
import {
  initialStateFor, recruitmentReducer, type RecruitmentAction, type RecruitmentState,
} from '@shared/recruitment'

type Store = { state: RecruitmentState; dispatch: Dispatch<RecruitmentAction> }

const RecruitmentContext = createContext<Store | null>(null)

/** Holds the CRM's records and the signed-in person's workspace for every page. */
export function RecruitmentProvider({ children }: { children: ReactNode }) {
  const user = useUser()
  // Each person starts from their own mailbox, calendar, calls and records.
  const [state, dispatch] = useReducer(recruitmentReducer, user, initialStateFor)
  return <RecruitmentContext.Provider value={{ state, dispatch }}>{children}</RecruitmentContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useRecruitment(): Store {
  const store = useContext(RecruitmentContext)
  if (!store) throw new Error('useRecruitment must be used inside RecruitmentProvider')
  return store
}
