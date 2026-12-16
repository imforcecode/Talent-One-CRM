import { createContext, useContext, useReducer, type Dispatch, type ReactNode } from 'react'
import {
  initialRecruitmentState, recruitmentReducer, type RecruitmentAction, type RecruitmentState,
} from '@shared/recruitment'

type Store = { state: RecruitmentState; dispatch: Dispatch<RecruitmentAction> }

const RecruitmentContext = createContext<Store | null>(null)

/** Holds candidates, jobs and applications for every recruitment page. */
export function RecruitmentProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(recruitmentReducer, initialRecruitmentState)
  return <RecruitmentContext.Provider value={{ state, dispatch }}>{children}</RecruitmentContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useRecruitment(): Store {
  const store = useContext(RecruitmentContext)
  if (!store) throw new Error('useRecruitment must be used inside RecruitmentProvider')
  return store
}
