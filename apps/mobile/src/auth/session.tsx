import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { Platform } from 'react-native'
import { useRouter, useSegments } from 'expo-router'
import * as SecureStore from 'expo-secure-store'
import { DIRECTORY, type DirectoryUser } from '@shared/auth'

// Stand-in for the Microsoft 365 (MSAL) session. The signed-in account is kept
// in the phone's secure storage (Keychain / Keystore). Once the app
// registration is connected, the Microsoft token is stored here instead and
// the server checks it and the CRM's user list on every request.
const KEY = 'talentone.session'

const store = {
  get: async () => (Platform.OS === 'web' ? globalThis.localStorage?.getItem(KEY) ?? null : SecureStore.getItemAsync(KEY)),
  set: async (v: string) => (Platform.OS === 'web' ? globalThis.localStorage?.setItem(KEY, v) : SecureStore.setItemAsync(KEY, v)),
  clear: async () => (Platform.OS === 'web' ? globalThis.localStorage?.removeItem(KEY) : SecureStore.deleteItemAsync(KEY)),
}

type Session = { user: DirectoryUser | null; ready: boolean; signIn: (u: DirectoryUser) => void; signOut: () => void }

const SessionContext = createContext<Session>({ user: null, ready: false, signIn: () => {}, signOut: () => {} })
export const useSession = () => useContext(SessionContext)

/** The signed-in person. Screens behind the sign-in gate can rely on it. */
export function useUser(): DirectoryUser {
  const { user } = useSession()
  return user ?? DIRECTORY[0]!
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<DirectoryUser | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    store.get().then((email) => {
      setUser(DIRECTORY.find((u) => u.email === email && u.active) ?? null)
      setReady(true)
    }).catch(() => setReady(true))
  }, [])

  const signIn = useCallback((u: DirectoryUser) => { setUser(u); void store.set(u.email) }, [])
  const signOut = useCallback(() => { setUser(null); void store.clear() }, [])

  return <SessionContext.Provider value={{ user, ready, signIn, signOut }}>{children}</SessionContext.Provider>
}

/** Keeps anyone who isn't signed in on the sign-in screen. */
export function SignInGate() {
  const { user, ready } = useSession()
  const segments = useSegments()
  const router = useRouter()
  useEffect(() => {
    if (!ready) return
    const onSignIn = segments[0] === 'signin'
    if (!user && !onSignIn) router.replace('/signin')
    else if (user && onSignIn) router.replace('/')
  }, [user, ready, segments, router])
  return null
}
