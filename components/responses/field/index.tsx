"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Loader2, ChevronRight, ChevronDown, LayoutList, Rows } from "lucide-react"
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Separator } from "@/components/ui/separator"

interface FormStructure {
  pages: {
    key: string
    title: string
    sections: {
      key: string
      title: string
      fields?: Record<string, { question: string; type: string }>
      instances?: Array<Record<string, { question: string; type: string }>>
    }[]
  }[]
}

interface FieldResponseViewerProps {
  formId: string
}

export default function FieldResponseViewer({ formId }: FieldResponseViewerProps) {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [formStructure, setFormStructure] = useState<FormStructure | null>(null)
  const [selectedKey, setSelectedKey] = useState<string | null>(null)
  const [selectedType, setSelectedType] = useState<"page" | "section" | "field">("field")
  const [selectedName, setSelectedName] = useState<string>("")
  const [responseData, setResponseData] = useState<any>(null)
  const [expandedPages, setExpandedPages] = useState<Record<string, boolean>>({})
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({})
  const [viewMethod, setViewMethod] = useState<"tabs" | "list">("tabs")

  // Extract form structure from a response
  useEffect(() => {
    const fetchFormStructure = async () => {
      try {
        setLoading(true)

        // First, get any response to extract the form structure
        const listResponse = await fetch("/api/form/response", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            method: "list",
            formId: formId,
          }),
        })

        if (!listResponse.ok) {
          throw new Error("Failed to fetch responses")
        }

        const listData = await listResponse.json()

        if (!listData.responses || !listData.responses.length) {
          setError("No responses found")
          setLoading(false)
          return
        }

        // Get the first response to extract form structure
        const responseData = await fetch("/api/form/response", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            method: "individual",
            responseId: listData.responses[0].id,
          }),
        })

        if (!responseData.ok) {
          throw new Error("Failed to fetch form structure")
        }

        const data = await responseData.json()

        if (!data.response || !data.response.data) {
          setError("Invalid response data")
          setLoading(false)
          return
        }

        setFormStructure(data.response.data)

        // Initialize expanded state for all pages
        const initialExpandedPages: Record<string, boolean> = {}
        data.response.data.pages.forEach((page: any) => {
          initialExpandedPages[page.key] = false
        })
        setExpandedPages(initialExpandedPages)

        // Initialize expanded state for all sections
        const initialExpandedSections: Record<string, boolean> = {}
        data.response.data.pages.forEach((page: any) => {
          page.sections.forEach((section: any) => {
            initialExpandedSections[`${page.key}.${section.key}`] = false
          })
        })
        setExpandedSections(initialExpandedSections)

        // Select the first page by default and immediately fetch its data
        if (data.response.data.pages.length > 0) {
          const firstPage = data.response.data.pages[0]
          setSelectedKey(firstPage.key)
          setSelectedType("page")

          // Directly fetch the page data instead of just setting the name
          // This ensures we have the complete data before rendering
          try {
            const pageResponse = await fetch("/api/form/response", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                method: "field",
                formId: formId,
                fieldKey: firstPage.key,
              }),
            })

            if (pageResponse.ok) {
              const pageData = await pageResponse.json()
              if (pageData.pageDefinition && pageData.pageDefinition.title) {
                setSelectedName(pageData.pageDefinition.title)
              } else {
                setSelectedName(firstPage.title || "Unnamed Page")
              }
              setResponseData(pageData)
            } else {
              setSelectedName(firstPage.title || "Unnamed Page")
            }
          } catch (err) {
            console.error("Error fetching initial page data:", err)
            setSelectedName(firstPage.title || "Unnamed Page")
          }
        }

        setLoading(false)
      } catch (err) {
        console.error("Error fetching form structure:", err)
        setError(err instanceof Error ? err.message : "An error occurred")
        setLoading(false)
      }
    }

    fetchFormStructure()
  }, [formId])

  // Toggle page expansion
  const togglePage = (pageKey: string) => {
    setExpandedPages((prev) => ({
      ...prev,
      [pageKey]: !prev[pageKey],
    }))
  }

  // Toggle section expansion
  const toggleSection = (pageKey: string, sectionKey: string) => {
    const key = `${pageKey}.${sectionKey}`
    setExpandedSections((prev) => ({
      ...prev,
      [key]: !prev[key],
    }))
  }

  // Fetch page-level responses
  const fetchPageResponses = async (pageKey: string) => {
    try {
      setLoading(true)
      setSelectedKey(pageKey)
      setSelectedType("page")

      // Find page name from the form structure
      const page = formStructure?.pages.find((p) => p.key === pageKey)
      const pageName = page?.title || "Unnamed Page"
      setSelectedName(pageName)

      const response = await fetch("/api/form/response", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          method: "field",
          formId: formId,
          fieldKey: pageKey,
        }),
      })

      if (!response.ok) {
        throw new Error("Failed to fetch page responses")
      }

      const data = await response.json()

      // If the API returns a page title, use that instead
      if (data.pageDefinition && data.pageDefinition.title) {
        setSelectedName(data.pageDefinition.title)
      }

      setResponseData(data)
    } catch (err) {
      console.error("Error fetching page responses:", err)
      setError(err instanceof Error ? err.message : "An error occurred")
    } finally {
      setLoading(false)
    }
  }

  // Fetch section-level responses
  const fetchSectionResponses = async (pageKey: string, sectionKey: string) => {
    try {
      setLoading(true)
      setSelectedKey(`${pageKey}.${sectionKey}`)
      setSelectedType("section")

      // Find section name
      const page = formStructure?.pages.find((p) => p.key === pageKey)
      const section = page?.sections.find((s) => s.key === sectionKey)
      setSelectedName(`${page?.title || "Unnamed Page"} > ${section?.title || "Unnamed Section"}`)

      const response = await fetch("/api/form/response", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          method: "field",
          formId: formId,
          fieldKey: `${pageKey}.${sectionKey}`,
        }),
      })

      if (!response.ok) {
        throw new Error("Failed to fetch section responses")
      }

      const data = await response.json()
      setResponseData(data)
    } catch (err) {
      console.error("Error fetching section responses:", err)
      setError(err instanceof Error ? err.message : "An error occurred")
    } finally {
      setLoading(false)
    }
  }

  // Fetch field-level responses
  const fetchFieldResponses = async (pageKey: string, sectionKey: string, fieldKey: string) => {
    try {
      setLoading(true)
      setSelectedKey(`${pageKey}.${sectionKey}.${fieldKey}`)
      setSelectedType("field")

      // Find field name
      const page = formStructure?.pages.find((p) => p.key === pageKey)
      const section = page?.sections.find((s) => s.key === sectionKey)
      let fieldQuestion = ""

      if (section?.fields && section.fields[fieldKey]) {
        fieldQuestion = section.fields[fieldKey].question
      } else if (section?.instances && section.instances.length > 0 && section.instances[0][fieldKey]) {
        fieldQuestion = section.instances[0][fieldKey].question
      }

      setSelectedName(
        `${page?.title || "Unnamed Page"} > ${section?.title || "Unnamed Section"} > ${
          fieldQuestion || "Unnamed Field"
        }`,
      )

      const response = await fetch("/api/form/response", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          method: "field",
          formId: formId,
          fieldKey: `${pageKey}.${sectionKey}.${fieldKey}`,
        }),
      })

      if (!response.ok) {
        throw new Error("Failed to fetch field responses")
      }

      const data = await response.json()
      setResponseData(data)
    } catch (err) {
      console.error("Error fetching field responses:", err)
      setError(err instanceof Error ? err.message : "An error occurred")
    } finally {
      setLoading(false)
    }
  }

  // Render a field value based on its type
  const renderFieldValue = (value: any, type?: string) => {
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

  // Render page-level responses
  const renderPageResponses = () => {
    if (!responseData || !responseData.pageResponses || responseData.pageResponses.length === 0) {
      return (
        <Alert>
          <AlertTitle>No Data</AlertTitle>
          <AlertDescription>No response data available for this page.</AlertDescription>
        </Alert>
      )
    }

    const pageDefinition = responseData.pageDefinition
    const pageResponses = responseData.pageResponses

    // Group sections by type (regular vs repeatable)
    const regularSections = pageDefinition.sections.filter((section: any) => !section.repeatable)
    const repeatableSections = pageDefinition.sections.filter((section: any) => section.repeatable)

    return (
      <div className="space-y-6">
        <h2 className="text-xl font-semibold">Responses for: {selectedName}</h2>

        {/* Regular sections */}
        {regularSections.map((section: any) => (
          <Card key={section.key}>
            <CardHeader>
              <CardTitle>{section.name || "Unnamed Section"}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex justify-end">
                  <div className="inline-flex items-center rounded-md border border-input bg-background p-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      className={`rounded-sm px-3 ${viewMethod === "tabs" ? "bg-muted" : ""}`}
                      onClick={() => setViewMethod("tabs")}
                    >
                      <Rows className="h-4 w-4 mr-2" />
                      Tabs
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className={`rounded-sm px-3 ${viewMethod === "list" ? "bg-muted" : ""}`}
                      onClick={() => setViewMethod("list")}
                    >
                      <LayoutList className="h-4 w-4 mr-2" />
                      List
                    </Button>
                  </div>
                </div>

                {viewMethod === "tabs" ? (
                  <Tabs defaultValue="0" className="w-full">
                    <TabsList>
                      {pageResponses.map((_: any, index: number) => (
                        <TabsTrigger key={index} value={index.toString()}>
                          Response {index + 1}
                        </TabsTrigger>
                      ))}
                    </TabsList>

                    {pageResponses.map((response: any, responseIndex: number) => (
                      <TabsContent key={responseIndex} value={responseIndex.toString()}>
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Question</TableHead>
                              <TableHead>Answer</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {section.fields.map((field: any) => {
                              const value = response[section.key]?.[field.key]
                              return (
                                <TableRow key={field.key}>
                                  <TableCell className="font-medium">{field.question}</TableCell>
                                  <TableCell>{renderFieldValue(value, field.type)}</TableCell>
                                </TableRow>
                              )
                            })}
                          </TableBody>
                        </Table>
                      </TabsContent>
                    ))}
                  </Tabs>
                ) : (
                  <div className="space-y-8">
                    {pageResponses.map((response: any, responseIndex: number) => (
                      <div key={responseIndex}>
                        <h3 className="text-lg font-medium mb-4">Response {responseIndex + 1}</h3>
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Question</TableHead>
                              <TableHead>Answer</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {section.fields.map((field: any) => {
                              const value = response[section.key]?.[field.key]
                              return (
                                <TableRow key={field.key}>
                                  <TableCell className="font-medium">{field.question}</TableCell>
                                  <TableCell>{renderFieldValue(value, field.type)}</TableCell>
                                </TableRow>
                              )
                            })}
                          </TableBody>
                        </Table>
                        {responseIndex < pageResponses.length - 1 && <Separator className="my-6" />}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        ))}

        {/* Repeatable sections */}
        {repeatableSections.map((section: any) => (
          <Card key={section.key}>
            <CardHeader>
              <CardTitle>{section.name || "Repeatable Section"}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex justify-end">
                  <div className="inline-flex items-center rounded-md border border-input bg-background p-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      className={`rounded-sm px-3 ${viewMethod === "tabs" ? "bg-muted" : ""}`}
                      onClick={() => setViewMethod("tabs")}
                    >
                      <Rows className="h-4 w-4 mr-2" />
                      Tabs
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className={`rounded-sm px-3 ${viewMethod === "list" ? "bg-muted" : ""}`}
                      onClick={() => setViewMethod("list")}
                    >
                      <LayoutList className="h-4 w-4 mr-2" />
                      List
                    </Button>
                  </div>
                </div>

                {viewMethod === "tabs" ? (
                  <Tabs defaultValue="0" className="w-full">
                    <TabsList>
                      {pageResponses.map((_: any, index: number) => (
                        <TabsTrigger key={index} value={index.toString()}>
                          Response {index + 1}
                        </TabsTrigger>
                      ))}
                    </TabsList>

                    {pageResponses.map((response: any, responseIndex: number) => {
                      const instanceData = response[section.key]
                      const instanceKeys = instanceData ? Object.keys(instanceData).sort() : []

                      return (
                        <TabsContent key={responseIndex} value={responseIndex.toString()}>
                          {instanceKeys.length > 0 ? (
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  <TableHead className="w-[100px]">Instance #</TableHead>
                                  {section.fields.map((field: any) => (
                                    <TableHead key={field.key}>{field.question}</TableHead>
                                  ))}
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {instanceKeys.map((instanceKey) => (
                                  <TableRow key={instanceKey}>
                                    <TableCell className="font-medium">{instanceKey}</TableCell>
                                    {section.fields.map((field: any) => {
                                      const value = instanceData[instanceKey]?.[field.key]
                                      return (
                                        <TableCell key={field.key}>{renderFieldValue(value, field.type)}</TableCell>
                                      )
                                    })}
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          ) : (
                            <Alert>
                              <AlertTitle>No Instances</AlertTitle>
                              <AlertDescription>No instances found for this repeatable section.</AlertDescription>
                            </Alert>
                          )}
                        </TabsContent>
                      )
                    })}
                  </Tabs>
                ) : (
                  <div className="space-y-8">
                    {pageResponses.map((response: any, responseIndex: number) => {
                      const instanceData = response[section.key]
                      const instanceKeys = instanceData ? Object.keys(instanceData).sort() : []

                      return (
                        <div key={responseIndex}>
                          <h3 className="text-lg font-medium mb-4">Response {responseIndex + 1}</h3>
                          {instanceKeys.length > 0 ? (
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  <TableHead className="w-[100px]">Instance #</TableHead>
                                  {section.fields.map((field: any) => (
                                    <TableHead key={field.key}>{field.question}</TableHead>
                                  ))}
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {instanceKeys.map((instanceKey) => (
                                  <TableRow key={instanceKey}>
                                    <TableCell className="font-medium">{instanceKey}</TableCell>
                                    {section.fields.map((field: any) => {
                                      const value = instanceData[instanceKey]?.[field.key]
                                      return (
                                        <TableCell key={field.key}>{renderFieldValue(value, field.type)}</TableCell>
                                      )
                                    })}
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          ) : (
                            <Alert>
                              <AlertTitle>No Instances</AlertTitle>
                              <AlertDescription>No instances found for this repeatable section.</AlertDescription>
                            </Alert>
                          )}
                          {responseIndex < pageResponses.length - 1 && <Separator className="my-6" />}
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    )
  }

  // Render section-level responses
  const renderSectionResponses = () => {
    if (!responseData || !responseData.sectionResponses || responseData.sectionResponses.length === 0) {
      return (
        <Alert>
          <AlertTitle>No Data</AlertTitle>
          <AlertDescription>No response data available for this section.</AlertDescription>
        </Alert>
      )
    }

    const sectionDefinition = responseData.sectionDefinition
    const sectionResponses = responseData.sectionResponses

    // Check if this is a repeatable section
    const isRepeatable = sectionDefinition.repeatable === true

    if (isRepeatable) {
      // For repeatable sections, we need to handle differently
      return (
        <div className="space-y-6">
          <h2 className="text-xl font-semibold">Responses for: {selectedName}</h2>
          <Card>
            <CardHeader>
              <CardTitle>{sectionDefinition.name || "Unnamed Section"}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex justify-end">
                  <div className="inline-flex items-center rounded-md border border-input bg-background p-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      className={`rounded-sm px-3 ${viewMethod === "tabs" ? "bg-muted" : ""}`}
                      onClick={() => setViewMethod("tabs")}
                    >
                      <Rows className="h-4 w-4 mr-2" />
                      Tabs
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className={`rounded-sm px-3 ${viewMethod === "list" ? "bg-muted" : ""}`}
                      onClick={() => setViewMethod("list")}
                    >
                      <LayoutList className="h-4 w-4 mr-2" />
                      List
                    </Button>
                  </div>
                </div>

                {viewMethod === "tabs" ? (
                  <Tabs defaultValue="0" className="w-full">
                    <TabsList>
                      {sectionResponses.map((_: any, index: number) => (
                        <TabsTrigger key={index} value={index.toString()}>
                          Response {index + 1}
                        </TabsTrigger>
                      ))}
                    </TabsList>

                    {sectionResponses.map((response: any, responseIndex: number) => {
                      const instanceKeys = Object.keys(response)
                        .filter((key) => !isNaN(Number(key)))
                        .sort()

                      return (
                        <TabsContent key={responseIndex} value={responseIndex.toString()}>
                          {instanceKeys.length > 0 ? (
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  <TableHead className="w-[100px]">Instance #</TableHead>
                                  {sectionDefinition.fields.map((field: any) => (
                                    <TableHead key={field.key}>{field.question}</TableHead>
                                  ))}
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {instanceKeys.map((instanceKey) => (
                                  <TableRow key={instanceKey}>
                                    <TableCell className="font-medium">{instanceKey}</TableCell>
                                    {sectionDefinition.fields.map((field: any) => {
                                      const value = response[instanceKey]?.[field.key]
                                      return (
                                        <TableCell key={field.key}>{renderFieldValue(value, field.type)}</TableCell>
                                      )
                                    })}
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          ) : (
                            <Alert>
                              <AlertTitle>No Instances</AlertTitle>
                              <AlertDescription>No instances found for this repeatable section.</AlertDescription>
                            </Alert>
                          )}
                        </TabsContent>
                      )
                    })}
                  </Tabs>
                ) : (
                  <div className="space-y-8">
                    {sectionResponses.map((response: any, responseIndex: number) => {
                      const instanceKeys = Object.keys(response)
                        .filter((key) => !isNaN(Number(key)))
                        .sort()

                      return (
                        <div key={responseIndex}>
                          <h3 className="text-lg font-medium mb-4">Response {responseIndex + 1}</h3>
                          {instanceKeys.length > 0 ? (
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  <TableHead className="w-[100px]">Instance #</TableHead>
                                  {sectionDefinition.fields.map((field: any) => (
                                    <TableHead key={field.key}>{field.question}</TableHead>
                                  ))}
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {instanceKeys.map((instanceKey) => (
                                  <TableRow key={instanceKey}>
                                    <TableCell className="font-medium">{instanceKey}</TableCell>
                                    {sectionDefinition.fields.map((field: any) => {
                                      const value = response[instanceKey]?.[field.key]
                                      return (
                                        <TableCell key={field.key}>{renderFieldValue(value, field.type)}</TableCell>
                                      )
                                    })}
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          ) : (
                            <Alert>
                              <AlertTitle>No Instances</AlertTitle>
                              <AlertDescription>No instances found for this repeatable section.</AlertDescription>
                            </Alert>
                          )}
                          {responseIndex < sectionResponses.length - 1 && <Separator className="my-6" />}
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      )
    } else {
      // For regular sections
      return (
        <div className="space-y-6">
          <h2 className="text-xl font-semibold">Responses for: {selectedName}</h2>
          <Card>
            <CardHeader>
              <CardTitle>{sectionDefinition.name || "Unnamed Section"}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex justify-end">
                  <div className="inline-flex items-center rounded-md border border-input bg-background p-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      className={`rounded-sm px-3 ${viewMethod === "tabs" ? "bg-muted" : ""}`}
                      onClick={() => setViewMethod("tabs")}
                    >
                      <Rows className="h-4 w-4 mr-2" />
                      Tabs
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className={`rounded-sm px-3 ${viewMethod === "list" ? "bg-muted" : ""}`}
                      onClick={() => setViewMethod("list")}
                    >
                      <LayoutList className="h-4 w-4 mr-2" />
                      List
                    </Button>
                  </div>
                </div>

                {viewMethod === "tabs" ? (
                  <Tabs defaultValue="0" className="w-full">
                    <TabsList>
                      {sectionResponses.map((_: any, index: number) => (
                        <TabsTrigger key={index} value={index.toString()}>
                          Response {index + 1}
                        </TabsTrigger>
                      ))}
                    </TabsList>

                    {sectionResponses.map((response: any, responseIndex: number) => (
                      <TabsContent key={responseIndex} value={responseIndex.toString()}>
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Question</TableHead>
                              <TableHead>Answer</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {sectionDefinition.fields.map((field: any) => {
                              const value = response[field.key]
                              return (
                                <TableRow key={field.key}>
                                  <TableCell className="font-medium">{field.question}</TableCell>
                                  <TableCell>{renderFieldValue(value, field.type)}</TableCell>
                                </TableRow>
                              )
                            })}
                          </TableBody>
                        </Table>
                      </TabsContent>
                    ))}
                  </Tabs>
                ) : (
                  <div className="space-y-8">
                    {sectionResponses.map((response: any, responseIndex: number) => (
                      <div key={responseIndex}>
                        <h3 className="text-lg font-medium mb-4">Response {responseIndex + 1}</h3>
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Question</TableHead>
                              <TableHead>Answer</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {sectionDefinition.fields.map((field: any) => {
                              const value = response[field.key]
                              return (
                                <TableRow key={field.key}>
                                  <TableCell className="font-medium">{field.question}</TableCell>
                                  <TableCell>{renderFieldValue(value, field.type)}</TableCell>
                                </TableRow>
                              )
                            })}
                          </TableBody>
                        </Table>
                        {responseIndex < sectionResponses.length - 1 && <Separator className="my-6" />}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      )
    }
  }

  // Render field-level responses
  const renderFieldResponses = () => {
    if (!responseData || !responseData.fieldAnswers || responseData.fieldAnswers.length === 0) {
      return (
        <Alert>
          <AlertTitle>No Responses</AlertTitle>
          <AlertDescription>No responses found for this field.</AlertDescription>
        </Alert>
      )
    }

    return (
      <div>
        <h2 className="text-xl font-semibold mb-4">{responseData.question || selectedName}</h2>

        <Card>
          <CardContent className="p-6">
            <div className="space-y-4">
              {responseData.fieldAnswers.map((response: any, index: number) => (
                <div key={index} className="py-3 border-b border-border/30 last:border-0">
                  {renderFieldValue(response, responseData.type)}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Error</AlertTitle>
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    )
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {/* Tree-like navigation sidebar */}
      <div className="md:col-span-1">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle>Select Question</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <ScrollArea className="h-[500px] pr-4">
              {formStructure?.pages.map((page) => (
                <div key={page.key} className="mb-2">
                  <Collapsible open={expandedPages[page.key]}>
                    <div className="flex items-center">
                      <CollapsibleTrigger asChild>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="p-0 h-6 w-6 rounded-full"
                          onClick={() => togglePage(page.key)}
                        >
                          {expandedPages[page.key] ? (
                            <ChevronDown className="h-4 w-4" />
                          ) : (
                            <ChevronRight className="h-4 w-4" />
                          )}
                        </Button>
                      </CollapsibleTrigger>
                      <Button
                        variant={selectedKey === page.key ? "secondary" : "ghost"}
                        className="justify-start h-8 font-normal w-full"
                        onClick={() => fetchPageResponses(page.key)}
                      >
                        {page.title || "Unnamed Page"}
                      </Button>
                    </div>

                    <CollapsibleContent className="pl-6 mt-1">
                      {page.sections.map((section) => (
                        <div key={section.key} className="mb-2">
                          <Collapsible open={expandedSections[`${page.key}.${section.key}`]}>
                            <div className="flex items-center">
                              <CollapsibleTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="p-0 h-6 w-6 rounded-full"
                                  onClick={() => toggleSection(page.key, section.key)}
                                >
                                  {expandedSections[`${page.key}.${section.key}`] ? (
                                    <ChevronDown className="h-4 w-4" />
                                  ) : (
                                    <ChevronRight className="h-4 w-4" />
                                  )}
                                </Button>
                              </CollapsibleTrigger>
                              <Button
                                variant={selectedKey === `${page.key}.${section.key}` ? "secondary" : "ghost"}
                                className="justify-start h-8 font-normal w-full"
                                onClick={() => fetchSectionResponses(page.key, section.key)}
                              >
                                {section.title || "Unnamed Section"}
                              </Button>
                            </div>

                            <CollapsibleContent className="pl-6 mt-1">
                              {/* Regular fields */}
                              {section.fields &&
                                Object.entries(section.fields).map(([fieldKey, field]) => (
                                  <Button
                                    key={fieldKey}
                                    variant={
                                      selectedKey === `${page.key}.${section.key}.${fieldKey}` ? "secondary" : "ghost"
                                    }
                                    className="justify-start h-8 font-normal w-full mb-1"
                                    onClick={() => fetchFieldResponses(page.key, section.key, fieldKey)}
                                  >
                                    {field.question || "Unnamed Field"}
                                  </Button>
                                ))}

                              {/* Fields from repeatable sections */}
                              {section.instances &&
                                section.instances.length > 0 &&
                                Object.entries(section.instances[0]).map(([fieldKey, field]) => (
                                  <Button
                                    key={fieldKey}
                                    variant={
                                      selectedKey === `${page.key}.${section.key}.${fieldKey}` ? "secondary" : "ghost"
                                    }
                                    className="justify-start h-8 font-normal w-full mb-1"
                                    onClick={() => fetchFieldResponses(page.key, section.key, fieldKey)}
                                  >
                                    {field.question || "Unnamed Field"}
                                  </Button>
                                ))}
                            </CollapsibleContent>
                          </Collapsible>
                        </div>
                      ))}
                    </CollapsibleContent>
                  </Collapsible>
                </div>
              ))}
            </ScrollArea>
          </CardContent>
        </Card>
      </div>

      {/* Response content area */}
      <div className="md:col-span-2">
        {loading ? (
          <Card className="p-6">
            <div className="flex justify-center items-center h-[400px]">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <span className="ml-2">Loading responses...</span>
            </div>
          </Card>
        ) : (
          <div>
            {selectedType === "page" && renderPageResponses()}
            {selectedType === "section" && renderSectionResponses()}
            {selectedType === "field" && renderFieldResponses()}
          </div>
        )}
      </div>
    </div>
  )
}
