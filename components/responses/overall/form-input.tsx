"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { toast } from "sonner"
import type { DashboardConfig } from "@/types/dashboard-config"
import { useParams } from "next/navigation"
import { Sparkles, Loader2 } from "lucide-react"
import { Label } from "@/components/ui/label"

interface FormInputProps {
  onDashboardGenerated: (config: DashboardConfig, formData: any) => void
}

export function FormInput({ onDashboardGenerated }: FormInputProps) {
  const params = useParams()
  const formId = params.id as string
  const [prompt, setPrompt] = useState("")
  const [isLoading, setIsLoading] = useState(false)

  const handleGenerate = async () => {
    setIsLoading(true)
    try {
      // Fetch dashboard config from AI endpoint
      const dashRes = await fetch(`${process.env.NEXT_PUBLIC_API_URL ?? ""}/api/ai/dashboard-generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ formId: formId.trim(), prompt: prompt.trim() || undefined }),
      })
      if (!dashRes.ok) {
        const err = await dashRes.json()
        throw new Error(err.error?.reason || "Failed to generate dashboard config")
      }
      const config: DashboardConfig = await dashRes.json()

      // Fetch form responses overall
      const resp = await fetch(`${process.env.NEXT_PUBLIC_API_URL ?? ""}/api/form/response`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ formId: formId.trim(), method: "overall" }),
      })
      if (!resp.ok) {
        const err = await resp.json()
        throw new Error(err.error || "Failed to fetch form responses")
      }
      const { overall: formData } = await resp.json()

      onDashboardGenerated(config, formData)
      toast.success("Dashboard generated successfully!", {
        icon: <Sparkles className="h-4 w-4 text-green-500" />,
      })
    } catch (error: any) {
      toast.error("Dashboard Generation Failed", {
        description: error.message,
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Card className="w-full max-w-xl mx-auto shadow-xl border-0 bg-gradient-to-br from-card to-muted/30">
      <CardHeader className="text-center pt-8 pb-4">
        <div className="inline-flex items-center justify-center bg-primary/10 text-primary p-3 rounded-full mb-4 mx-auto">
          <Sparkles className="h-8 w-8" />
        </div>
        <CardTitle className="text-3xl font-bold tracking-tight">Generate Insightful Dashboard</CardTitle>
        <CardDescription className="text-muted-foreground text-base mt-2">
          Let AI assist you in creating a visual summary of your form data. Optionally, provide a prompt to tailor the
          dashboard to your needs.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6 px-6 sm:px-8">
        <div className="space-y-2">
          <Label htmlFor="dashboard-prompt" className="text-sm font-medium">
            Custom Prompt (Optional)
          </Label>
          <Textarea
            id="dashboard-prompt"
            placeholder="e.g., 'Focus on user engagement metrics and response times', or 'Show me a breakdown of choices for the satisfaction survey question'"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            className="w-full min-h-[120px] text-base rounded-md border-input focus-visible:ring-primary focus-visible:ring-offset-1"
            rows={4}
          />
          <p className="text-xs text-muted-foreground">
            Leave blank for a general overview, or guide the AI for specific insights.
          </p>
        </div>
      </CardContent>
      <CardFooter className="px-6 sm:px-8 pb-8 pt-4">
        <Button
          onClick={handleGenerate}
          disabled={isLoading}
          className="w-full h-12 text-lg font-semibold bg-primary hover:bg-primary/90 text-primary-foreground transition-all duration-200 group"
          size="lg"
        >
          {isLoading ? (
            <>
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              <span>Generating...</span>
            </>
          ) : (
            <>
              <Sparkles className="mr-2 h-5 w-5 transition-transform group-hover:scale-110" />
              <span>Generate Dashboard</span>
            </>
          )}
        </Button>
      </CardFooter>
    </Card>
  )
}
