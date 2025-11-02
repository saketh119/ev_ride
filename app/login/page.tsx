"use client"

import { useRouter } from "next/navigation"
import HeaderNav from "@/components/header-nav"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { useUser } from "@/hooks/use-user"
import { useEffect, useState } from "react"

export default function Page() {
  const { user, login, ready } = useUser()
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [name, setName] = useState("")

  useEffect(() => {
    if (ready && user) {
      router.replace("/")
    }
  }, [ready, user, router])

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!email || !email.includes("@")) return
    login({ email, name })
    router.push("/")
  }

  return (
    <div className="flex min-h-[100dvh] flex-col">
      <HeaderNav />
      <main className="container mx-auto flex flex-1 items-center justify-center px-4 py-10">
        <Card className="mx-auto w-full max-w-md">
          <CardHeader>
            <CardTitle>Login</CardTitle>
            <CardDescription>Use your campus email to continue and book rides</CardDescription>
          </CardHeader>
          <CardContent>
            <form className="grid gap-4" onSubmit={onSubmit}>
              <div className="grid gap-2">
                <Label htmlFor="name">Name</Label>
                <Input
                  id="name"
                  placeholder="Your name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="email">Campus Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="you@university.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <Button type="submit" className="mt-2">Continue</Button>
            </form>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
