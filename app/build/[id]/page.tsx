"use client"

import { useState, useEffect } from "react"
import { useParams } from "next/navigation"
import { Skeleton } from "@/components/ui/skeleton"
import Builder from "@/components/build/editor/builder"
import { NotFound, NoPermission } from "@/components/common/shared/error-states"
import { nanoid } from "nanoid"
import { generateKey } from "@/lib/utils"
import type { FormStructure } from "@/lib/block-types"

// Update the FormData interface to include the new fields for currentUser
interface FormData {
  formId: string
  data: any
  status: string
  maxResponses: number | null
  submissionDeadline: string | null
  lastSaved: string
  url: string | null
  sharedUsers?: Array<{
    user: {
      name: string
      email: string
    }
    permissions: string[]
  }>
  formUsers?: Array<{
    userId: string
    name: string
    permissions: string[]
    settings: {
      preference: {
        auto_save: boolean
      }
    }
  }>
  currentUser?: {
    permissions: string[]
    settings: {
      preferences: {
        auto_save: boolean
      }
    }
  }
}

type FormStatus = "loading" | "success" | "not_found" | "no_permission" | "error"

export default function BuildFormPage() {
  const params = useParams()
  const formId = params.id as string

  const [formData, setFormData] = useState<FormData | null>(null)
  const [initialFormStructure, setInitialFormStructure] = useState<FormStructure | null>(null)
  const [status, setStatus] = useState<FormStatus>("loading")
  const [errorMessage, setErrorMessage] = useState<string>("")

  useEffect(() => {
    const fetchFormData = async () => {
      try {
        setStatus("loading")
        const response = await fetch(`/api/form/build?formId=${formId}`)

        if (!response.ok) {
          const errorData = await response.json()
          const errorMessage = errorData.error || "Failed to fetch form data"

          // Determine error type
          if (
            errorMessage.toLowerCase().includes("not found") ||
            errorMessage.toLowerCase().includes("doesn't exist")
          ) {
            setStatus("not_found")
          } else if (
            errorMessage.toLowerCase().includes("permission") ||
            errorMessage.toLowerCase().includes("access denied") ||
            errorMessage.toLowerCase().includes("unauthorized") ||
            errorMessage.toLowerCase().includes("not authorized")
          ) {
            setStatus("no_permission")
          } else {
            setStatus("error")
          }

          setErrorMessage(errorMessage)
          // Don't throw an error, just return to exit the function
          return
        }

        const data = await response.json()
        setFormData(data)

        // In the useEffect where you fetch form data, update the initialFormStructure to include currentUser
        if (data.data) {
          const formStructure: FormStructure = {
            id: data.formId,
            key: data.formId,
            title: data.data.title || "Untitled Form",
            description: data.data.description || "",
            status: data.status,
            lastSaved: data.lastSaved,
            url: data.url,
            sharedUsers: data.sharedUsers || [],
            formUsers: data.formUsers || [],
            currentUser: data.currentUser,
            settings: data.data.settings || {
              apiIntegration: false,
              webhook: false,
              pdfVerify: false,
              confirmationEmail: false,
            },
            theme: data.data.theme || {
              primary: "hsl(var(--primary))",
              secondary: "hsl(var(--secondary))",
              accent: "hsl(var(--accent))",
              background: "hsl(var(--background))",
              text: "hsl(var(--foreground))",
              name: "Default Theme",
            },
            pages: convertApiPagesToFormBuilderPages(data.data.pages || []),
            submissionDeadline: data.submissionDeadline,
            maxResponses: data.maxResponses,
          }

          setInitialFormStructure(formStructure)
          setStatus("success")
        }
      } catch (error) {
        console.error("Error fetching form:", error)

        // Extract the clean error message from the error
        let errorMessage = error instanceof Error ? error.message : "An unexpected error occurred"

        // Handle stack trace format errors like "Error: Form not found at BuildFormPage..."
        if (errorMessage.includes("at BuildFormPage")) {
          // Extract just the error message part before the stack trace
          const match = errorMessage.match(/Error:\s*([^(]+)/)
          if (match && match[1]) {
            errorMessage = match[1].trim()
          }
        }

        // Set status based on the error message
        if (errorMessage.toLowerCase().includes("form not found") || errorMessage.toLowerCase().includes("not found")) {
          setStatus("not_found")
        } else if (
          errorMessage.toLowerCase().includes("permission") ||
          errorMessage.toLowerCase().includes("access denied") ||
          errorMessage.toLowerCase().includes("not authorized") ||
          errorMessage.toLowerCase().includes("unauthorized")
        ) {
          setStatus("no_permission")
        } else {
          setStatus("error")
        }

        setErrorMessage(errorMessage)
        // No need to re-throw the error
      }
    }

    if (formId) {
      fetchFormData()
    }

    // Only include formId in the dependency array to prevent infinite fetches
  }, [formId])

  // Function to convert API pages format to FormBuilder pages format
  const convertApiPagesToFormBuilderPages = (apiPages: any[]) => {
    return apiPages.map((page) => ({
      id: nanoid(),
      key: page.key || generateKey(),
      title: page.name || "Untitled Page",
      description: page.description || "",
      sections: Array.isArray(page.sections)
        ? page.sections.map((section) => ({
            id: nanoid(),
            key: section.key || generateKey(),
            title: section.name || "Untitled Section",
            description: section.description || "",
            collapsed: false,
            repeatable: section.repeatable || false,
            minInstances: section.minInstances,
            maxInstances: section.maxInstances,
            instanceLabel: section.instanceLabel,
            blocks: Array.isArray(section.fields)
              ? section.fields.map((field) => ({
                  id: nanoid(),
                  key: field.key || generateKey(),
                  type: mapJsonTypeToBlockType(field.type),
                  label: field.question || "Untitled Question",
                  required: field.required || false,
                  helpText: field.help || "",
                  placeholder: field.placeholder,
                  options: field.options?.values || [],
                  validationType: field.validation?.type,
                  minChars: field.validation?.min,
                  maxChars: field.maxChars,
                  regexPattern: field.validation?.pattern,
                  invalidMessage: field.validation?.message,
                  hasOtherOption: field.otherOption?.include,
                  otherOptionRegex: field.otherOption?.validation?.pattern,
                  otherOptionInvalidMessage: field.otherOption?.validation?.message,
                  useRichText: field.richText === true,
                  displayMethod: field.displayMethod,
                  fileTypes: field.validation?.fileTypes?.join(", "),
                  maxFileSize: field.validation?.maxSizeMB?.toString(),
                  maxApiFields: field.options?.fetch?.maxFields || 10,
                  apiFetch: field.options?.fetch
                    ? {
                        url: field.options.fetch.url || "",
                        method: field.options.fetch.method || "GET",
                        body: field.options.fetch.body || "",
                        responsePath: field.options.fetch.responsePath || "",
                        labelPath: field.options.fetch.labelPath || "",
                        valuePath: field.options.fetch.valuePath || "",
                        enabled: true,
                        authHeader: field.options.fetch.authHeader || "",
                      }
                    : undefined,
                }))
              : [],
          }))
        : [
            {
              id: nanoid(),
              key: generateKey(),
              title: "Section 1",
              description: "",
              blocks: [],
              collapsed: false,
            },
          ],
    }))
  }

  // Helper function to map JSON types to block types
  const mapJsonTypeToBlockType = (jsonType: string) => {
    switch (jsonType) {
      case "text":
        return "text"
      case "textarea":
        return "textarea"
      case "radio":
        return "multipleChoice"
      case "checkbox":
        return "checkbox"
      case "date":
        return "date"
      case "file":
        return "file"
      default:
        return "text" // Default to text if unknown
    }
  }

  // Save form data function to pass to the Builder component
  const saveFormData = async (formStructure: FormStructure, autoSaveEnabled?: boolean) => {
    try {
      // Convert FormBuilder structure to API format
      const apiData = {
        title: formStructure.title,
        description: formStructure.description,
        theme: formStructure.theme, // Ensure we're passing the complete theme object
        pages: formStructure.pages.map((page) => ({
          name: page.title,
          key: page.key,
          sections: page.sections.map((section) => ({
            name: section.title,
            key: section.key,
            description: section.description,
            repeatable: section.repeatable,
            minInstances: section.minInstances,
            maxInstances: section.maxInstances,
            instanceLabel: section.instanceLabel,
            fields: section.blocks.map((block) => {
              // Convert block to API field format
              const field: any = {
                key: block.key,
                type:
                  block.type === "multipleChoice"
                    ? "radio"
                    : block.type === "text"
                      ? "text"
                      : block.type === "textarea"
                        ? "textarea"
                        : block.type === "checkbox"
                          ? "checkbox"
                          : block.type === "date"
                            ? "date"
                            : block.type === "file"
                              ? "file"
                              : block.type,
                question: block.label,
                required: block.required,
                help: block.helpText,
                placeholder: block.placeholder,
                validation: block.validationType
                  ? {
                      type: block.validationType,
                      message: block.invalidMessage,
                      min: block.minChars,
                      max: block.maxChars,
                      pattern: block.regexPattern,
                      fileTypes: block.fileTypes?.split(",").map((t) => t.trim()),
                      maxSizeMB: block.maxFileSize ? Number.parseInt(block.maxFileSize) : undefined,
                    }
                  : undefined,
                otherOption: block.hasOtherOption
                  ? {
                      include: true,
                      validation: {
                        type: "string",
                        message: block.otherOptionInvalidMessage,
                        pattern: block.otherOptionRegex,
                      },
                    }
                  : undefined,
                richText: block.useRichText,
                displayMethod: block.displayMethod,
              }

              // Handle options based on whether they come from API or manual entry
              if (block.apiFetch?.enabled) {
                field.options = {
                  fetch: {
                    url: block.apiFetch.url,
                    method: block.apiFetch.method,
                    body: block.apiFetch.body,
                    responsePath: block.apiFetch.responsePath,
                    labelPath: block.apiFetch.labelPath,
                    valuePath: block.apiFetch.valuePath,
                    authHeader: block.apiFetch.authHeader,
                    maxFields: block.maxApiFields || 10,
                  },
                }
              } else if (block.options?.length) {
                field.options = { values: block.options }
              }

              return field
            }),
          })),
        })),
      }

      console.log("Saving form data:", JSON.stringify(apiData, null, 2))

      const response = await fetch("/api/form/build", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          formId,
          data: apiData,
          status: formStructure.status, // Ensure status is included in the payload
          auto_save: autoSaveEnabled, // Include auto_save preference
          submissionDeadline: formStructure.submissionDeadline, // Include submission deadline
          maxResponses: formStructure.maxResponses, // Include max responses
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || "Failed to save form")
      }

      // Update the form data with the latest changes
      if (formData) {
        setFormData({
          ...formData,
          data: apiData,
          status: formStructure.status,
          submissionDeadline: formStructure.submissionDeadline,
          maxResponses: formStructure.maxResponses,
          lastSaved: new Date().toISOString(),
        })
      }

      return { success: true, message: "Form saved successfully" }
    } catch (error) {
      console.error("Error saving form:", error)
      return {
        success: false,
        message: error instanceof Error ? error.message : "An unexpected error occurred",
      }
    }
  }

  // Render the appropriate component based on status
  if (status === "loading") {
    return (
      <div className="container py-8">
        <div className="mb-6">
          <Skeleton className="h-10 w-1/3" />
        </div>
        <div className="grid grid-cols-1 gap-6">
          <Skeleton className="h-[600px] w-full" />
        </div>
      </div>
    )
  }

  if (status === "not_found") {
    return <NotFound formId={formId} />
  }

  if (status === "no_permission") {
    return <NoPermission formId={formId} message={errorMessage} />
  }

  if (status === "error") {
    // For general errors, we'll also use the NotFound component but with a different message
    return <NotFound formId={formId} isGenericError={true} errorMessage={errorMessage} />
  }

  if (status === "success" && initialFormStructure) {
    return <Builder initialFormData={initialFormStructure} onSaveForm={saveFormData} />
  }

  // Fallback - should never reach here
  return null
}

