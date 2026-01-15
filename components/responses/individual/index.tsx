"use client"

import { useState, useEffect, useRef } from "react"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react"
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"

interface Response {
  id: string
  submittedAt: string
}

interface FormResponse {
  id: string
  formId: string
  data: any
  submittedAt: string
}

interface IndividualResponseViewerProps {
  formId: string
  onResponseChange?: (responseId: string) => void
}

export default function IndividualResponseViewer({ formId, onResponseChange }: IndividualResponseViewerProps) {
  const [initialLoading, setInitialLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [responses, setResponses] = useState<Response[]>([])
  const [responseMap, setResponseMap] = useState<Map<string, FormResponse>>(new Map())
  const [currentResponseId, setCurrentResponseId] = useState<string | null>(null)
  const [loadingResponseId, setLoadingResponseId] = useState<string | null>(null)

  // Use a ref to track if we've already initialized
  const initializedRef = useRef(false)
  // Use refs to track in-progress fetches to prevent duplicates
  const fetchingResponsesRef = useRef(false)
  const fetchingResponseIdsRef = useRef<Set<string>>(new Set())

  // Fetch list of responses - only once on mount
  useEffect(() => {
    // Only run this effect once
    if (initializedRef.current) return
    initializedRef.current = true

    const fetchResponses = async () => {
      // If we're already fetching, don't start another fetch
      if (fetchingResponsesRef.current) return
      fetchingResponsesRef.current = true

      try {
        setInitialLoading(true)
        console.log("Fetching responses list for formId:", formId)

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

        if (!response.ok) {
          throw new Error("Failed to fetch responses")
        }

        const data = await response.json()
        console.log("Responses data:", data)

        if (data.responses && Array.isArray(data.responses) && data.responses.length > 0) {
          // Sort responses by submission date (newest first)
          const sortedResponses = data.responses.sort(
            (a: Response, b: Response) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime(),
          )
          setResponses(sortedResponses)

          // Fetch the first response
          const firstResponseId = sortedResponses[0].id
          await fetchResponseById(firstResponseId)

          // Set the current response ID
          setCurrentResponseId(firstResponseId)

          // Notify parent component if callback provided
          if (onResponseChange) {
            onResponseChange(firstResponseId)
          }
        } else {
          setError("No responses found")
        }
      } catch (err) {
        console.error("Error fetching responses:", err)
        setError(err instanceof Error ? err.message : "An error occurred")
      } finally {
        setInitialLoading(false)
        fetchingResponsesRef.current = false
      }
    }

    fetchResponses()
  }, []) // Empty dependency array - only run once on mount

  // Fetch a specific response by ID
  const fetchResponseById = async (responseId: string) => {
    console.log(`fetchResponseById called for ID: ${responseId}`)

    // If we already have this response cached, don't fetch it again
    if (responseMap.has(responseId)) {
      console.log(`Response ${responseId} already cached, skipping fetch`)
      return responseMap.get(responseId)
    }

    // If we're already fetching this response, don't start another fetch
    if (fetchingResponseIdsRef.current.has(responseId)) {
      console.log(`Already fetching response ${responseId}, waiting...`)
      // Wait for the existing fetch to complete
      return new Promise<FormResponse | undefined>((resolve) => {
        const checkInterval = setInterval(() => {
          if (!fetchingResponseIdsRef.current.has(responseId)) {
            clearInterval(checkInterval)
            resolve(responseMap.get(responseId))
          }
        }, 100)
      })
    }

    fetchingResponseIdsRef.current.add(responseId)
    setLoadingResponseId(responseId)

    try {
      console.log(`Starting API request for response ID: ${responseId}`)

      const response = await fetch("/api/form/response", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          method: "individual",
          responseId: responseId,
        }),
      })

      if (!response.ok) {
        throw new Error("Failed to fetch response data")
      }

      const data = await response.json()
      console.log(`Response data received for ID: ${responseId}`)

      if (data.response) {
        // Add this response to our cache
        const newResponseMap = new Map(responseMap)
        newResponseMap.set(responseId, data.response)
        setResponseMap(newResponseMap)

        return data.response
      } else {
        console.error(`Invalid response data for ID: ${responseId}`)
        return undefined
      }
    } catch (err) {
      console.error(`Error fetching response data for ID: ${responseId}:`, err)
      setError(err instanceof Error ? err.message : "An error occurred")
      return undefined
    } finally {
      setLoadingResponseId(null)
      fetchingResponseIdsRef.current.delete(responseId)
    }
  }

  // Replace the prefetch effect with this more efficient version
  // that only prefetches the next response in the direction of navigation

  // Remove the existing prefetch useEffect and replace with this one
  useEffect(() => {
    if (!currentResponseId || responses.length === 0) return

    const currentIndex = responses.findIndex((r) => r.id === currentResponseId)
    if (currentIndex === -1) return

    // Only prefetch the next response (not the previous)
    if (currentIndex < responses.length - 1) {
      const nextResponseId = responses[currentIndex + 1].id
      if (!responseMap.has(nextResponseId) && !fetchingResponseIdsRef.current.has(nextResponseId)) {
        console.log(`Prefetching next response: ${nextResponseId}`)
        fetchResponseById(nextResponseId)
      }
    }
  }, [currentResponseId, responses, responseMap])

  // Add a new function to handle prefetching after navigation
  const prefetchNextInDirection = (direction: "next" | "prev") => {
    if (!currentResponseId || responses.length === 0) return

    const currentIndex = responses.findIndex((r) => r.id === currentResponseId)
    if (currentIndex === -1) return

    if (direction === "next" && currentIndex < responses.length - 2) {
      // Prefetch two steps ahead after navigating forward
      const nextNextResponseId = responses[currentIndex + 2].id
      if (!responseMap.has(nextNextResponseId) && !fetchingResponseIdsRef.current.has(nextNextResponseId)) {
        console.log(`Prefetching next+1 response after forward navigation: ${nextNextResponseId}`)
        fetchResponseById(nextNextResponseId)
      }
    } else if (direction === "prev" && currentIndex > 0) {
      // Prefetch the previous response after navigating backward
      const prevResponseId = responses[currentIndex - 1].id
      if (!responseMap.has(prevResponseId) && !fetchingResponseIdsRef.current.has(prevResponseId)) {
        console.log(`Prefetching previous response after backward navigation: ${prevResponseId}`)
        fetchResponseById(prevResponseId)
      }
    }
  }

  // Update the goToNext function to prefetch the next+1 response after navigation
  const goToNext = async () => {
    console.log("goToNext called")
    if (!currentResponseId || loadingResponseId !== null) {
      console.log("Navigation blocked: already loading or no current response")
      return
    }

    const currentIndex = responses.findIndex((r) => r.id === currentResponseId)
    if (currentIndex === -1 || currentIndex >= responses.length - 1) {
      console.log("Navigation blocked: already at last response")
      return
    }

    const nextResponseId = responses[currentIndex + 1].id
    console.log(`Navigating to next response: ${nextResponseId}`)

    // Always fetch the response to ensure we have the latest data
    setLoadingResponseId(nextResponseId)

    try {
      await fetchResponseById(nextResponseId)
      setCurrentResponseId(nextResponseId)

      if (onResponseChange) {
        onResponseChange(nextResponseId)
      }

      // After successful navigation, prefetch the next response in the direction
      prefetchNextInDirection("next")
    } catch (err) {
      console.error("Error navigating to next response:", err)
    } finally {
      setLoadingResponseId(null)
    }
  }

  // Update the goToPrevious function to prefetch the previous response after navigation
  const goToPrevious = async () => {
    console.log("goToPrevious called")
    if (!currentResponseId || loadingResponseId !== null) {
      console.log("Navigation blocked: already loading or no current response")
      return
    }

    const currentIndex = responses.findIndex((r) => r.id === currentResponseId)
    if (currentIndex <= 0) {
      console.log("Navigation blocked: already at first response")
      return
    }

    const prevResponseId = responses[currentIndex - 1].id
    console.log(`Navigating to previous response: ${prevResponseId}`)

    // Always fetch the response to ensure we have the latest data
    setLoadingResponseId(prevResponseId)

    try {
      await fetchResponseById(prevResponseId)
      setCurrentResponseId(prevResponseId)

      if (onResponseChange) {
        onResponseChange(prevResponseId)
      }

      // After successful navigation, prefetch the next response in the direction
      prefetchNextInDirection("prev")
    } catch (err) {
      console.error("Error navigating to previous response:", err)
    } finally {
      setLoadingResponseId(null)
    }
  }

  // Format date for display
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString()
  }

  // Render a field value based on its type
  const renderFieldValue = (value: any, type: string) => {
    if (value === null || value === undefined) {
      return <span className="text-muted-foreground italic">No answer provided</span>
    }

    switch (type) {
      case "textarea":
        // Handle rich text content
        if (typeof value === "string" && (value.startsWith("<p>") || value.includes("<"))) {
          return <div className="prose prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: value }} />
        }
        return <p className="whitespace-pre-wrap">{value}</p>

      case "radio":
        return <span className="px-2 py-1 bg-primary/10 text-primary rounded-full text-sm">{value}</span>

      case "checkbox":
        if (Array.isArray(value)) {
          return (
            <div className="flex flex-wrap gap-2">
              {value.map((item, i) => (
                <span key={i} className="px-2 py-1 bg-primary/10 text-primary rounded-full text-sm">
                  {item}
                </span>
              ))}
            </div>
          )
        }
        return <span className="px-2 py-1 bg-primary/10 text-primary rounded-full text-sm">{value}</span>

      case "date":
        try {
          return <span>{new Date(value).toLocaleDateString()}</span>
        } catch (e) {
          return <span>{value}</span>
        }

      default:
        return <span>{value}</span>
    }
  }

  // Loading state
  if (initialLoading) {
    return (
      <div>
        <div className="flex justify-between items-center mb-6">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-10 w-32" />
        </div>
        <Skeleton className="h-[600px] w-full rounded-lg" />
      </div>
    )
  }

  // Error state
  if (error) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Error</AlertTitle>
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    )
  }

  // No responses state
  if (responses.length === 0) {
    return (
      <Alert>
        <AlertTitle>No Responses Found</AlertTitle>
        <AlertDescription>No form responses are available.</AlertDescription>
      </Alert>
    )
  }

  // No current response selected
  if (!currentResponseId) {
    return (
      <Alert>
        <AlertTitle>No Response Selected</AlertTitle>
        <AlertDescription>Please select a response to view.</AlertDescription>
      </Alert>
    )
  }

  // Get the current response from the map
  const currentResponse = responseMap.get(currentResponseId)

  // If the current response is not loaded yet
  if (!currentResponse) {
    return (
      <Card className="p-6">
        <div className="flex justify-center items-center h-[400px]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <span className="ml-2">Loading response data...</span>
        </div>
      </Card>
    )
  }

  // Get the current index
  const currentIndex = responses.findIndex((r) => r.id === currentResponseId)

  // Check if there's only one page
  const singlePage = currentResponse.data.pages.length === 1

  return (
    <div>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
        <div>
          <h2 className="text-xl font-semibold">
            Response {currentIndex + 1} of {responses.length}
          </h2>
          {currentResponse.submittedAt && (
            <p className="text-muted-foreground">Submitted: {formatDate(currentResponse.submittedAt)}</p>
          )}
        </div>

        <div className="flex items-center space-x-2">
          <Button variant="outline" onClick={goToPrevious} disabled={currentIndex === 0 || loadingResponseId !== null}>
            {loadingResponseId ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <ChevronLeft className="mr-2 h-4 w-4" />
            )}
            Previous
          </Button>
          <Button
            variant="outline"
            onClick={goToNext}
            disabled={currentIndex === responses.length - 1 || loadingResponseId !== null}
          >
            Next
            {loadingResponseId ? (
              <Loader2 className="ml-2 h-4 w-4 animate-spin" />
            ) : (
              <ChevronRight className="ml-2 h-4 w-4" />
            )}
          </Button>
        </div>
      </div>

      {loadingResponseId ? (
        <Card className="p-6">
          <div className="flex justify-center items-center h-[400px]">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <span className="ml-2">Loading response data...</span>
          </div>
        </Card>
      ) : (
        <div className="space-y-6">
          {currentResponse.data.pages.map((page: any, pageIndex: number) => (
            <Card key={pageIndex} className="overflow-hidden">
              {!singlePage && (
                <CardHeader className="bg-muted/50">
                  <CardTitle>{page.title || `Page ${pageIndex + 1}`}</CardTitle>
                </CardHeader>
              )}
              <CardContent className={singlePage ? "pt-6" : "p-6"}>
                {page.sections.map((section: any, sectionIndex: number) => {
                  // Check if there's only one section on this page
                  const singleSection = page.sections.length === 1

                  return (
                    <div key={sectionIndex} className="mb-8 last:mb-0">
                      {!singleSection && <h3 className="text-lg font-medium mb-4 pb-2 border-b">{section.title}</h3>}

                      {/* Regular sections with fields */}
                      {section.fields && (
                        <div className="space-y-4">
                          {Object.entries(section.fields).map(
                            ([fieldKey, fieldData]: [string, any], fieldIndex: number) => (
                              <div
                                key={fieldIndex}
                                className="grid grid-cols-1 md:grid-cols-3 gap-2 py-2 border-b border-border/30 last:border-0"
                              >
                                <div className="font-medium text-muted-foreground">{fieldData.question}</div>
                                <div className="md:col-span-2">
                                  {renderFieldValue(fieldData.answer, fieldData.type)}
                                </div>
                              </div>
                            ),
                          )}
                        </div>
                      )}

                      {/* Repeatable sections with instances */}
                      {section.instances && section.instances.length > 0 && (
                        <Tabs defaultValue="0" className="w-full">
                          <TabsList className="mb-4">
                            {section.instances.map((_: any, instanceIndex: number) => (
                              <TabsTrigger key={instanceIndex} value={instanceIndex.toString()}>
                                Item {instanceIndex + 1}
                              </TabsTrigger>
                            ))}
                          </TabsList>

                          {section.instances.map((instance: any, instanceIndex: number) => (
                            <TabsContent key={instanceIndex} value={instanceIndex.toString()} className="space-y-4">
                              {Object.entries(instance).map(
                                ([fieldKey, fieldData]: [string, any], fieldIndex: number) => (
                                  <div
                                    key={fieldIndex}
                                    className="grid grid-cols-1 md:grid-cols-3 gap-2 py-2 border-b border-border/30 last:border-0"
                                  >
                                    <div className="font-medium text-muted-foreground">{fieldData.question}</div>
                                    <div className="md:col-span-2">
                                      {renderFieldValue(fieldData.answer, fieldData.type)}
                                    </div>
                                  </div>
                                ),
                              )}
                            </TabsContent>
                          ))}
                        </Tabs>
                      )}
                    </div>
                  )
                })}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
