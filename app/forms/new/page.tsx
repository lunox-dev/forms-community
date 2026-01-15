"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { toast } from "@/components/ui/use-toast"
import { ArrowLeft, Upload, FileJson, Copy, Loader2, Sparkles } from "lucide-react"

// Add this after the imports
const progressAnimation = `
@keyframes progress {
  0% { width: 5%; }
  20% { width: 25%; }
  50% { width: 65%; }
  80% { width: 90%; }
  95% { width: 98%; }
  100% { width: 100%; }
}
`

export default function NewFormPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const duplicateId = searchParams.get("duplicate")
  const isDuplicating = !!duplicateId

  const [formData, setFormData] = useState({
    title: "Untitled Form",
    description: "",
  })
  const [formJson, setFormJson] = useState<any>(null)
  const [aiContext, setAiContext] = useState<string>("")
  const [activeTab, setActiveTab] = useState<string>("blank")
  const [isLoading, setIsLoading] = useState(false)
  const [isCreating, setIsCreating] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [originalFormTitle, setOriginalFormTitle] = useState<string>("")
  const [aiLoadingStage, setAiLoadingStage] = useState<string>("")
  const [aiLoadingStages] = useState([
    "Analyzing your requirements...",
    "Designing form structure...",
    "Creating intelligent fields...",
    "Optimizing user experience...",
    "Finalizing your custom form...",
  ])

  // Fetch form data if duplicating
  useEffect(() => {
    const fetchFormData = async () => {
      if (!duplicateId) return
      try {
        setIsLoading(true)
        const response = await fetch(`/api/form/build?formId=${duplicateId}`)
        if (!response.ok) throw new Error("Failed to fetch form data")
        const data = await response.json()
        setOriginalFormTitle(data.data.title || "Untitled Form")
        setFormData({
          title: `Copy of ${data.data.title || "Untitled Form"}`,
          description: data.data.description || "",
        })
        setFormJson(data.data)
      } catch (error) {
        console.error("Error fetching form to duplicate:", error)
        toast({
          title: "Error loading form",
          description: "Could not load the form to duplicate. Please try again.",
          variant: "destructive",
        })
      } finally {
        setIsLoading(false)
      }
    }
    fetchFormData()
  }, [duplicateId])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadError(null)
    const file = e.target.files?.[0]
    if (!file) return
    if (file.type !== "application/json" && !file.name.endsWith(".json")) {
      setUploadError("Please upload a valid JSON file")
      return
    }
    const reader = new FileReader()
    reader.onload = (event) => {
      try {
        const jsonData = JSON.parse(event.target?.result as string)
        if (!jsonData.title) {
          setUploadError("Invalid template format: missing title")
          return
        }
        setFormData({
          title: jsonData.title,
          description: jsonData.description || "",
        })
        setFormJson(jsonData)
        toast({
          title: "Template loaded",
          description: "The template has been successfully loaded.",
        })
      } catch (error) {
        console.error("Error parsing JSON:", error)
        setUploadError("Invalid JSON format. Please check your file and try again.")
      }
    }
    reader.readAsText(file)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      setIsCreating(true)
      let payload
      if (formJson) {
        payload = {
          data: { ...formJson, title: formData.title, description: formData.description },
          status: "draft",
        }
      } else {
        payload = {
          data: { title: formData.title, description: formData.description },
          status: "draft",
        }
      }
      const response = await fetch("/api/form/build", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || "Failed to create form")
      }
      const data = await response.json()
      router.push(`/build/${data.formId}`)
    } catch (error) {
      console.error("Error creating form:", error)
      setIsCreating(false)
      toast({
        title: "Error creating form",
        description: error instanceof Error ? error.message : "An unexpected error occurred",
        variant: "destructive",
      })
    }
  }

  const handleAIGenerate = async () => {
    if (!aiContext.trim()) {
      toast({ title: "Context required", variant: "destructive" })
      return
    }
    try {
      setIsCreating(true)

      // Cycle through loading stages
      let stageIndex = 0
      setAiLoadingStage(aiLoadingStages[0])

      const stageInterval = setInterval(() => {
        stageIndex = (stageIndex + 1) % aiLoadingStages.length
        setAiLoadingStage(aiLoadingStages[stageIndex])
      }, 1500)

      // Call the AI form-generation endpoint
      const aiRes = await fetch("/api/ai/new-form", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ context: aiContext }),
      })

      clearInterval(stageInterval)

      if (!aiRes.ok) {
        const err = await aiRes.json()
        throw new Error(err.error?.reason || "AI generation failed")
      }
      const aiJson = await aiRes.json()

      setAiLoadingStage("Building Your Form...")

      // Build the form from the AI response
      const buildRes = await fetch("/api/form/build", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data: aiJson, status: "draft" }),
      })
      if (!buildRes.ok) {
        const err = await buildRes.json()
        throw new Error(err.error || "Form build failed")
      }
      const { formId } = await buildRes.json()
      router.push(`/build/${formId}`)
    } catch (err: any) {
      toast({
        title: "Error",
        description: err.message,
        variant: "destructive",
      })
      setIsCreating(false)
      setAiLoadingStage("")
    }
  }

  const handleCancel = () => router.back()

  return (
    <>
      <style jsx global>
        {progressAnimation}
      </style>
      <div className="container py-10 max-w-2xl">
        <Button variant="ghost" onClick={handleCancel} className="mb-6">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Forms
        </Button>

        <Card className="relative">
          <CardHeader>
            <CardTitle>{isDuplicating ? "Duplicate Form" : "Create New Form"}</CardTitle>
            {isDuplicating && originalFormTitle && (
              <p className="text-sm text-muted-foreground mt-1">Creating a copy of "{originalFormTitle}"</p>
            )}
          </CardHeader>

          <CardContent className="space-y-4 px-6">
            {!isDuplicating && (
              <Tabs value={activeTab} onValueChange={setActiveTab}>
                <TabsList className="grid grid-cols-3 mb-6">
                  <TabsTrigger value="blank">Blank Form</TabsTrigger>
                  <TabsTrigger value="template">From Template</TabsTrigger>
                  <TabsTrigger value="ai" className="relative">
                    <span className="flex items-center gap-2">
                      Generate Using AI
                      <span className="text-xs rounded-full bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 px-2 py-0.5 font-medium">
                        Beta
                      </span>
                    </span>
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="blank">
                  <p className="text-sm text-muted-foreground mb-6">
                    Create a new blank form with a custom title and description.
                  </p>
                </TabsContent>

                <TabsContent value="template">
                  <div className="mb-6">
                    <p className="text-sm text-muted-foreground mb-4">
                      Upload a JSON template file to create a form with predefined structure.
                    </p>
                    <div className="flex items-center gap-4">
                      <Input
                        type="file"
                        accept=".json,application/json"
                        onChange={handleFileUpload}
                        className="flex-1"
                      />
                      <Button variant="outline" size="icon" className="flex-shrink-0">
                        <Upload className="h-4 w-4" />
                      </Button>
                    </div>
                    {uploadError && (
                      <Alert variant="destructive" className="mt-4">
                        <AlertDescription>{uploadError}</AlertDescription>
                      </Alert>
                    )}
                    {formJson && !isDuplicating && (
                      <Alert className="mt-4 bg-green-50 border-green-200 text-green-800 dark:bg-green-900/20 dark:border-green-800 dark:text-green-300">
                        <FileJson className="h-4 w-4 mr-2" />
                        <AlertDescription>Template loaded successfully</AlertDescription>
                      </Alert>
                    )}
                  </div>
                </TabsContent>

                <TabsContent value="ai" className="space-y-4">
                  <p className="text-sm text-muted-foreground">
                    Enter the prompt or context for FormBuilderGPT to generate your form.
                  </p>
                  <Textarea
                    placeholder="e.g. Three-page feedback form for conference attendees…"
                    value={aiContext}
                    onChange={(e) => setAiContext(e.target.value)}
                    rows={6}
                  />
                  <div className="flex justify-end">
                    <Button onClick={handleAIGenerate} disabled={isCreating}>
                      {isCreating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      Generate
                    </Button>
                  </div>
                </TabsContent>
              </Tabs>
            )}

            {isDuplicating && isLoading && (
              <div className="flex justify-center items-center py-8 px-6">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <span className="ml-2">Loading form data...</span>
              </div>
            )}

            {isDuplicating && !isLoading && formJson && (
              <div className="mb-6">
                <Alert className="bg-green-50 border-green-200 text-green-800 dark:bg-green-900/20 dark:border-green-800 dark:text-green-300">
                  <Copy className="h-4 w-4 mr-2" />
                  <AlertDescription>
                    Form loaded successfully. You can customize the title and description before creating your copy.
                  </AlertDescription>
                </Alert>
              </div>
            )}

            {activeTab !== "ai" && (
              <form onSubmit={handleSubmit}>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="title">Form Title</Label>
                    <Input
                      id="title"
                      name="title"
                      value={formData.title}
                      onChange={handleChange}
                      placeholder="Enter form title"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="description">Description (optional)</Label>
                    <Textarea
                      id="description"
                      name="description"
                      value={formData.description}
                      onChange={handleChange}
                      placeholder="Enter form description"
                      rows={4}
                    />
                  </div>
                </div>
              </form>
            )}
          </CardContent>
          {isCreating && activeTab === "ai" && (
            <div className="absolute inset-0 bg-white/95 dark:bg-gray-900/95 backdrop-blur-sm flex flex-col items-center justify-center z-50 rounded-lg">
              <div className="text-center space-y-6 max-w-xs mx-auto px-4">
                <div className="relative flex justify-center">
                  {/* Main spinning circle */}
                  <div className="w-20 h-20 border-4 border-primary/10 border-t-primary rounded-full animate-spin"></div>

                  {/* Sparkle animations */}
                  <Sparkles
                    className="absolute text-primary w-6 h-6 animate-pulse"
                    style={{
                      top: "0px",
                      right: "15%",
                      animationDuration: "2s",
                    }}
                  />
                  <Sparkles
                    className="absolute text-primary w-4 h-4 animate-pulse"
                    style={{
                      bottom: "10%",
                      left: "15%",
                      animationDuration: "1.5s",
                      animationDelay: "0.5s",
                    }}
                  />
                  <Sparkles
                    className="absolute text-primary w-5 h-5 animate-pulse"
                    style={{
                      top: "30%",
                      left: "5%",
                      animationDuration: "2.5s",
                      animationDelay: "0.2s",
                    }}
                  />

                  {/* Center AI icon */}
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Sparkles className="h-8 w-8 text-primary animate-pulse" />
                  </div>
                </div>

                <div className="space-y-3">
                  <h3 className="text-xl font-semibold text-primary">AI Form Generator</h3>
                  <div className="bg-primary/10 rounded-lg py-2 px-4">
                    <p className="text-sm font-medium text-primary">{aiLoadingStage}</p>
                  </div>

                  {/* Progress bar */}
                  <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-1.5 overflow-hidden">
                    <div
                      className="bg-primary h-full rounded-full animate-pulse"
                      style={{
                        width: "100%",
                        animation: "progress 8s ease-in-out infinite",
                      }}
                    ></div>
                  </div>
                </div>
              </div>
            </div>
          )}
          {activeTab !== "ai" && (
            <CardFooter className="flex justify-between px-6">
              <Button type="button" variant="outline" onClick={handleCancel}>
                Cancel
              </Button>
              <Button type="submit" disabled={isCreating || (isDuplicating && !formJson)} onClick={handleSubmit}>
                {isCreating ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {isDuplicating ? "Duplicating..." : "Creating..."}
                  </>
                ) : isDuplicating ? (
                  "Duplicate Form"
                ) : (
                  "Create Form"
                )}
              </Button>
            </CardFooter>
          )}
        </Card>
      </div>
    </>
  )
}
