"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { signOut } from "next-auth/react"
import { LogOut, Settings, User, LayoutDashboard, FileText } from 'lucide-react'
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

interface UserData {
  name?: string | null
  email?: string | null
  image?: string | null
}

interface UserDropdownProps {
  user: UserData | null
  variant?: "ghost" | "outline" | "default"
  size?: "default" | "sm" | "lg" | "icon"
  className?: string
  showEmail?: boolean
  signOutPath?: string
}

export default function UserDropdown({
  user,
  variant = "ghost",
  size = "icon",
  className = "",
  showEmail = true,
  signOutPath = "/api/auth/signout",
}: UserDropdownProps) {
  // Get user initials for avatar fallback
  const getUserInitials = () => {
    if (!user?.name) return "U"
    return user.name
      .split(" ")
      .map((part) => part[0])
      .join("")
      .toUpperCase()
      .substring(0, 2)
  }

  const handleSignOut = () => {
    if (signOutPath === "/api/auth/signout") {
      // Use NextAuth signOut if we're using the default path
      signOut();
    }
    // Otherwise, the Link component will handle navigation
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button 
          variant={variant} 
          size={size}
          className={`relative rounded-full p-0 ${className}`}
          aria-label="User menu"
        >
          <Avatar className="h-9 w-9 md:h-10 md:w-10 border-2 border-primary/20">
            {user?.image ? (
              <AvatarImage src={user.image} alt={user?.name || "User"} />
            ) : null}
            <AvatarFallback className="bg-primary text-primary-foreground">{getUserInitials()}</AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>
          <div className="flex flex-col space-y-1">
            <p className="text-sm font-medium leading-none truncate">{user?.name || "User"}</p>
            {showEmail && user?.email && (
              <p className="text-xs leading-none text-muted-foreground truncate">{user.email}</p>
            )}
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/dashboard" className="flex items-center">
            <LayoutDashboard className="mr-2 h-4 w-4" />
            Dashboard
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/forms" className="flex items-center">
            <FileText className="mr-2 h-4 w-4" />
            My Forms
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/profile" className="flex items-center">
            <User className="mr-2 h-4 w-4" />
            Profile
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/settings" className="flex items-center">
            <Settings className="mr-2 h-4 w-4" />
            Settings
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        {signOutPath === "/api/auth/signout" ? (
          <DropdownMenuItem 
            onClick={handleSignOut}
            className="text-destructive focus:text-destructive flex items-center"
          >
            <LogOut className="mr-2 h-4 w-4" />
            Logout
          </DropdownMenuItem>
        ) : (
          <DropdownMenuItem asChild>
            <Link href={signOutPath} className="text-destructive focus:text-destructive flex items-center">
              <LogOut className="mr-2 h-4 w-4" />
              Logout
            </Link>
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
