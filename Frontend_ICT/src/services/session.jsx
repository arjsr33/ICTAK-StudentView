import { createContext, useContext, useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { api } from './api'
import { updates } from './academic'

const Session = createContext(null)
export const isReviewer = (user) => ['teacher', 'staff'].includes(user?.role)
export const roleName = (user) => ({ teacher: 'Teacher', staff: 'Admin', student: 'Student' })[user?.role]
export const useSession = () => useContext(Session)

export function useResource(path, refreshOn) {
  const [state, set] = useState({})
  const [version, setVersion] = useState(0)
  useEffect(() => {
    if (!path) {
      set({})
      return
    }
    const controller = new AbortController()
    api(path, 'GET', undefined, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) set({ path, version, data })
      })
      .catch((error) => {
        if (!controller.signal.aborted) set({ path, version, error })
      })
    return () => controller.abort()
  }, [path, version, refreshOn])
  const loading = !!path && (path !== state.path || version !== state.version)
  return {
    data: path === state.path ? state.data : null,
    loading,
    error: !loading && state.error,
    reload: () => setVersion((n) => n + 1),
  }
}

export function SessionProvider({ children }) {
  const [user, setUser] = useState(undefined)
  const [failure, setFailure] = useState('')
  const [attempt, retry] = useState(0)
  const { key } = useLocation()
  const portal = useResource(user?.role === 'student' ? '/students/me' : null, key)
  useEffect(() => {
    const controller = new AbortController()
    setFailure('')
    api('/auth/session', 'GET', undefined, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setUser(data)
      })
      .catch((error) => {
        if (controller.signal.aborted) return
        if (error.status !== 401) setFailure(error.message)
        setUser(null)
      })
    function expire() {
      setUser(null)
    }
    function sync(event) {
      if (event.key === 'sessionChanged') location.reload()
    }
    window.addEventListener('session-expired', expire)
    window.addEventListener('storage', sync)
    return () => {
      controller.abort()
      window.removeEventListener('session-expired', expire)
      window.removeEventListener('storage', sync)
    }
  }, [attempt])
  function changeUser(next) {
    setUser(next)
    setFailure('')
    localStorage.setItem('sessionChanged', String(Date.now()))
  }
  const notifications = updates(portal.data)
  const unread = notifications.filter(
    (n) => !user?.lastSeenUpdates || new Date(n.at) > new Date(user.lastSeenUpdates)
  ).length
  return (
    <Session.Provider
      value={{
        user,
        setUser,
        changeUser,
        portal,
        notifications,
        unread,
        failure,
        retry: () => {
          setUser(undefined)
          retry((n) => n + 1)
        },
      }}
    >
      {children}
    </Session.Provider>
  )
}
