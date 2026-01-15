"use client"

import type React from "react"
import { useState, useEffect, useMemo, useCallback, useRef } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"
import type { FormStructure, Block } from "@/lib/block-types"
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert"
import { AlertTriangle } from "lucide-react"
import { useTheme } from "next-themes"

// Import components - ASSUMING THESE ARE DEFAULT EXPORTS IN THEIR FILES
import { FormThemeToggle } from "./components/FormThemeToggleRender"
import { TextRender } from "./components/TextRender"
import { TextareaRender } from "./components/TextareaRender"
import { CheckboxRender } from "./components/CheckboxRender" // This one is a named export
import { CheckboxRender as MultipleChoiceRender } from "./components/MultipleChoiceRender"
import { DateRender } from "./components/DateRender"
import { FileRender } from "./components/FileRender"
import { RepeatableSectionRender } from "./components/RepeatableSectionRender"

// Import utilities
import { validateField } from "./utils/validation"
import { getDefaultThemeValues, getFormTheme } from "./utils/theme"

// Add a type for validation errors
type ValidationErrors = Record<string, string | null>

// Helper validation functions
const isValidEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
const isValidUrl = (url: string) => {
  try {
    new URL(url)
    return true
  } catch {
    return false
  }
}
const isValidPhone = (phone: string) => /^[+]?[(]?[0-9]{3}[)]?[-\s.]?[0-9]{3}[-\s.]?[0-9]{4,6}$/.test(phone)
const isValidNumber = (num: string) => !isNaN(Number(num))

// Updated FormRenderProps interface
interface FormRenderProps {
  form: FormStructure
  className?: string
  isEndUserView?: boolean
  ignoreValidations?: boolean
  formValues?: Record<string, any>
  setFormValues?: React.Dispatch<React.SetStateAction<Record<string, any>>>
  validationErrors?: Record<string, string | null>
  setValidationErrors?: React.Dispatch<React.SetStateAction<Record<string, string | null>>>
  currentPageIndex?: number
  setCurrentPageIndex?: React.Dispatch<React.SetStateAction<number>>
  sectionInstances?: Record<string, number>
  setSectionInstances?: React.Dispatch<React.SetStateAction<Record<string, number>>>
  validateCurrentPage?: () => boolean
  onSubmit?: (e: React.FormEvent) => void
}

