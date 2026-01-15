"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Search, Moon, Sun } from "lucide-react"
import UserDropdown from "@/components/common/NavBar/UserDropdown"
import type { UserSession } from "@/app/forms/page"
import { useTheme } from "next-themes"

interface FormsHeaderProps {
  searchQuery: string
  setSearchQuery: (query: string) => void
  userSession: UserSession | null
  sessionLoading: boolean
}

export default function FormsHeader({ searchQuery, setSearchQuery, userSession, sessionLoading }: FormsHeaderProps) {
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  // Ensure theme component is only rendered after mounting to avoid hydration mismatch
  useEffect(() => {
    setMounted(true)
  }, [])

  return (
    <header className="border-b sticky top-0 z-10 bg-background">
      <div className="container flex h-16 items-center justify-between">
        <div className="flex items-center gap-4 lg:gap-6">
          <Link href="/" className="font-semibold text-lg">
            FormBuilder
          </Link>

          <div className="relative w-full max-w-sm">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search forms..."
              className="pl-10"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        <div className="flex items-center gap-4">
          {mounted && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              aria-label="Toggle theme"
            >
              {theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </Button>
          )}

          {sessionLoading ? (
            <Skeleton className="h-9 w-9 rounded-full" />
          ) : userSession?.user ? (
            <UserDropdown
              user={userSession.user}
              signOutPath="/api/auth/signout"
              size="icon"
              className="h-9 w-9"
              showEmail={true}
            />
          ) : (
            <Button variant="outline" size="sm" asChild>
              <Link href="/api/auth/signin">Sign in</Link>
            </Button>
          )}
        </div>
      </div>
    </header>
  )
}

