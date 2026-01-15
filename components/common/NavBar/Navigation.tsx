"use client"

import { signIn, signOut, useSession } from "next-auth/react"
import Link from "next/link"
import Image from "next/image"
import {
  Menu,
  Moon,
  Sun,
  ChevronDown,
  LayoutDashboard,
  FileText,
  User,
  Settings,
  LogOut,
  Sparkles,
  Zap,
} from "lucide-react"
import { useTheme } from "next-themes"
import { useState, useEffect } from "react"

import { Button } from "@/components/ui/button"
import UserDropdown from "@/components/common/NavBar/UserDropdown"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuGroup,
} from "@/components/ui/dropdown-menu"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger, SheetClose } from "@/components/ui/sheet"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar"

export default function Navigation() {
  const { data: session, status } = useSession()
  const { theme, setTheme, resolvedTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  const featureItems = [
    { name: "Easy to Use", icon: Sparkles, description: "Intuitive form builder" },
    { name: "API Integration", icon: Zap, description: "Connect with any service" },
    { name: "Webhook Integration", icon: Zap, description: "Real-time notifications" },
    { name: "Email Confirmation", icon: Sparkles, description: "Automated responses" },
    { name: "Custom & Prebuilt Themes", icon: Sparkles, description: "Beautiful designs" },
    { name: "Populate Fields from API", icon: Zap, description: "Dynamic form data" },
    { name: "RegEx Validation", icon: Sparkles, description: "Advanced validation" },
  ]

  const navItems = [
    { name: "Pricing", href: "/pricing" },
    { name: "Explore", href: "/explore" },
  ]

  const toggleTheme = () => {
    setTheme(resolvedTheme === "dark" ? "light" : "dark")
  }

  return (
    <nav className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/80 backdrop-blur-xl supports-[backdrop-filter]:bg-background/60">
      <div className="absolute inset-0 bg-gradient-to-r from-primary/5 via-transparent to-primary/5 pointer-events-none" />

      <div className="container relative flex h-16 md:h-20 items-center justify-between">
        {/* Logo Section - Enhanced */}
        <div className="flex items-center gap-3">
          <Link href="/" className="flex items-center gap-3 group">
            <div className="relative h-8 w-24 md:h-10 md:w-32 transition-transform group-hover:scale-105">
              {mounted ? (
                <>
                  <Image
                    src="/assets/wide-logo-light.png"
                    alt="Lunox"
                    fill
                    className="object-contain dark:hidden"
                    priority
                  />
                  <Image
                    src="/assets/wide-logo-dark.png"
                    alt="Lunox"
                    fill
                    className="object-contain hidden dark:block"
                    priority
                  />
                </>
              ) : (
                <div className="h-full w-full bg-gradient-to-r from-muted/40 to-muted/20 animate-pulse rounded-lg"></div>
              )}
            </div>
            <span className="text-lg md:text-xl font-bold bg-gradient-to-r from-primary to-primary/70 bg-clip-text text-transparent font-stop-motion">
              Forms
            </span>
          </Link>
        </div>

        {/* Desktop Navigation - Enhanced */}
        <div className="hidden md:flex md:items-center md:gap-8">
          {/* Features Dropdown - Enhanced */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                className="text-base font-medium transition-all duration-200 hover:text-primary hover:bg-primary/5 rounded-lg px-4 py-2"
              >
                Features
                <ChevronDown className="ml-1 h-4 w-4 transition-transform group-data-[state=open]:rotate-180" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-72 p-2 shadow-xl border-border/50">
              <DropdownMenuGroup>
                {featureItems.map((item) => {
                  const IconComponent = item.icon
                  return (
                    <DropdownMenuItem
                      key={item.name}
                      className="p-3 rounded-lg cursor-pointer transition-colors hover:bg-primary/5"
                    >
                      <div className="flex items-start gap-3">
                        <div className="p-1.5 rounded-md bg-primary/10 text-primary">
                          <IconComponent className="h-4 w-4" />
                        </div>
                        <div className="flex-1">
                          <div className="font-medium text-sm">{item.name}</div>
                          <div className="text-xs text-muted-foreground mt-0.5">{item.description}</div>
                        </div>
                      </div>
                    </DropdownMenuItem>
                  )
                })}
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Other Nav Items - Enhanced */}
          {navItems.map((item) => (
            <Link
              key={item.name}
              href={item.href}
              className="text-base font-medium transition-all duration-200 hover:text-primary hover:bg-primary/5 rounded-lg px-4 py-2 relative group"
            >
              {item.name}
              <span className="absolute bottom-0 left-4 right-4 h-0.5 bg-primary scale-x-0 group-hover:scale-x-100 transition-transform duration-200 rounded-full" />
            </Link>
          ))}
        </div>

        {/* Right side - Enhanced */}
        <div className="flex items-center gap-3">
          {/* Theme Toggle - Enhanced */}
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleTheme}
            className="hidden md:flex h-10 w-10 rounded-lg transition-all duration-200 hover:bg-primary/10 hover:text-primary"
            aria-label="Toggle theme"
          >
            {mounted && (
              <div className="relative">
                {resolvedTheme === "dark" ? (
                  <Moon className="h-5 w-5 transition-transform hover:rotate-12" />
                ) : (
                  <Sun className="h-5 w-5 transition-transform hover:rotate-12" />
                )}
              </div>
            )}
          </Button>

          {/* Auth Button/Avatar - Enhanced */}
          {status === "loading" ? (
            <div className="h-10 w-10 animate-pulse rounded-full bg-gradient-to-r from-muted/60 to-muted/40"></div>
          ) : session?.user ? (
            <UserDropdown user={session.user} />
          ) : (
            <Button
              onClick={() => signIn()}
              className="px-6 h-10 text-sm md:text-base font-medium rounded-lg bg-gradient-to-r from-primary to-primary/90 hover:from-primary/90 hover:to-primary shadow-lg hover:shadow-xl transition-all duration-200 transform hover:scale-105"
            >
              Login
            </Button>
          )}

          {/* Mobile Menu - Enhanced */}
          <Sheet>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-10 w-10 md:hidden rounded-lg transition-all duration-200 hover:bg-primary/10"
              >
                <Menu className="h-5 w-5" />
                <span className="sr-only">Toggle menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[85vw] max-w-[320px] p-0 bg-background/95 backdrop-blur-xl">
              <SheetHeader className="border-b border-border/50 p-6 bg-gradient-to-r from-primary/5 to-transparent">
                <SheetTitle className="text-left text-lg font-semibold">Menu</SheetTitle>
              </SheetHeader>

              <div className="flex flex-col h-[calc(100%-80px)] overflow-y-auto">
                <div className="flex-1 p-4">
                  <Accordion type="single" collapsible className="w-full">
                    <AccordionItem value="features" className="border-b border-border/50">
                      <AccordionTrigger className="py-4 text-base font-medium hover:text-primary transition-colors">
                        Features
                      </AccordionTrigger>
                      <AccordionContent>
                        <div className="grid gap-1 pl-2 py-2">
                          {featureItems.map((item) => {
                            const IconComponent = item.icon
                            return (
                              <SheetClose asChild key={item.name}>
                                <Link
                                  href="#"
                                  className="flex items-center gap-3 py-3 px-2 text-sm transition-colors hover:text-primary hover:bg-primary/5 rounded-lg"
                                >
                                  <div className="p-1 rounded bg-primary/10 text-primary">
                                    <IconComponent className="h-3 w-3" />
                                  </div>
                                  <span>{item.name}</span>
                                </Link>
                              </SheetClose>
                            )
                          })}
                        </div>
                      </AccordionContent>
                    </AccordionItem>
                  </Accordion>

                  <div className="grid gap-1 py-4">
                    {navItems.map((item) => (
                      <SheetClose asChild key={item.name}>
                        <Link
                          href={item.href}
                          className="block py-4 px-2 text-base font-medium transition-colors hover:text-primary hover:bg-primary/5 rounded-lg border-b border-border/30"
                        >
                          {item.name}
                        </Link>
                      </SheetClose>
                    ))}
                  </div>
                </div>

                {/* Bottom section - Enhanced */}
                <div className="mt-auto border-t border-border/50 p-4 space-y-4 bg-gradient-to-t from-muted/20 to-transparent">
                  {/* Theme Toggle - Mobile Enhanced */}
                  <div className="flex items-center justify-between p-3 rounded-lg bg-background/50">
                    <span className="text-sm font-medium">Theme</span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={toggleTheme}
                      className="gap-2 rounded-lg border-border/50 hover:bg-primary/5 bg-transparent"
                    >
                      {mounted &&
                        (resolvedTheme === "dark" ? (
                          <>
                            <Moon className="h-4 w-4" />
                            <span>Dark</span>
                          </>
                        ) : (
                          <>
                            <Sun className="h-4 w-4" />
                            <span>Light</span>
                          </>
                        ))}
                    </Button>
                  </div>

                  {/* Auth for mobile - Enhanced */}
                  {status !== "loading" && !session?.user && (
                    <SheetClose asChild>
                      <Button
                        className="w-full rounded-lg bg-gradient-to-r from-primary to-primary/90 shadow-lg"
                        onClick={() => signIn()}
                      >
                        Login
                      </Button>
                    </SheetClose>
                  )}

                  {status !== "loading" && session?.user && (
                    <div className="space-y-4">
                      <div className="flex items-center gap-3 p-3 rounded-lg bg-background/50">
                        <Avatar className="h-10 w-10 border-2 border-primary/20 shadow-sm">
                          <AvatarImage src={session.user.image || ""} alt={session.user.name || "User"} />
                          <AvatarFallback className="bg-gradient-to-br from-primary to-primary/80 text-primary-foreground font-medium">
                            {session.user.name
                              ?.split(" ")
                              .map((part) => part[0])
                              .join("")
                              .toUpperCase()
                              .substring(0, 2) || "U"}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 truncate">
                          <p className="text-sm font-medium truncate">{session.user.name || "User"}</p>
                          <p className="text-xs text-muted-foreground truncate">{session.user.email}</p>
                        </div>
                      </div>

                      <div className="grid gap-2">
                        <SheetClose asChild>
                          <Button
                            variant="outline"
                            size="sm"
                            asChild
                            className="justify-start rounded-lg border-border/50 hover:bg-primary/5 bg-transparent"
                          >
                            <Link href="/dashboard" className="flex items-center">
                              <LayoutDashboard className="mr-3 h-4 w-4" />
                              Dashboard
                            </Link>
                          </Button>
                        </SheetClose>
                        <SheetClose asChild>
                          <Button
                            variant="outline"
                            size="sm"
                            asChild
                            className="justify-start rounded-lg border-border/50 hover:bg-primary/5 bg-transparent"
                          >
                            <Link href="/forms" className="flex items-center">
                              <FileText className="mr-3 h-4 w-4" />
                              My Forms
                            </Link>
                          </Button>
                        </SheetClose>
                        <SheetClose asChild>
                          <Button
                            variant="outline"
                            size="sm"
                            asChild
                            className="justify-start rounded-lg border-border/50 hover:bg-primary/5 bg-transparent"
                          >
                            <Link href="/profile" className="flex items-center">
                              <User className="mr-3 h-4 w-4" />
                              Profile
                            </Link>
                          </Button>
                        </SheetClose>
                        <SheetClose asChild>
                          <Button
                            variant="outline"
                            size="sm"
                            asChild
                            className="justify-start rounded-lg border-border/50 hover:bg-primary/5 bg-transparent"
                          >
                            <Link href="/settings" className="flex items-center">
                              <Settings className="mr-3 h-4 w-4" />
                              Settings
                            </Link>
                          </Button>
                        </SheetClose>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => signOut()}
                          className="justify-start rounded-lg shadow-sm hover:shadow-md transition-shadow"
                        >
                          <LogOut className="mr-3 h-4 w-4" />
                          Logout
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </nav>
  )
}
