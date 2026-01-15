"use client"

import { useRouter } from "next/navigation"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { FileQuestion, AlertCircle, ArrowLeft, Plus, ShieldAlert, LogIn } from "lucide-react"

// NotFound Component
interface NotFoundProps {
  formId: string
  isGenericError?: boolean
  errorMessage?: string
}

export function NotFound({ formId, isGenericError = false, errorMessage }: NotFoundProps) {
  const router = useRouter()

  // Determine if this is a generic error or specifically a not found error
  const title = isGenericError ? "Error Loading Form" : "Form Not Found"
  const message = isGenericError
    ? errorMessage || "An unexpected error occurred while loading the form."
    : "We couldn't find the form you're looking for. It may have been deleted or the ID is incorrect."

  // Set appropriate colors and icon based on error type
  const iconColor = isGenericError ? "text-red-500" : "text-primary"
  const bgColor = isGenericError ? "bg-red-50" : "bg-primary/10"
  const borderColor = isGenericError ? "border-red-200" : "border-primary/20"
  const headingColor = isGenericError ? "text-red-700" : "text-primary-foreground"
  const dividerColor = isGenericError ? "bg-red-200" : "bg-primary/20"
  const primaryBtnColor = isGenericError
    ? "bg-red-600 hover:bg-red-700 text-white"
    : "bg-primary hover:bg-primary/90 text-primary-foreground"

  const Icon = isGenericError ? AlertCircle : FileQuestion

  return (
    <div className="container py-12 flex items-center justify-center">
      <Card className={`w-full max-w-md ${borderColor} shadow-lg`}>
        <CardContent className="pt-6 pb-6">
          <div className="flex flex-col items-center text-center mb-6">
            <div className={`p-4 rounded-full ${bgColor} mb-4`}>
              <Icon className={`h-10 w-10 ${iconColor}`} />
            </div>
            <h2 className={`text-2xl font-bold ${headingColor} mb-2`}>{title}</h2>
            <p className="text-gray-600 mb-4">{message}</p>
            <div className={`w-16 h-1 ${dividerColor} rounded mb-4`}></div>
            <p className="text-sm text-gray-500 bg-muted p-3 rounded-md border border-border w-full">
              <code>ID: {formId}</code>
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <Button variant="outline" className="border-border" onClick={() => router.back()}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Go Back
            </Button>
            <Button className={primaryBtnColor} onClick={() => router.push("/forms")}>
              View All Forms
            </Button>
            {!isGenericError && (
              <Button className="bg-green-600 hover:bg-green-700 text-white" onClick={() => router.push("/forms/new")}>
                <Plus className="h-4 w-4 mr-2" />
                Create New Form
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

// NoPermission Component
interface NoPermissionProps {
  formId: string
  message?: string
}

export function NoPermission({ formId, message }: NoPermissionProps) {
  const router = useRouter()

  return (
    <div className="container py-12 flex items-center justify-center">
      <Card className="w-full max-w-md border-secondary/20 shadow-lg">
        <CardContent className="pt-6 pb-6">
          <div className="flex flex-col items-center text-center mb-6">
            <div className="p-4 rounded-full bg-secondary/10 mb-4">
              <ShieldAlert className="h-10 w-10 text-secondary" />
            </div>
            <h2 className="text-2xl font-bold text-secondary mb-2">Access Denied</h2>
            <p className="text-gray-600 mb-4">
              {message || "You don't have permission to access this form. Please contact the form owner for access."}
            </p>
            <div className="w-16 h-1 bg-secondary/20 rounded mb-4"></div>
            <p className="text-sm text-gray-500 bg-muted p-3 rounded-md border border-border w-full">
              <code>ID: {formId}</code>
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <Button variant="outline" className="border-border" onClick={() => router.back()}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Go Back
            </Button>
            <Button
              className="bg-secondary hover:bg-secondary/90 text-secondary-foreground"
              onClick={() => router.push("/forms")}
            >
              View Your Forms
            </Button>
            <Button
              className="bg-accent hover:bg-accent/90 text-accent-foreground"
              onClick={() => router.push("/login")}
            >
              <LogIn className="h-4 w-4 mr-2" />
              Sign In
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

