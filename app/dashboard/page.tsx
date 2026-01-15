"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Plus, FileText, Eye, Users, Calendar, ExternalLink, Copy, Edit, AlertCircle, Loader2, Sun, Moon, MoreHorizontal } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"

interface FormItem {
  id: string;
  title: string;
  description?: string;
  status: 'draft' | 'published';
  responseCount?: number;
  createdAt?: string;
  lastSaved?: string;
  submissionDeadline?: string;
  url?: string;
  ownedBy?: { name: string };
}

interface FormsResponse {
  ownedByMe: FormItem[];
  sharedWithMe: FormItem[];
}

export default function LunoxDashboard() {
  const router = useRouter()
  const [forms, setForms] = useState<FormsResponse>({ ownedByMe: [], sharedWithMe: [] })
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)
  const [darkMode, setDarkMode] = useState<boolean>(false)
  const [mounted, setMounted] = useState<boolean>(false)

  // Handle theme persistence and prevent flash
  useEffect(() => {
    setMounted(true)
    const savedTheme = localStorage.getItem('theme')
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
    const initialTheme = savedTheme ? savedTheme === 'dark' : prefersDark
    setDarkMode(initialTheme)
    
    // Apply theme immediately to prevent flash
    if (initialTheme) {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
  }, [])

  useEffect(() => {
    if (!mounted) return
    
    // Apply theme to document
    if (darkMode) {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
    localStorage.setItem('theme', darkMode ? 'dark' : 'light')
  }, [darkMode, mounted])

  useEffect(() => {
    fetchForms()
  }, [])

  const fetchForms = async () => {
    try {
      setLoading(true)
      setError(null)
      
      const response = await fetch('/api/form/list')
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }
      
      const data: FormsResponse = await response.json()
      setForms(data)
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Unknown error'
      console.error('Error fetching forms:', err)
      setError(errorMsg)
    } finally {
      setLoading(false)
    }
  }

  const totalForms = forms.ownedByMe.length + forms.sharedWithMe.length
  const totalResponses = forms.ownedByMe.reduce((sum, form) => sum + (form.responseCount || 0), 0)
  const publishedForms = forms.ownedByMe.filter(form => form.status === 'published').length
  const draftForms = forms.ownedByMe.filter(form => form.status === 'draft').length

  const formatDate = (dateString?: string): string => {
    if (!dateString) return 'N/A'
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      })
    } catch {
      return 'Invalid date'
    }
  }

  const copyUrl = async (url?: string) => {
    if (!url) return
    try {
      await navigator.clipboard.writeText(url)
      // In a real app, you'd show a toast notification here
      console.log('URL copied to clipboard:', url)
    } catch (err) {
      console.error('Failed to copy URL:', err)
    }
  }

  const getStatusBadge = (status: 'draft' | 'published') => {
    if (status === 'published') {
      return (
        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400">
          Published
        </span>
      )
    } else {
      return (
        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-muted text-muted-foreground">
          Draft
        </span>
      )
    }
  }

  const handleNewForm = () => {
    router.push('/forms/new')
  }

  const handleEditForm = (formId: string) => {
    router.push(`/build/${formId}`)
  }

  const handleViewResponses = (formId: string) => {
    router.push(`/responses/${formId}`)
  }

  const toggleDarkMode = () => {
    setDarkMode(!darkMode)
  }

  // Prevent hydration mismatch
  if (!mounted) {
    return null
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-muted-foreground" />
          <p className="text-muted-foreground">Loading dashboard...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-destructive">
              <AlertCircle className="h-5 w-5" />
              Error Loading Dashboard
            </CardTitle>
            <CardDescription>
              Failed to load forms data
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              {error}
            </p>
            <Button onClick={fetchForms} className="w-full">
              Try Again
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8">
        {/* Header */}
        <div className="mb-6 sm:mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex-1">
              <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
                Lunox Forms
              </h1>
              <p className="mt-1 sm:mt-2 text-sm sm:text-base text-muted-foreground">
                Manage your forms and track responses
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={toggleDarkMode}
                className="p-2"
                aria-label="Toggle dark mode"
              >
                {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </Button>
              <Button 
                onClick={handleNewForm}
                className="flex items-center gap-2 text-sm sm:text-base"
              >
                <Plus className="h-4 w-4" />
                <span className="hidden sm:inline">New Form</span>
                <span className="sm:hidden">New</span>
              </Button>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6 mb-6 sm:mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-xs sm:text-sm font-medium">
                Total Forms
              </CardTitle>
              <FileText className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-xl sm:text-2xl font-bold">{totalForms}</div>
              <p className="text-xs text-muted-foreground">
                <span className="hidden sm:inline">Forms you own and shared with you</span>
                <span className="sm:hidden">All forms</span>
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-xs sm:text-sm font-medium">
                Responses
              </CardTitle>
              <Users className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-xl sm:text-2xl font-bold">{totalResponses}</div>
              <p className="text-xs text-muted-foreground">
                <span className="hidden sm:inline">Across all your forms</span>
                <span className="sm:hidden">Total</span>
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-xs sm:text-sm font-medium">
                Published
              </CardTitle>
              <Eye className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-xl sm:text-2xl font-bold">{publishedForms}</div>
              <p className="text-xs text-muted-foreground">
                <span className="hidden sm:inline">Live and accepting responses</span>
                <span className="sm:hidden">Live</span>
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-xs sm:text-sm font-medium">
                Drafts
              </CardTitle>
              <Edit className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-xl sm:text-2xl font-bold">{draftForms}</div>
              <p className="text-xs text-muted-foreground">
                <span className="hidden sm:inline">Forms in progress</span>
                <span className="sm:hidden">In progress</span>
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Forms Section */}
        <div className="space-y-4 sm:space-y-6">
          {/* My Forms */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
                <FileText className="h-4 w-4 sm:h-5 sm:w-5" />
                My Forms ({forms.ownedByMe.length})
              </CardTitle>
              <CardDescription>
                Forms you've created and own
              </CardDescription>
            </CardHeader>
            <CardContent>
              {forms.ownedByMe.length === 0 ? (
                <div className="text-center py-6 sm:py-8">
                  <FileText className="mx-auto h-10 w-10 sm:h-12 sm:w-12 text-muted-foreground" />
                  <h3 className="mt-2 text-sm font-medium text-foreground">No forms</h3>
                  <p className="mt-1 text-sm text-muted-foreground">Get started by creating a new form.</p>
                  <Button onClick={handleNewForm} className="mt-4">
                    <Plus className="h-4 w-4 mr-2" />
                    Create Form
                  </Button>
                </div>
              ) : (
                <div className="space-y-3 sm:space-y-4">
                  {forms.ownedByMe.map((form) => (
                    <div key={form.id} className="border rounded-lg p-3 sm:p-4 hover:bg-muted/50 transition-colors">
                      <div className="flex flex-col gap-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 mb-2">
                              <h3 className="text-base sm:text-lg font-medium text-foreground truncate">
                                {form.title}
                              </h3>
                              {getStatusBadge(form.status)}
                            </div>
                            {form.description && (
                              <p className="text-muted-foreground text-sm mb-3 line-clamp-2">
                                {form.description}
                              </p>
                            )}
                            <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-xs sm:text-sm text-muted-foreground">
                              <span className="flex items-center gap-1">
                                <Users className="h-3 w-3 sm:h-4 sm:w-4" />
                                {form.responseCount || 0} responses
                              </span>
                              <span className="flex items-center gap-1">
                                <Calendar className="h-3 w-3 sm:h-4 sm:w-4" />
                                <span className="hidden sm:inline">Created</span> {formatDate(form.createdAt)}
                              </span>
                              <span className="hidden lg:flex items-center gap-1">
                                <Edit className="h-3 w-3 sm:h-4 sm:w-4" />
                                Last saved {formatDate(form.lastSaved)}
                              </span>
                              {form.submissionDeadline && (
                                <span className="hidden lg:flex items-center gap-1">
                                  <Calendar className="h-3 w-3 sm:h-4 sm:w-4" />
                                  Deadline {formatDate(form.submissionDeadline)}
                                </span>
                              )}
                            </div>
                          </div>
                          
                          {/* Mobile-friendly action menu */}
                          <div className="flex items-center gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              asChild
                              className="hidden sm:flex"
                            >
                              <a 
                                href={form.url} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="flex items-center gap-1"
                              >
                                <ExternalLink className="h-3 w-3 sm:h-4 sm:w-4" />
                                <span className="hidden sm:inline">View</span>
                              </a>
                            </Button>
                            
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="outline" size="sm" className="sm:hidden">
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => copyUrl(form.url)}>
                                  <Copy className="h-4 w-4 mr-2" />
                                  Copy URL
                                </DropdownMenuItem>
                                <DropdownMenuItem asChild>
                                  <a 
                                    href={form.url} 
                                    target="_blank" 
                                    rel="noopener noreferrer"
                                    className="flex items-center"
                                  >
                                    <ExternalLink className="h-4 w-4 mr-2" />
                                    View Form
                                  </a>
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleViewResponses(form.id)}>
                                  <Eye className="h-4 w-4 mr-2" />
                                  View Responses
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleEditForm(form.id)}>
                                  <Edit className="h-4 w-4 mr-2" />
                                  Edit Form
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                            
                            {/* Desktop action buttons */}
                            <div className="hidden sm:flex items-center gap-1">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => copyUrl(form.url)}
                                className="flex items-center gap-1 px-2"
                              >
                                <Copy className="h-3 w-3 sm:h-4 sm:w-4" />
                              </Button>
                              <Button 
                                variant="outline" 
                                size="sm" 
                                className="px-2"
                                onClick={() => handleViewResponses(form.id)}
                              >
                                <Eye className="h-3 w-3 sm:h-4 sm:w-4" />
                              </Button>
                              <Button 
                                variant="outline" 
                                size="sm" 
                                className="px-2"
                                onClick={() => handleEditForm(form.id)}
                              >
                                <Edit className="h-3 w-3 sm:h-4 sm:w-4" />
                              </Button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Shared Forms */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
                <Users className="h-4 w-4 sm:h-5 sm:w-5" />
                Shared with Me ({forms.sharedWithMe.length})
              </CardTitle>
              <CardDescription>
                Forms others have shared with you
              </CardDescription>
            </CardHeader>
            <CardContent>
              {forms.sharedWithMe.length === 0 ? (
                <div className="text-center py-6 sm:py-8">
                  <Users className="mx-auto h-10 w-10 sm:h-12 sm:w-12 text-muted-foreground" />
                  <h3 className="mt-2 text-sm font-medium text-foreground">No shared forms</h3>
                  <p className="mt-1 text-sm text-muted-foreground">Forms shared with you will appear here.</p>
                </div>
              ) : (
                <div className="space-y-3 sm:space-y-4">
                  {forms.sharedWithMe.map((form) => (
                    <div key={form.id} className="border rounded-lg p-3 sm:p-4 hover:bg-muted/50 transition-colors">
                      <div className="flex flex-col gap-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 mb-2">
                              <h3 className="text-base sm:text-lg font-medium text-foreground truncate">
                                {form.title}
                              </h3>
                              {getStatusBadge(form.status)}
                            </div>
                            {form.description && (
                              <p className="text-muted-foreground text-sm mb-3 line-clamp-2">
                                {form.description}
                              </p>
                            )}
                            <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-xs sm:text-sm text-muted-foreground">
                              <span className="flex items-center gap-1">
                                <Users className="h-3 w-3 sm:h-4 sm:w-4" />
                                {form.responseCount || 0} responses
                              </span>
                              <span className="flex items-center gap-1">
                                <Calendar className="h-3 w-3 sm:h-4 sm:w-4" />
                                <span className="hidden sm:inline">Created</span> {formatDate(form.createdAt)}
                              </span>
                              {form.ownedBy && (
                                <span className="text-xs text-muted-foreground">
                                  by {form.ownedBy.name}
                                </span>
                              )}
                            </div>
                          </div>
                          
                          {/* Mobile-friendly action menu */}
                          <div className="flex items-center gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              asChild
                              className="hidden sm:flex"
                            >
                              <a 
                                href={form.url} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="flex items-center gap-1"
                              >
                                <ExternalLink className="h-3 w-3 sm:h-4 sm:w-4" />
                                <span className="hidden sm:inline">View</span>
                              </a>
                            </Button>
                            
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="outline" size="sm" className="sm:hidden">
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => copyUrl(form.url)}>
                                  <Copy className="h-4 w-4 mr-2" />
                                  Copy URL
                                </DropdownMenuItem>
                                <DropdownMenuItem asChild>
                                  <a 
                                    href={form.url} 
                                    target="_blank" 
                                    rel="noopener noreferrer"
                                    className="flex items-center"
                                  >
                                    <ExternalLink className="h-4 w-4 mr-2" />
                                    View Form
                                  </a>
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleViewResponses(form.id)}>
                                  <Eye className="h-4 w-4 mr-2" />
                                  View Responses
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                            
                            {/* Desktop action buttons */}
                            <div className="hidden sm:flex items-center gap-1">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => copyUrl(form.url)}
                                className="flex items-center gap-1 px-2"
                              >
                                <Copy className="h-3 w-3 sm:h-4 sm:w-4" />
                              </Button>
                              <Button 
                                variant="outline" 
                                size="sm" 
                                className="px-2"
                                onClick={() => handleViewResponses(form.id)}
                              >
                                <Eye className="h-3 w-3 sm:h-4 sm:w-4" />
                              </Button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}