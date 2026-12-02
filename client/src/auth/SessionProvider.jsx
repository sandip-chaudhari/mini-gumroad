import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { creatorApi, publicApi } from '../api/client.js'

// Holds who is signed in. The token lives in localStorage under "access_token".
const SessionContext = createContext(null)
const TOKEN_KEY = 'access_token'

export function SessionProvider({ children }) {
  const [accessToken, setAccessToken] = useState(() => localStorage.getItem(TOKEN_KEY))
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  const saveSession = (data) => {
    localStorage.setItem(TOKEN_KEY, data.access_token)
    setAccessToken(data.access_token)
    setUser(data.user)
  }

  // Logging out only forgets the token. There is no logout endpoint.
  const signOut = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY)
    setAccessToken(null)
    setUser(null)
  }, [])

  // On first load, restore the session from a saved token.
  useEffect(() => {
    const saved = localStorage.getItem(TOKEN_KEY)
    if (!saved) {
      setLoading(false)
      return
    }
    publicApi
      .me(saved)
      .then((data) => setUser(data.user))
      .catch((err) => {
        if (err.status === 401) signOut()
      })
      .finally(() => setLoading(false))
  }, [signOut])

  const signIn = async (email, password) => saveSession(await publicApi.login(email, password))
  const signUp = async (name, email, password) =>
    saveSession(await publicApi.signup(name, email, password))

  const api = useMemo(() => creatorApi(accessToken, signOut), [accessToken, signOut])

  const value = {
    session: user ? { accessToken, user } : null,
    user,
    accessToken,
    loading,
    signIn,
    signUp,
    signOut,
    api,
  }
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}

export function useSession() {
  return useContext(SessionContext)
}

// Creator API functions, already bound to the current token.
export function useApi() {
  return useContext(SessionContext).api
}
