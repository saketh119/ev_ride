"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { Car, LogIn, LogOut } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { useUser } from "@/hooks/use-user"

type HeaderNavProps = {
  className?: string
}

export default function HeaderNav({ className = "" }: HeaderNavProps) {
  const pathname = usePathname()
  const { user, logout } = useUser()
  const router = useRouter()

  return (
    <header className={cn("w-full border-b bg-background/80 backdrop-blur", className)}>
      <div className="container mx-auto flex h-14 items-center px-4">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <Car className="h-5 w-5" />
          <span>Uni EV Ride</span>
        </Link>
        <nav className="ml-6 flex items-center gap-4 text-sm">
          <Link href="/" className={cn("hover:underline underline-offset-4", pathname === "/" && "font-semibold")}>
            Home
          </Link>
          <Link
            href="/about"
            className={cn("hover:underline underline-offset-4", pathname === "/about" && "font-semibold")}
          >
            About
          </Link>
          <Link
            href="/admin"
            className={cn("hover:underline underline-offset-4", pathname === "/admin" && "font-semibold")}
          >
            Admin
          </Link>
        </nav>
        <div className="ml-auto flex items-center gap-3">
          {user ? (
            <>
              <div className="hidden sm:block text-sm text-muted-foreground">{user.name ? user.name : user.email}</div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  logout()
                  router.push("/")
                }}
              >
                <LogOut className="mr-2 h-4 w-4" />
                Logout
              </Button>
            </>
          ) : (
            <Button asChild size="sm">
              <Link href="/login">
                <LogIn className="mr-2 h-4 w-4" />
                Login
              </Link>
            </Button>
          )}
        </div>
      </div>
    </header>
  )
}
