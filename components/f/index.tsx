"use client"

import type React from "react"
import { useState, useEffect, useCallback } from "react"
import { useSearchParams } from "next/navigation"
import FormRender from "@/components/render/form/index"
import { Skeleton } from "@/components/ui/skeleton"
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { CheckCircle2, AlertTriangle, Clock, Lock, Loader2 } from "lucide-react"
import type { FormStructure, Block, ApiFetchConfig } from "@/lib/block-types"

interface FormRendererProps {
  slug: string
}

type FormStatus = "loading" | "success" | "error" | "submitted" | "deadline_passed" | "max_responses" | "not_published"

export default function FormRenderer({ slug }: FormRendererProps) {
  const [form, setForm] = useState<FormStructure | null>(null)
  const [status, setStatus] = useState<FormStatus>("loading")
  const [errorMessage, setErrorMessage] = useState<string>("")
  const [formValues, setFormValues] = useState<Record<string, any>>({})
  const [validationErrors, setValidationErrors] = useState<Record<string, string | null>>({})
  const [currentPageIndex, setCurrentPageIndex] = useState(0)
  const [sectionInstances, setSectionInstances] = useState<Record<string, number>>({})
  const [submitting, setSubmitting] = useState(false)
  const [currentTheme, setCurrentTheme] = useState<string>("light")
  const searchParams = useSearchParams()

  const getFullUrl = () => {
    if (typeof window === "undefined") return ""
    return window.location.href
  }

  // Helper function to properly extract API fetch configuration
  const extractApiFetchConfig = useCallback((field: any): ApiFetchConfig | undefined => {
    if (!field.options?.fetch) return undefined

    return {
      url: field.options.fetch.url || "",
      method: field.options.fetch.method || "GET",
      body: field.options.fetch.body || "",
      responsePath: field.options.fetch.responsePath || "",
      labelPath: field.options.fetch.labelPath || "",
      valuePath: field.options.fetch.valuePath || "",
      authHeader: field.options.fetch.authHeader || "",
      enabled: true,
      headers: {},
    }
  }, [])

  useEffect(() => {
    const fetchForm = async () => {
      try {
        setStatus("loading")

        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/form/fetch`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ url: getFullUrl() }),
        })

        if (!response.ok) {
          const errorData = await response.json()
          const errorMessage = errorData.error || "Failed to fetch form"

          if (errorMessage.includes("Submission deadline has passed")) {
            setStatus("deadline_passed")
          } else if (errorMessage.includes("Maximum responses reached")) {
            setStatus("max_responses")
          } else if (errorMessage.includes("Form is not published")) {
            setStatus("not_published")
          } else {
            setStatus("error")
          }
          setErrorMessage(errorMessage)
          return
        }

        const data = await response.json()
        console.log("API Response:", data)

        if (data.data) {
          const formStructure: FormStructure = transformApiResponseToFormStructure(data)
          console.log("Transformed form structure:", formStructure)
          setForm(formStructure)
          setStatus("success")
        } else {
          setStatus("error")
          setErrorMessage("Invalid form data received")
        }
      } catch (error) {
        console.error("Error fetching form:", error)
        setStatus("error")
        setErrorMessage("An unexpected error occurred while fetching the form")
      }
    }

    fetchForm()
  }, [slug])

  useEffect(() => {
    if (typeof window !== "undefined") {
      const isDark = document.documentElement.classList.contains("dark")
      setCurrentTheme(isDark ? "dark" : "light")

      const observer = new MutationObserver((mutations) => {
        mutations.forEach((mutation) => {
          if (mutation.type === "attributes" && mutation.attributeName === "class") {
            const isDark = document.documentElement.classList.contains("dark")
            setCurrentTheme(isDark ? "dark" : "light")
          }
        })
      })

      observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["class"],
      })

      return () => {
        observer.disconnect()
      }
    }
  }, [])

  useEffect(() => {
    console.log("Current form values:", formValues)
  }, [formValues])

  // Transform API response to match our FormStructure format
  const transformApiResponseToFormStructure = (apiResponse: any): FormStructure => {
    const { data, url } = apiResponse

    const formStructure: FormStructure = {
      id: url.split("/").pop() || "form-id",
      key: url.split("/").pop() || "form-key",
      title: data.title || "Untitled Form",
      description: data.description || "",
      pages: [],
      settings: data.settings || {
        apiIntegration: false,
        webhook: false,
        pdfVerify: false,
        confirmationEmail: false,
      },
      theme: data.theme || {
        primary: "hsl(var(--primary))",
        secondary: "hsl(var(--secondary))",
        accent: "hsl(var(--accent))",
        background: "hsl(var(--background))",
        text: "hsl(var(--foreground))",
        name: "Default Theme",
      },
      url: url,
    }

    if (data.pages && Array.isArray(data.pages)) {
      formStructure.pages = data.pages.map((page: any, pageIndex: number) => {
        const pageId = page.key || `page-${pageIndex}`
        const sections =
          page.sections && Array.isArray(page.sections)
            ? page.sections.map((section: any, sectionIndex: number) => {
                const sectionId = section.key || `section-${pageIndex}-${sectionIndex}`
                const blocks =
                  section.fields && Array.isArray(section.fields)
                    ? section.fields.map((field: any, fieldIndex: number) => {
                        const blockId = field.key || `block-${pageIndex}-${sectionIndex}-${fieldIndex}`
                        let blockType = field.type
                        if (field.type === "radio") blockType = "multipleChoice"

                        // Extract API fetch configuration if present
                        const apiFetch = extractApiFetchConfig(field)

                        // Create example data from API fetch config if available
                        const exampleApiData =
                          field.options?.values ||
                          (field.type === "radio" || field.type === "checkbox" ? ["Option 1", "Option 2"] : undefined)

                        const block: Block = {
                          id: blockId,
                          key: field.key || blockId,
                          type: blockType,
                          label: field.question,
                          helpText: field.help,
                          required: field.required,
                          placeholder: field.placeholder,
                          apiFetch: apiFetch,
                          exampleApiData: exampleApiData,
                          displayMethod: field.displayMethod,
                          maxApiFields: field.options?.fetch?.maxFields || 10,
                        }

                        if (field.type === "text" || field.type === "textarea") {
                          if (field.validation) {
                            if (field.validation.type === "email") {
                              block.validationType = "email"
                            } else if (field.validation.type === "phone") {
                              block.validationType = "phone"
                            } else if (field.validation.type === "url") {
                              block.validationType = "url"
                            }
                            if (field.validation.min) {
                              block.minChars = field.validation.min
                            }
                            if (field.validation.max) {
                              block.maxChars = field.validation.max
                            }
                            if (field.validation.message) {
                              block.invalidMessage = field.validation.message
                            }
                          }
                          if (field.type === "textarea" && field.richText) {
                            block.useRichText = field.richText
                          }
                        } else if (field.type === "radio" || field.type === "checkbox") {
                          if (field.options?.values) {
                            block.options = field.options.values
                          } else if (!apiFetch) {
                            block.options = ["Option 1", "Option 2"]
                          }

                          if (field.otherOption?.include) {
                            block.hasOtherOption = true
                            if (field.otherOption.validation) {
                              block.otherOptionRegex = field.otherOption.validation.pattern
                              block.otherOptionInvalidMessage = field.otherOption.validation.message
                            }
                          }

                          if (field.type === "radio" && field.displayMethod) {
                            block.displayMethod = field.displayMethod
                          }
                        }

                        return block
                      })
                    : []
                return {
                  id: sectionId,
                  key: section.key || sectionId,
                  title: section.name,
                  description: section.description || "",
                  blocks: blocks,
                  repeatable: section.repeatable || false,
                  minInstances: section.minInstances,
                  maxInstances: section.maxInstances,
                  instanceLabel: section.instanceLabel,
                }
              })
            : []
        return {
          id: pageId,
          key: page.key || pageId,
          title: page.name,
          description: page.description || "",
          sections: sections,
        }
      })
    }

    console.log("Transformed form structure:", formStructure)
    return formStructure
  }

  // Modified processFormValues to use instance numbers as keys instead of an array.
  const processFormValues = () => {
    const processedValues: Record<string, any> = { pages: [] }
    if (form?.pages && form.pages.length > 0) {
      form.pages.forEach((page) => {
        const pageData: any = {
          key: page.key, // Use page key for backend mapping.
          // Omit title at page level if not needed.
          sections: [],
        }
        if (page.sections && page.sections.length > 0) {
          page.sections.forEach((section) => {
            if (section.repeatable) {
              // For repeatable sections, build an object keyed by instance number.
              const instanceCount = sectionInstances[section.id] || 1
              const instancesObj: Record<string, any> = {}
              for (let i = 0; i < instanceCount; i++) {
                // Use i+1 as the instance key.
                const instanceKey = String(i + 1)
                const instanceFields: Record<string, any> = {}
                if (section.blocks && section.blocks.length > 0) {
                  section.blocks.forEach((block) => {
                    const blockId = `${block.id}-${i}`
                    // Handle checkbox arrays properly
                    if (block.type === "checkbox" && Array.isArray(formValues[blockId])) {
                      instanceFields[block.key || block.id] = formValues[blockId].join(",")
                    } else {
                      instanceFields[block.key || block.id] = formValues[blockId] || null
                    }
                  })
                }
                instancesObj[instanceKey] = instanceFields
              }
              pageData.sections.push({
                key: section.key || section.id,
                fields: instancesObj,
              })
            } else {
              // Non-repeatable section: simply send field values as an object.
              const sectionData: any = {
                key: section.key || section.id,
                fields: {},
              }
              if (section.blocks && section.blocks.length > 0) {
                section.blocks.forEach((block) => {
                  // Handle checkbox arrays properly
                  if (block.type === "checkbox" && Array.isArray(formValues[block.id])) {
                    sectionData.fields[block.key || block.id] = formValues[block.id].join(",")
                  } else {
                    sectionData.fields[block.key || block.id] = formValues[block.id] || null
                  }
                })
              }
              pageData.sections.push(sectionData)
            }
          })
        }
        processedValues.pages.push(pageData)
      })
    }
    return processedValues
  }

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form) return

    const isValid = validateForm()
    if (!isValid) return

    try {
      setSubmitting(true)
      const processedValues = processFormValues()

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/form/submit`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        // Send only URL and processed data (no formId or client-generated metadata)
        body: JSON.stringify({
          url: form.url,
          data: processedValues,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || "Failed to submit form")
      }

      setStatus("submitted")
      setFormValues({})
    } catch (error) {
      console.error("Error submitting form:", error)
      setErrorMessage(error instanceof Error ? error.message : "An error occurred while submitting the form")
      setStatus("error")
    } finally {
      setSubmitting(false)
    }
  }

  const validateForm = () => {
    let isValid = true
    const newErrors: Record<string, string | null> = {}
    if (form?.pages && form.pages.length > 0) {
      form.pages.forEach((page) => {
        if (page.sections && page.sections.length > 0) {
          page.sections.forEach((section) => {
            if (section.repeatable) {
              const instanceCount = sectionInstances[section.id] || 1
              for (let i = 0; i < instanceCount; i++) {
                if (section.blocks && section.blocks.length > 0) {
                  section.blocks.forEach((block) => {
                    const blockId = `${block.id}-${i}`
                    const value = formValues[blockId]
                    console.log(`Validating field: ${blockId}, value: ${value}, required: ${block.required}`)
                    if (block.required && (value === undefined || value === null || value === "")) {
                      newErrors[blockId] = "This field is required"
                      isValid = false
                    }
                  })
                }
              }
            } else {
              if (section.blocks && section.blocks.length > 0) {
                section.blocks.forEach((block) => {
                  const value = formValues[block.id]
                  console.log(`Validating field: ${block.id}, value: ${value}, required: ${block.required}`)
                  if (block.required && (value === undefined || value === null || value === "")) {
                    newErrors[block.id] = "This field is required"
                    isValid = false
                  }
                })
              }
            }
          })
        }
      })
    }
    setValidationErrors(newErrors)
    return isValid
  }

  const validateCurrentPage = () => {
    if (!form?.pages || form.pages.length === 0 || currentPageIndex >= form.pages.length) {
      return true
    }
    const currentPage = form.pages[currentPageIndex]
    let isValid = true
    const newErrors: Record<string, string | null> = {}
    if (currentPage.sections && currentPage.sections.length > 0) {
      currentPage.sections.forEach((section) => {
        if (section.repeatable) {
          const instanceCount = sectionInstances[section.id] || 1
          for (let i = 0; i < instanceCount; i++) {
            if (section.blocks && section.blocks.length > 0) {
              section.blocks.forEach((block) => {
                const blockId = `${block.id}-${i}`
                const value = formValues[blockId]
                console.log(`Validating field: ${blockId}, value: ${value}, required: ${block.required}`)
                if (block.required && (value === undefined || value === null || value === "")) {
                  newErrors[blockId] = "This field is required"
                  isValid = false
                }
              })
            }
          }
        } else {
          if (section.blocks && section.blocks.length > 0) {
            section.blocks.forEach((block) => {
              const blockId = block.id
              const value = formValues[blockId]
              if (block.required && (value === undefined || value === null || value === "")) {
                newErrors[blockId] = "This field is required"
                isValid = false
              }
            })
          }
        }
      })
    }
    setValidationErrors(newErrors)
    return isValid
  }

  if (status === "loading") {
    return (
      <div className="container max-w-3xl mx-auto py-8 px-4">
        <Skeleton className="h-12 w-3/4 mb-4" />
        <Skeleton className="h-6 w-full mb-8" />
        <Skeleton className="h-[400px] w-full rounded-lg" />
      </div>
    )
  }

  if (status === "error") {
    return (
      <div className="container max-w-3xl mx-auto py-8 px-4">
        <Alert variant="destructive" className="mb-4">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{errorMessage || "An error occurred while loading the form"}</AlertDescription>
        </Alert>
        <Button onClick={() => window.location.reload()}>Try Again</Button>
      </div>
    )
  }

  if (status === "deadline_passed") {
    return (
      <div className="container max-w-3xl mx-auto py-8 px-4">
        <Alert className="mb-4 border-amber-200 bg-amber-50 dark:bg-amber-900/20 dark:border-amber-800">
          <Clock className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          <AlertTitle className="text-amber-800 dark:text-amber-400">Submission Deadline Passed</AlertTitle>
          <AlertDescription className="text-amber-700 dark:text-amber-300">
            The deadline for submitting responses to this form has passed.
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  if (status === "max_responses") {
    return (
      <div className="container max-w-3xl mx-auto py-8 px-4">
        <Alert className="mb-4 border-amber-200 bg-amber-50 dark:bg-amber-900/20 dark:border-amber-800">
          <Lock className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          <AlertTitle className="text-amber-800 dark:text-amber-400">Maximum Responses Reached</AlertTitle>
          <AlertDescription className="text-amber-700 dark:text-amber-300">
            This form has reached its maximum number of allowed responses.
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  if (status === "not_published") {
    return (
      <div className="container max-w-3xl mx-auto py-8 px-4">
        <Alert className="mb-4 border-amber-200 bg-amber-50 dark:bg-amber-900/20 dark:border-amber-800">
          <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          <AlertTitle className="text-amber-800 dark:text-amber-400">Form Not Available</AlertTitle>
          <AlertDescription className="text-amber-700 dark:text-amber-300">
            This form is not currently published or available for submissions.
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  if (status === "submitted") {
    return (
      <div className="container max-w-3xl mx-auto py-8 px-4">
        <Alert className="mb-4 border-green-200 bg-green-50 dark:bg-green-900/20 dark:border-green-800">
          <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400" />
          <AlertTitle className="text-green-800 dark:text-green-400">Form Submitted</AlertTitle>
          <AlertDescription className="text-green-700 dark:text-green-300">
            Thank you! Your response has been submitted successfully.
          </AlertDescription>
        </Alert>
        {form?.settings?.confirmationEmail && (
          <p className="text-center text-muted-foreground mt-4">A confirmation email will be sent to you shortly.</p>
        )}
      </div>
    )
  }

  return (
    <div
      className="min-h-screen w-full"
      style={{
        backgroundColor:
          form?.theme?.[currentTheme === "dark" ? "dark" : "light"]?.background ||
          (currentTheme === "dark" ? "#1a1a1a" : "#ffffff"),
      }}
    >
      <div className="container max-w-3xl mx-auto py-8 px-4 relative">
        {submitting && (
          <div className="absolute inset-0 bg-background/80 flex items-center justify-center z-50">
            <div className="bg-card p-6 rounded-lg shadow-lg flex flex-col items-center">
              <Loader2 className="h-8 w-8 animate-spin text-primary mb-4" />
              <p className="text-lg font-medium">Submitting your response...</p>
              <p className="text-sm text-muted-foreground">Please don't close this page.</p>
            </div>
          </div>
        )}

        {form && (
          <form onSubmit={handleFormSubmit}>
            <FormRender
              form={form}
              isEndUserView={true}
              formValues={formValues}
              setFormValues={setFormValues}
              validationErrors={validationErrors}
              setValidationErrors={setValidationErrors}
              currentPageIndex={currentPageIndex}
              setCurrentPageIndex={setCurrentPageIndex}
              sectionInstances={sectionInstances}
              setSectionInstances={setSectionInstances}
              validateCurrentPage={validateCurrentPage}
              onSubmit={handleFormSubmit}
              ignoreValidations={false} // Validations enabled
            />
          </form>
        )}
      </div>
    </div>
  )
}
