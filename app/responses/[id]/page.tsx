"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { FileText, ListFilter, AlertTriangle, Lock, ServerCrash, Loader2, LayoutDashboard } from "lucide-react"
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import IndividualResponseViewer from "@/components/responses/individual"
import FieldResponseViewer from "@/components/responses/field"
import ConfigurableDashboard from "@/components/responses/overall/configurable-dashboard"
import { Skeleton } from "@/components/ui/skeleton"

export default function ResponsePage() {
  const params = useParams()
  const router = useRouter()
  const [formId] = useState(params.id as string)
  const [currentResponseId, setCurrentResponseId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<{ type: string; message: string } | null>(null)
  const [dashboardData, setDashboardData] = useState<any>(null)
  const [dashboardLoading, setDashboardLoading] = useState(false)
  const [dashboardError, setDashboardError] = useState<string | null>(null)

  // Check if user has permission to view responses
  useEffect(() => {
    const checkPermission = async () => {
      try {
        setLoading(true)

        // Make a simple request to check permissions
        const response = await fetch("/api/form/response", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            method: "list",
            formId: formId,
          }),
        })

        if (response.status === 401) {
          setError({
            type: "auth",
            message: "You need to be signed in to view form responses",
          })
          return
        }

        if (response.status === 403) {
          setError({
            type: "permission",
            message: "You don't have permission to view responses for this form",
          })
          return
        }

        if (!response.ok) {
          const data = await response.json()
          setError({
            type: "error",
            message: data.error || "Failed to load responses",
          })
          return
        }

        // If we get here, the user has permission
        setError(null)
      } catch (err) {
        console.error("Error checking permissions:", err)
        setError({
          type: "error",
          message: "An error occurred while checking permissions",
        })
      } finally {
        setLoading(false)
      }
    }

    checkPermission()
  }, [formId])

  // Fetch dashboard data
  const fetchDashboard = async () => {
    try {
      setDashboardLoading(true)
      setDashboardError(null)

      // First fetch the overall response data
      const responseRes = await fetch("/api/form/response", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          method: "overall",
          formId: formId,
        }),
      })

      if (!responseRes.ok) {
        throw new Error("Failed to fetch form responses")
      }

      const { overall: formData } = await responseRes.json()

      // Then fetch the dashboard config
      const dashboardRes = await fetch(`/api/form/response-overall-dashboard?formId=${formId}`)

      if (!dashboardRes.ok) {
        throw new Error("Failed to fetch dashboard")
      }

      const data = await dashboardRes.json()
      setDashboardData(
        data.dashboard
          ? {
              ...data.dashboard,
              generatedMeta: formData, // Include the form data in the dashboard data
            }
          : null,
      )
    } catch (err: any) {
      console.error("Error fetching dashboard:", err)
      setDashboardError(err.message || "Failed to load dashboard")
    } finally {
      setDashboardLoading(false)
    }
  }

  // Fetch dashboard when tab is active or formId changes
  useEffect(() => {
    if (formId) {
      fetchDashboard()
    }
  }, [formId])

  const handleTabChange = (value: string) => {
    if (value === "dashboard" && !dashboardData && !dashboardLoading && !dashboardError) {
      fetchDashboard()
    }
  }

  // Render error states
  if (error) {
    return (
      <div className="container max-w-6xl mx-auto py-8 px-4">
        <div className="mb-8">
          <h1 className="text-3xl font-bold">Form Responses</h1>
          <p className="text-muted-foreground mt-1">View and analyze form submission data</p>
        </div>

        <Card className="p-6 shadow-lg">
          <CardContent className="flex flex-col items-center justify-center h-[400px] text-center">
            {error.type === "auth" ? (
              <>
                <Lock className="h-16 w-16 text-destructive mb-4" />
                <AlertTitle className="text-xl font-semibold mb-2">Authentication Required</AlertTitle>
                <AlertDescription className="text-muted-foreground max-w-md mb-6">{error.message}</AlertDescription>
                <Button onClick={() => router.push("/api/auth/signin")}>Sign In</Button>
              </>
            ) : error.type === "permission" ? (
              <>
                <AlertTriangle className="h-16 w-16 text-destructive mb-4" />
                <AlertTitle className="text-xl font-semibold mb-2">Permission Denied</AlertTitle>
                <AlertDescription className="text-muted-foreground max-w-md mb-6">{error.message}</AlertDescription>
                <Button variant="outline" onClick={() => router.push("/forms")}>
                  Back to Forms
                </Button>
              </>
            ) : (
              <>
                <ServerCrash className="h-16 w-16 text-destructive mb-4" />
                <AlertTitle className="text-xl font-semibold mb-2">Error Loading Responses</AlertTitle>
                <AlertDescription className="text-muted-foreground max-w-md mb-6">{error.message}</AlertDescription>
                <Button variant="outline" onClick={() => window.location.reload()}>
                  Try Again
                </Button>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    )
  }

  // Render loading state
  if (loading) {
    return (
      <div className="container max-w-6xl mx-auto py-8 px-4">
        <div className="mb-8">
          <Skeleton className="h-10 w-3/4 mb-2" />
          <Skeleton className="h-4 w-1/2" />
        </div>
        <Card className="p-6 shadow-lg">
          <CardContent className="flex justify-center items-center h-[400px]">
            <div className="flex flex-col items-center">
              <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
              <p className="text-muted-foreground text-lg">Loading responses...</p>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  // Render main content
  return (
    <div className="container max-w-6xl mx-auto py-8 px-4">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Form Responses</h1>
        <p className="text-muted-foreground mt-1">View and analyze form submission data for your form.</p>
      </div>

      <Tabs defaultValue="individual" className="w-full" onValueChange={handleTabChange}>
        <div className="border-b mb-6">
          <TabsList className="w-full justify-start h-auto p-0 bg-transparent">
            <TabsTrigger
              value="individual"
              className="data-[state=active]:border-primary data-[state=active]:text-primary data-[state=active]:font-semibold relative rounded-none px-4 py-3 data-[state=active]:shadow-none bg-transparent hover:bg-muted/50 transition-colors after:content-[''] after:absolute after:bottom-[-1px] after:left-0 after:right-0 after:h-[2px] after:bg-primary after:scale-x-0 data-[state=active]:after:scale-x-100 after:transition-transform"
            >
              <FileText className="h-5 w-5 mr-2" />
              Individual Responses
            </TabsTrigger>
            <TabsTrigger
              value="field"
              className="data-[state=active]:border-primary data-[state=active]:text-primary data-[state=active]:font-semibold relative rounded-none px-4 py-3 data-[state=active]:shadow-none bg-transparent hover:bg-muted/50 transition-colors after:content-[''] after:absolute after:bottom-[-1px] after:left-0 after:right-0 after:h-[2px] after:bg-primary after:scale-x-0 data-[state=active]:after:scale-x-100 after:transition-transform"
            >
              <ListFilter className="h-5 w-5 mr-2" />
              Field Responses
            </TabsTrigger>
            <TabsTrigger
              value="dashboard"
              className="data-[state=active]:border-primary data-[state=active]:text-primary data-[state=active]:font-semibold relative rounded-none px-4 py-3 data-[state=active]:shadow-none bg-transparent hover:bg-muted/50 transition-colors after:content-[''] after:absolute after:bottom-[-1px] after:left-0 after:right-0 after:h-[2px] after:bg-primary after:scale-x-0 data-[state=active]:after:scale-x-100 after:transition-transform"
            >
              <LayoutDashboard className="h-5 w-5 mr-2" />
              Overall Dashboard
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="individual" className="mt-0">
          <IndividualResponseViewer
            formId={formId}
            onResponseChange={(responseId) => setCurrentResponseId(responseId)}
          />
        </TabsContent>

        <TabsContent value="field" className="mt-0">
          <FieldResponseViewer formId={formId} />
        </TabsContent>

        <TabsContent value="dashboard" className="mt-0 min-h-[500px]">
          {dashboardLoading ? (
            <Card className="shadow-lg border-0">
              <CardHeader>
                <Skeleton className="h-8 w-1/2 mb-2" />
                <Skeleton className="h-4 w-3/4" />
              </CardHeader>
              <CardContent className="space-y-6 pt-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  <Skeleton className="h-32 rounded-lg" />
                  <Skeleton className="h-32 rounded-lg" />
                  <Skeleton className="h-32 rounded-lg" />
                </div>
                <Skeleton className="h-64 rounded-lg" />
                <Skeleton className="h-96 rounded-lg" />
              </CardContent>
            </Card>
          ) : dashboardError ? (
            <Alert variant="destructive" className="max-w-2xl mx-auto shadow-lg">
              <AlertTriangle className="h-5 w-5" />
              <AlertTitle className="font-semibold">Error Loading Dashboard</AlertTitle>
              <AlertDescription>
                {dashboardError}
                <div className="mt-4">
                  <Button variant="outline" onClick={fetchDashboard}>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Try Again
                  </Button>
                </div>
              </AlertDescription>
            </Alert>
          ) : dashboardData ? (
            <ConfigurableDashboard initialConfig={dashboardData.config} initialData={dashboardData.generatedMeta} />
          ) : (
            <Card className="shadow-lg border-0">
              <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                <LayoutDashboard className="h-20 w-20 text-muted-foreground/30 mb-6" />
                <h3 className="text-2xl font-semibold mb-2">No Dashboard Available</h3>
                <p className="text-muted-foreground max-w-md mb-8">
                  Generate an insightful dashboard to visualize and analyze your form responses with ease.
                </p>
                <ConfigurableDashboard />
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
