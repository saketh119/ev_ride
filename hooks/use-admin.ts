"use client"

import { useEffect, useState, useCallback } from "react"

const KEY = "evride_admin"

export function useAdmin() {
  const [isAdmin, setIsAdmin] = useState(false)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY)
      setIsAdmin(raw === "true")
    } catch {}
    setReady(true)
  }, [])

  const login = useCallback((password: string) => {
    // Demo-only: simple client-side password check
    const ok = password.trim() === "admin123"
    if (ok) {
      try {
        localStorage.setItem(KEY, "true")
      } catch {}
      setIsAdmin(true)
    }
    return ok
  }, [])

  const logout = useCallback(() => {
    try {
      localStorage.removeItem(KEY)
    } catch {}
    setIsAdmin(false)
  }, [])

  return { isAdmin, ready, login, logout }
}