// Modified FormRender Component (using internal state)
export default function FormRender({
  form,
  className,
  isEndUserView = true,
  ignoreValidations = false,
  formValues: initialFormValues = {},
  setFormValues: setExternalFormValues,
  validationErrors: initialValidationErrors = {},
  setValidationErrors: setExternalValidationErrors,
  currentPageIndex: initialCurrentPageIndex = 0,
  setCurrentPageIndex: setExternalCurrentPageIndex,
  sectionInstances: externalSectionInstances = {},
  setSectionInstances: externalSetSectionInstances,
  validateCurrentPage = () => true,
  onSubmit = () => {},
}: FormRenderProps) {
  // Use internal state for form values, validation errors and current page index if external state is not provided
  const [internalFormValues, setInternalFormValues] = useState<Record<string, any>>(initialFormValues)
  const [internalValidationErrors, setInternalValidationErrors] =
    useState<Record<string, string | null>>(initialValidationErrors)
  const [internalCurrentPageIndex, setInternalCurrentPageIndex] = useState<number>(initialCurrentPageIndex)
  const [internalSectionInstances, setInternalSectionInstances] = useState<Record<string, number>>({})

  // Determine which state to use based on whether external state setters are provided
  const actualFormValues = setExternalFormValues ? initialFormValues : internalFormValues
  const actualSetFormValues = setExternalFormValues ? setExternalFormValues : setInternalFormValues
  const actualValidationErrors = setExternalValidationErrors ? initialValidationErrors : internalValidationErrors
  const actualSetValidationErrors = setExternalValidationErrors
    ? setExternalValidationErrors
    : setInternalValidationErrors
  const actualCurrentPageIndex = setExternalCurrentPageIndex ? initialCurrentPageIndex : internalCurrentPageIndex
  const actualSetCurrentPageIndex = setExternalCurrentPageIndex
    ? setExternalCurrentPageIndex
    : setInternalCurrentPageIndex

  // Use either the internal or external state based on what's available
  const actualSectionInstances =
    Object.keys(externalSectionInstances).length > 0 ? externalSectionInstances : internalSectionInstances

  // Function to update both internal and external state
  const actualSetSectionInstances = useCallback(
    (newInstances: Record<string, number> | ((prev: Record<string, number>) => Record<string, number>)) => {
      // Update internal state
      setInternalSectionInstances(typeof newInstances === "function" ? newInstances : () => newInstances)

      // Only try to update external state if it's not the default empty function
      if (externalSetSectionInstances) {
        externalSetSectionInstances(newInstances)
      }
    },
    [externalSetSectionInstances],
  )

  const [isMounted, setIsMounted] = useState(false)
  const [debugCounter, setDebugCounter] = useState(0)

  // ▶ THEME FIX: use resolvedTheme to detect system light/dark
  const { theme: themeMode, resolvedTheme } = useTheme()
  const currentThemeMode = resolvedTheme ?? themeMode
  const themeKey = currentThemeMode === "dark" ? "dark" : "light"

  useEffect(() => {
    setIsMounted(true)
  }, [])

  // Initialize section instances
  const initialInstances = useRef<Record<string, number>>({}).current
  useEffect(() => {
    if (!isMounted) return

    if (form.pages && form.pages.length > 0) {
      form.pages.forEach((page) => {
        if (page.sections && page.sections.length > 0) {
          page.sections.forEach((section) => {
            if (section.repeatable) {
              initialInstances[section.id] = Math.max(section.minInstances || 0, 1)
            }
          })
        }
      })
    }

    // Only set if we don't already have values and we're mounted
    if (Object.keys(internalSectionInstances).length === 0) {
      setInternalSectionInstances(initialInstances)
    }
  }, [form, isMounted, internalSectionInstances, initialInstances])

  // Debug logging for section instances changes
  useEffect(() => {
    if (isMounted) {
      console.log("Section instances changed:", actualSectionInstances)
    }
  }, [actualSectionInstances, isMounted])

  const defaultThemeValues = useMemo(() => getDefaultThemeValues(themeKey), [themeKey])

  const themeObject = form.theme
  const themeModeObject = useMemo(() => {
    return form.theme ? form.theme[themeKey] || form.theme : {}
  }, [form.theme, themeKey])

  const formTheme = useMemo(
    () => getFormTheme(themeModeObject, defaultThemeValues),
    [themeModeObject, defaultThemeValues],
  )

  if (!form.pages || form.pages.length === 0) {
    return (
      <div className="p-4">
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>This form has no pages or sections.</AlertDescription>
        </Alert>
      </div>
    )
  }

  const safeCurrentPageIndex = Math.min(actualCurrentPageIndex, form.pages.length - 1)
  const currentPage = form.pages[safeCurrentPageIndex]

  // Modified handleInputChange to accept block object and ensure type consistency
  const handleInputChange = useCallback(
    (block: Block, value: any, instanceIndex?: number) => {
      const fullBlockId = block.id + (instanceIndex !== undefined ? `-${instanceIndex}` : "")
      console.log(
        `[FormRender] handleInputChange - blockId: ${fullBlockId}, blockType: ${block.type}, incoming value type: ${typeof value}, value:`,
        value,
      )

      let processedValue = value
      if (block.type === "checkbox") {
        // Ensure checkbox values are always stored as arrays
        if (!Array.isArray(value)) {
          processedValue = typeof value === "string" && value ? value.split(",") : []
          console.warn(`[FormRender] handleInputChange - Checkbox value was not an array, converting:`, processedValue)
        }
      }

      actualSetValidationErrors((prev) => ({
        ...prev,
        [fullBlockId]: null,
      }))
      actualSetFormValues((prev) => {
        const newState = {
          ...prev,
          [fullBlockId]: processedValue,
        }
        console.log(
          `[FormRender] actualSetFormValues - setting ${fullBlockId} to:`,
          processedValue,
          `(type: ${typeof processedValue}, isArray: ${Array.isArray(processedValue)})`,
        )
        return newState
      })
    },
    [actualSetFormValues, actualSetValidationErrors],
  )

  const handleFieldBlur = useCallback(
    (block: Block, instanceIndex?: number) => {
      // Use setTimeout to prevent state updates during render
      setTimeout(() => {
        const blockId = block.id + (instanceIndex !== undefined ? `-${instanceIndex}` : "")
        const value = actualFormValues[blockId]
        const error = validateField(block, value, instanceIndex, ignoreValidations)
        actualSetValidationErrors((prev) => ({
          ...prev,
          [blockId]: error,
        }))
      }, 0)
    },
    [actualFormValues, actualSetValidationErrors, ignoreValidations],
  )

  const validateCurrentPageOnPageChange = useCallback(() => {
    let isValid = true
    if (!currentPage || !currentPage.sections) return true
    currentPage.sections.forEach((section) => {
      const validateBlocks = (blocks: Block[] | undefined, instanceIndex?: number) => {
        if (!blocks) return
        blocks.forEach((block) => {
          if (ignoreValidations) return
          const blockId = block.id + (instanceIndex !== undefined ? `-${instanceIndex}` : "")
          const value: string | string[] | number | Date | null | undefined = actualFormValues[blockId]
          if (
            block.required &&
            (value === undefined || value === null || value === "" || (Array.isArray(value) && value.length === 0))
          ) {
            actualSetValidationErrors((prev) => ({
              ...prev,
              [blockId]: "This field is required",
            }))
            isValid = false
          } else {
            const error = validateField(block, value, instanceIndex, ignoreValidations)
            actualSetValidationErrors((prev) => ({
              ...prev,
              [blockId]: error,
            }))
            if (error) {
              isValid = false
            }
          }
        })
      }
      if (section.repeatable) {
        const instanceCount = actualSectionInstances[section.id] || 1
        for (let i = 0; i < instanceCount; i++) {
          validateBlocks(section.blocks, i)
        }
      } else {
        validateBlocks(section.blocks)
      }
    })
    return isValid
  }, [actualFormValues, actualSectionInstances, actualSetValidationErrors, currentPage, ignoreValidations])

  const validateForm = useCallback(() => {
    let isValid = true
    if (!form.pages) return true
    form.pages.forEach((page) => {
      if (!page.sections) return
      page.sections.forEach((section) => {
        const validateBlocks = (blocks: Block[] | undefined, instanceIndex?: number) => {
          if (!blocks) return
          blocks.forEach((block) => {
            if (ignoreValidations) return
            const blockId = block.id + (instanceIndex !== undefined ? `-${instanceIndex}` : "")
            const value: string | string[] | number | Date | null | undefined = actualFormValues[blockId]
            if (
              block.required &&
              (value === undefined || value === null || value === "" || (Array.isArray(value) && value.length === 0))
            ) {
              actualSetValidationErrors((prev) => ({
                ...prev,
                [blockId]: "This field is required",
              }))
              isValid = false
            } else {
              const error = validateField(block, value, instanceIndex, ignoreValidations)
              actualSetValidationErrors((prev) => ({
                ...prev,
                [blockId]: error,
              }))
              if (error) {
                isValid = false
              }
            }
          })
        }
        if (section.repeatable) {
          const instanceCount = actualSectionInstances[section.id] || 1
          for (let i = 0; i < instanceCount; i++) {
            validateBlocks(section.blocks, i)
          }
        } else {
          validateBlocks(section.blocks)
        }
      })
    })
    if (!isValid) {
      for (let i = 0; i < form.pages.length; i++) {
        const page = form.pages[i]
        let pageHasErrors = false
        if (page.sections) {
          page.sections.forEach((section) => {
            if (section.repeatable) {
              const instanceCount = actualSectionInstances[section.id] || 1
              for (let j = 0; j < instanceCount; j++) {
                if (section.blocks) {
                  section.blocks.forEach((block) => {
                    const blockId = block.id + `-${j}`
                    if (actualValidationErrors[blockId]) {
                      pageHasErrors = true
                    }
                  })
                }
              }
            } else {
              if (section.blocks) {
                section.blocks.forEach((block) => {
                  if (actualValidationErrors[block.id]) {
                    pageHasErrors = true
                  }
                })
              }
            }
          })
        }
        if (pageHasErrors && i !== actualCurrentPageIndex) {
          actualSetCurrentPageIndex(i)
          break
        }
      }
    }
    return isValid
  }, [
    actualCurrentPageIndex,
    actualFormValues,
    actualSectionInstances,
    actualSetCurrentPageIndex,
    actualSetValidationErrors,
    form,
    ignoreValidations,
  ])

  const renderBlockPreview = (block: Block, instanceIndex?: number) => {
    const blockId = block.id
    const fullBlockId = blockId + (instanceIndex !== undefined ? `-${instanceIndex}` : "")
    const blockValue = actualFormValues[fullBlockId] || ""
    const error = actualValidationErrors[fullBlockId]
    console.log(`Rendering block ${fullBlockId}, value:`, blockValue, "error:", error)
    const showRequired = !ignoreValidations && block.required
    return (
      <div className="space-y-2">
        <div>
          <Label className="text-base font-medium" style={{ color: formTheme.text }}>
            {block.label}
            {showRequired && <span className="text-destructive ml-1">*</span>}
          </Label>
          {block.helpText && (
            <p className="text-sm mt-1" style={{ color: formTheme.textSecondary }}>
              {block.helpText}
            </p>
          )}
        </div>
        <div className="mt-1">
          {(() => {
            switch (block.type) {
              case "text":
                return (
                  <TextRender
                    block={block}
                    theme={formTheme}
                    value={blockValue}
                    onChange={(value: string) => handleInputChange(block, value, instanceIndex)}
                    onBlur={() => handleFieldBlur(block, instanceIndex)}
                    error={error}
                  />
                )
              case "textarea":
                return (
                  <TextareaRender
                    block={{ ...block, useRichText: block.useRichText === true }}
                    theme={formTheme}
                    value={blockValue}
                    onChange={(value: string) => handleInputChange(block, value, instanceIndex)}
                    onBlur={() => handleFieldBlur(block, instanceIndex)}
                    error={error}
                  />
                )
              case "multipleChoice":
                return (
                  <MultipleChoiceRender
                    key={`multiple-choice-${blockId}-${instanceIndex || ""}`}
                    block={{
                      ...block,
                      options: block.options || ["Low", "Medium", "High"],
                    }}
                    theme={formTheme}
                    isEndUserView={isEndUserView}
                    value={blockValue}
                    onChange={(value: string) => handleInputChange(block, value, instanceIndex)}
                    onBlur={() => handleFieldBlur(block, instanceIndex)}
                    error={error}
                    instanceIndex={instanceIndex}
                    actualSetValidationErrors={actualSetValidationErrors}
                  />
                )
              case "checkbox":
                // Ensure value passed to CheckboxRender is always an array
                const checkboxValue = Array.isArray(blockValue)
                  ? blockValue
                  : typeof blockValue === "string" && blockValue
                    ? blockValue.split(",")
                    : []
                return (
                  <CheckboxRender
                    block={block}
                    theme={formTheme}
                    isEndUserView={isEndUserView}
                    value={checkboxValue} // Pass the ensured array
                    onChange={(value: string[]) => handleInputChange(block, value, instanceIndex)} // Pass block object
                    onBlur={() => handleFieldBlur(block, instanceIndex)}
                    error={error}
                  />
                )
              case "date":
                return (
                  <DateRender
                    block={block}
                    theme={formTheme}
                    value={blockValue}
                    onChange={(value: string) => handleInputChange(block, value, instanceIndex)}
                    onBlur={() => handleFieldBlur(block, instanceIndex)}
                    error={error}
                  />
                )
              case "file":
                return (
                  <FileRender
                    block={block}
                    theme={formTheme}
                    onChange={(file: File | null) => handleInputChange(block, file ? file.name : "", instanceIndex)}
                    onBlur={() => handleFieldBlur(block, instanceIndex)}
                    error={error}
                  />
                )
              default:
                return null
            }
          })()}
        </div>
      </div>
    )
  }

  if (!isMounted) {
    return <div className="p-4">Loading form...</div>
  }

  return (
    <div
      className={cn("max-w-3xl mx-auto p-6 rounded-lg", className)}
      style={{
        backgroundColor: formTheme.background,
        color: formTheme.text,
        position: "relative",
        zIndex: 1,
        maxHeight: "100%",
        overflow: "auto",
      }}
    >
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-bold" style={{ color: formTheme.text }}>
          {form.title}
        </h1>
        <FormThemeToggle />
      </div>
      {form.description && (
        <Card
          className="p-6 mb-6"
          style={{
            backgroundColor: formTheme.card,
            color: formTheme.text,
            borderColor: formTheme.primary + "40",
          }}
        >
          <p style={{ color: formTheme.textSecondary }}>{form.description}</p>
        </Card>
      )}
      <Card
        className="p-6 mb-6"
        style={{
          backgroundColor: formTheme.card,
          color: formTheme.text,
          borderColor: formTheme.border,
        }}
      >
        {currentPage.description && (
          <div className="mb-6" style={{ color: formTheme.textSecondary }}>
            {currentPage.description}
          </div>
        )}
        <div className="space-y-8">
          {currentPage.sections &&
            currentPage.sections.map((section) => (
              <div key={section.id || `section-${section.title || Math.random()}`} className="space-y-6">
                {((currentPage.sections && currentPage.sections.length > 1) || section.repeatable) &&
                  (section.title || section.description) && (
                    <div className="border-b pb-2 mb-4" style={{ borderColor: formTheme.accent + "20" }}>
                      {section.title && (
                        <h3 className="text-lg font-medium" style={{ color: formTheme.text }}>
                          {section.title}
                        </h3>
                      )}
                      {section.description && (
                        <p className="text-sm mt-1" style={{ color: formTheme.textSecondary }}>
                          {section.description}
                        </p>
                      )}
                    </div>
                  )}
                {section.repeatable ? (
                  <RepeatableSectionRender
                    section={section}
                    formTheme={formTheme}
                    actualSectionInstances={actualSectionInstances}
                    actualSetSectionInstances={actualSetSectionInstances}
                    renderBlockPreview={renderBlockPreview}
                    debugCounter={debugCounter}
                    actualSetValidationErrors={actualSetValidationErrors}
                  />
                ) : (
                  <div className="space-y-6">
                    {section.blocks &&
                      section.blocks.map((block) => (
                        <div key={block.id || `block-${Math.random()}`}>{renderBlockPreview(block)}</div>
                      ))}
                  </div>
                )}
              </div>
            ))}
        </div>
      </Card>
      <div className="flex justify-between mt-6">
        {actualCurrentPageIndex > 0 ? (
          <Button
            type="button"
            variant="outline"
            onClick={() => actualSetCurrentPageIndex(actualCurrentPageIndex - 1)}
            style={{
              borderColor: formTheme.primary + "40",
              color: formTheme.text,
              backgroundColor: "transparent",
            }}
          >
            Previous Page
          </Button>
        ) : (
          <div key="empty-prev-button-space"></div>
        )}
        {actualCurrentPageIndex < form.pages.length - 1 ? (
          <Button
            type="button"
            onClick={() => {
              if (ignoreValidations) {
                actualSetCurrentPageIndex(actualCurrentPageIndex + 1)
                return
              }
              const isCurrentPageValid = validateCurrentPage ? validateCurrentPage() : validateCurrentPageOnPageChange()
              if (isCurrentPageValid) {
                actualSetCurrentPageIndex(actualCurrentPageIndex + 1)
              }
            }}
            style={{ backgroundColor: formTheme.primary, color: formTheme.buttonText }}
          >
            Next Page
          </Button>
        ) : (
          <Button
            type="submit"
            style={{ backgroundColor: formTheme.primary, color: formTheme.buttonText }}
            onClick={(e) => {
              if (onSubmit) {
                onSubmit(e)
              } else {
                e.preventDefault()
                if (ignoreValidations) {
                  alert("Form submitted successfully (validations ignored)")
                } else {
                  const isValid = validateForm()
                  if (isValid) {
                    alert("Form submitted successfully")
                  }
                }
              }
            }}
          >
            Submit Form
          </Button>
        )}
      </div>
    </div>
  )
}
