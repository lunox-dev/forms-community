"use client"

import type React from "react"

import { signIn, useSession } from "next-auth/react"
import { useState, useEffect } from "react"
import { Mail, Lock, ArrowRight, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import axios from "axios"
import { useRouter } from "next/navigation"

export default function SignIn() {
  const router = useRouter()
  const { data: session, status } = useSession()

  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const [accountStatus, setAccountStatus] = useState<string | null>(null)
  const [message, setMessage] = useState("")

  // Redirect if already authenticated
  useEffect(() => {
    if (status === "authenticated" && session) {
      router.push("/")
    }
  }, [session, status, router])

  // Step 1: User submits email. We check the account status.
  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setIsLoading(true)
    try {
      const res = await axios.post("/api/auth/check-account", { email })
      const data = res.data
      setAccountStatus(data.accountStatus)
      setMessage(data.message)
    } catch (err) {
      setError("Failed to check account. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  // Step 2: If the account is set up to use password login, prompt for password.
  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setIsLoading(true)
    try {
      const result = await signIn("credentials", {
        email,
        password,
        redirect: false,
      })

      if (result?.error) {
        setError(result.error || "Invalid credentials")
        setIsLoading(false)
      } else if (result?.ok) {
        // Force a session refresh
        router.refresh()
        router.push("/")
      }
    } catch (err) {
      setError("Failed to sign in with password.")
      setIsLoading(false)
    }
  }

  // Google sign in action.
  const handleGoogleSignIn = () => {
    setIsLoading(true)
    signIn("google", { callbackUrl: "/" })
  }

  // Allow the user to change their email if needed.
  const handleChangeEmail = () => {
    setAccountStatus(null)
    setMessage("")
    setPassword("")
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl font-bold">Sign In / Sign Up</CardTitle>
          <CardDescription>
            {accountStatus ? "Continue with your account" : "Enter your email to get started"}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {error && <div className="text-sm text-destructive">{error}</div>}

          {/* Step 1: Email Input */}
          {!accountStatus && (
            <form onSubmit={handleEmailSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="name@lunox.dev"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-10"
                    required
                  />
                </div>
              </div>
              <Button type="submit" className="w-full bg-primary hover:bg-primary/90" disabled={isLoading}>
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Checking...
                  </>
                ) : (
                  <>
                    Continue
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </>
                )}
              </Button>
            </form>
          )}

          {/* Step 2a: For accounts with password-based login */}
          {accountStatus === "valid" && (
            <>
              <div className="text-sm text-muted-foreground">{message}</div>
              <form onSubmit={handlePasswordSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="password"
                      type="password"
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="pl-10"
                      required
                      autoComplete="current-password"
                    />
                  </div>
                </div>
                <Button type="submit" className="w-full bg-primary hover:bg-primary/90" disabled={isLoading}>
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Signing in...
                    </>
                  ) : (
                    "Sign in"
                  )}
                </Button>
              </form>
              <Button variant="link" className="text-sm" onClick={handleChangeEmail}>
                Change Email
              </Button>
            </>
          )}

          {/* Step 2b: For incomplete accounts */}
          {accountStatus === "incomplete" && (
            <>
              <div className="text-sm text-muted-foreground">{message}</div>
              <Button variant="link" className="text-sm" onClick={handleChangeEmail}>
                Use a different email
              </Button>
            </>
          )}

          {/* Step 2c: For accounts flagged for Google authentication */}
          {accountStatus === "google" && (
            <>
              <div className="text-sm text-muted-foreground">{message}</div>
              <Button
                variant="outline"
                type="button"
                className="w-full"
                onClick={handleGoogleSignIn}
                disabled={isLoading}
              >
                {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "Sign in with Google"}
              </Button>
              <Button variant="link" className="text-sm" onClick={handleChangeEmail}>
                Use a different email
              </Button>
            </>
          )}

          {/* Always show the Google sign in option as an alternative */}
          {!accountStatus && (
            <>
              <div className="text-center text-sm text-muted-foreground">Or</div>
              <div className="flex justify-center">
                <Button variant="outline" type="button" onClick={handleGoogleSignIn} disabled={isLoading}>
                  {isLoading ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      <svg className="mr-2 h-5 w-5" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                        <path
                          d="M21.35 11.1H12v2.8h5.35c-.25 1.4-1.4 4.1-5.35 4.1-3.22 0-5.85-2.68-5.85-5.98s2.63-5.98 5.85-5.98c1.83 0 3.05.78 3.75 1.45l2.57-2.47C16.37 4.45 14.28 3.5 12 3.5 6.48 3.5 2 7.98 2 13.5S6.48 23.5 12 23.5c6.08 0 10.1-4.27 10.1-10.3 0-.69-.08-1.22-.15-1.9z"
                          fill="#4285F4"
                        />
                      </svg>
                      Sign in with Google
                    </>
                  )}
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

