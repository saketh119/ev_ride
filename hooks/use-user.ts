"use client"

import { useCallback, useEffect, useState } from "react"

export type User = {
  email: string
  name?: string
}

const KEY = "evride_user"

export function useUser() {
  const [user, setUser] = useState<User | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY)
      if (raw) setUser(JSON.parse(raw))
    } catch {
      // ignore
    } finally {
      setReady(true)
    }
  }, [])

  const login = useCallback((u: User) => {
    setUser(u)
    try {
      localStorage.setItem(KEY, JSON.stringify(u))
    } catch {
      // ignore
    }
  }, [])

  const logout = useCallback(() => {
    setUser(null)
    try {
      localStorage.removeItem(KEY)
    } catch {
      // ignore
    }
  }, [])

  return { user, ready, login, logout }
}
