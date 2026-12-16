import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import { DIRECTORY, type DirectoryUser } from '@shared/auth'

// Stand-in for the Microsoft 365 (MSAL) session. Once the app registration is
// connected, the token cache replaces localStorage here and the server checks
// the token and the CRM's user list on every request.
const KEY = 'talentone.session'

type Session = { user: DirectoryUser | null; signIn: (user: DirectoryUser) => void; signOut: () => void }

const SessionContext = createContext<Session | null>(null)

function storedUser(): DirectoryUser | null {
  const email = localStorage.getItem(KEY)
  return DIRECTORY.find((u) => u.email === email && u.active) ?? null
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState(storedUser)
  const signIn = useCallback((u: DirectoryUser) => { localStorage.setItem(KEY, u.email); setUser(u) }, [])
  const signOut = useCallback(() => { localStorage.removeItem(KEY); setUser(null) }, [])
  return <SessionContext.Provider value={{ user, signIn, signOut }}>{children}</SessionContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useSession(): Session {
  const s = useContext(SessionContext)
  if (!s) throw new Error('useSession must be used inside SessionProvider')
  return s
}

/** The signed-in person. Only call inside pages behind RequireAuth. */
// eslint-disable-next-line react-refresh/only-export-components
export function useUser(): DirectoryUser {
  const { user } = useSession()
  if (!user) throw new Error('No signed-in user')
  return user
}

/** Sends anyone who isn't signed in to the sign-in page, then back. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { user } = useSession()
  const location = useLocation()
  if (!user) return <Navigate to={`/signin?next=${encodeURIComponent(location.pathname + location.search)}`} replace />
  return children
}
