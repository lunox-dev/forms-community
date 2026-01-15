"use client"

import type React from "react"
import { useState, useEffect, useRef } from "react"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import type { Block } from "@/lib/block-types"

interface MultipleChoiceRenderProps {
  block: Block
  theme: any
  isEndUserView?: boolean
  value: string
  onChange: (value: string) => void
  onBlur?: () => void
  error?: string | null
  instanceIndex?: number
  actualSetValidationErrors?: React.Dispatch<React.SetStateAction<Record<string, string | null>>>
}

export function CheckboxRender({
  block,
  theme,
  isEndUserView = true,
  value = "",
  onChange,
  onBlur,
  error,
  instanceIndex,
  actualSetValidationErrors,
}: MultipleChoiceRenderProps) {
  const [otherValue, setOtherValue] = useState("")
  const [showOtherInput, setShowOtherInput] = useState(false)
  const [apiOptions, setApiOptions] = useState<string[]>([])
  const [isLoadingApi, setIsLoadingApi] = useState(false)
  const [apiError, setApiError] = useState<string | null>(null)
  const hasInteractedRef = useRef(false)

  // Get options from block configuration or API
  const staticOptions = block.options || []
  const hasOtherOption = block.hasOtherOption || false
  const displayMethod = block.displayMethod || "radio"
  const hasApiFetch = block.apiFetch?.enabled && block.apiFetch?.url

  // Use API options if available, otherwise use static options
  const options = hasApiFetch ? apiOptions : staticOptions

  // Fetch options from API if configured
  useEffect(() => {
    if (!hasApiFetch) return

    const fetchApiOptions = async () => {
      setIsLoadingApi(true)
      setApiError(null)

      try {
        const fetchConfig: RequestInit = {
          method: block.apiFetch!.method || "GET",
          headers: {
            "Content-Type": "application/json",
            ...(block.apiFetch!.authHeader && {
              Authorization: block.apiFetch!.authHeader,
            }),
          },
        }

        if (block.apiFetch!.body && block.apiFetch!.method !== "GET") {
          fetchConfig.body = block.apiFetch!.body
        }

        const response = await fetch(block.apiFetch!.url, fetchConfig)

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`)
        }

        let data = await response.json()

        // Navigate to the specified response path if provided
        if (block.apiFetch!.responsePath) {
          const pathParts = block.apiFetch!.responsePath.split(".")
          for (const part of pathParts) {
            if (data && typeof data === "object" && part in data) {
              data = data[part]
            } else {
              throw new Error(`Invalid response path: ${block.apiFetch!.responsePath}`)
            }
          }
        }

        if (!Array.isArray(data)) {
          throw new Error("API response is not an array")
        }

        // Extract options using label and value paths
        const extractedOptions = data.slice(0, block.maxApiFields || 10).map((item: any) => {
          if (typeof item === "string") return item

          const labelPath = block.apiFetch!.labelPath || "label"
          const valuePath = block.apiFetch!.valuePath || "value"

          const label = labelPath.split(".").reduce((obj, key) => obj?.[key], item)
          const value = valuePath.split(".").reduce((obj, key) => obj?.[key], item)

          return label || value || String(item)
        })

        setApiOptions(extractedOptions)
      } catch (err) {
        console.error("Error fetching API options:", err)
        setApiError(err instanceof Error ? err.message : "Failed to fetch options")
        // Fallback to example data if available
        if (block.exampleApiData) {
          setApiOptions(block.exampleApiData)
        }
      } finally {
        setIsLoadingApi(false)
      }
    }

    fetchApiOptions()
  }, [hasApiFetch, block.apiFetch, block.maxApiFields, block.exampleApiData])

  // Initialize other input visibility and value
  useEffect(() => {
    const stringValue = String(value || "")
    if (stringValue === "other") {
      setShowOtherInput(true)
      setOtherValue("")
    } else if (stringValue.startsWith("other:")) {
      setShowOtherInput(true)
      setOtherValue(stringValue.substring(6))
    } else {
      setShowOtherInput(false)
    }
  }, [value])

  // Clear validation errors when a value is selected
  useEffect(() => {
    if (value && actualSetValidationErrors && block.id) {
      const blockId = block.id + (instanceIndex !== undefined ? `-${instanceIndex}` : "")
      actualSetValidationErrors((prev) => ({
        ...prev,
        [blockId]: null,
      }))
    }
  }, [value, actualSetValidationErrors, block.id, instanceIndex])

  const handleRadioChange = (newValue: string) => {
    hasInteractedRef.current = true

    if (newValue === "other") {
      setShowOtherInput(true)
      onChange("other")
    } else {
      setShowOtherInput(false)
      onChange(newValue)
    }

    // Clear any validation errors when the user makes a selection
    if (actualSetValidationErrors && block.id) {
      const blockId = block.id + (instanceIndex !== undefined ? `-${instanceIndex}` : "")
      actualSetValidationErrors((prev) => ({
        ...prev,
        [blockId]: null,
      }))
    }
  }

  const handleOtherValueChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newOtherValue = e.target.value
    setOtherValue(newOtherValue)
    onChange(`other:${newOtherValue}`)

    // Clear validation errors when typing in the other field
    if (actualSetValidationErrors && block.id) {
      const blockId = block.id + (instanceIndex !== undefined ? `-${instanceIndex}` : "")
      actualSetValidationErrors((prev) => ({
        ...prev,
        [blockId]: null,
      }))
    }
  }

  const handleSelectChange = (newValue: string) => {
    hasInteractedRef.current = true

    if (newValue === "other") {
      setShowOtherInput(true)
      onChange("other")
    } else {
      setShowOtherInput(false)
      onChange(newValue)
    }

    // Clear any validation errors when the user makes a selection
    if (actualSetValidationErrors && block.id) {
      const blockId = block.id + (instanceIndex !== undefined ? `-${instanceIndex}` : "")
      actualSetValidationErrors((prev) => ({
        ...prev,
        [blockId]: null,
      }))
    }
  }

  // Custom blur handler that only validates if the user has interacted with the field
  const handleBlur = () => {
    if (onBlur && hasInteractedRef.current) {
      onBlur()
    }
  }

  // Determine the current selected value for the radio group
  const stringValue = String(value || "")
  const currentValue = stringValue.startsWith("other:") ? "other" : stringValue

  if (isLoadingApi) {
    return (
      <div className="space-y-3">
        {displayMethod === "dropdown" ? (
          <Skeleton className="h-10 w-full" />
        ) : (
          [1, 2, 3].map((i) => (
            <div key={i} className="flex items-center space-x-2">
              <Skeleton className="h-4 w-4 rounded-full" />
              <Skeleton className="h-4 w-24" />
            </div>
          ))
        )}
      </div>
    )
  }

  if (apiError && !block.exampleApiData) {
    return <div className="text-sm text-destructive">Error loading options: {apiError}</div>
  }

  if (displayMethod === "dropdown") {
    return (
      <div className="space-y-3">
        <Select value={currentValue} onValueChange={handleSelectChange} onOpenChange={handleBlur}>
          <SelectTrigger
            className="w-full"
            style={{
              backgroundColor: theme.card,
              borderColor: error ? theme.destructive : theme.border,
              color: theme.text,
            }}
          >
            <SelectValue placeholder="Select an option" />
          </SelectTrigger>
          <SelectContent>
            {options.map((option) => (
              <SelectItem key={option} value={option}>
                {option}
              </SelectItem>
            ))}
            {hasOtherOption && <SelectItem value="other">Other</SelectItem>}
          </SelectContent>
        </Select>

        {/* Show message if using example data due to API error */}
        {apiError && block.exampleApiData && (
          <div className="text-xs text-muted-foreground">Using example data (API unavailable)</div>
        )}

        {showOtherInput && (
          <div className="mt-2">
            <Input
              type="text"
              value={otherValue}
              onChange={handleOtherValueChange}
              onBlur={handleBlur}
              placeholder="Please specify..."
              className="text-sm"
              style={{
                backgroundColor: theme.card,
                borderColor: error ? theme.destructive : theme.border,
                color: theme.text,
              }}
            />
          </div>
        )}

        {error && (
          <p className="text-sm mt-1" style={{ color: theme.destructive }}>
            {error}
          </p>
        )}
      </div>
    )
  }

  // Default to radio buttons
  return (
    <div className="space-y-3">
      <RadioGroup value={currentValue} onValueChange={handleRadioChange} onBlur={handleBlur}>
        <div className="space-y-2">
          {options.map((option, index) => {
            const optionId = `${block.id}-${option}-${instanceIndex !== undefined ? instanceIndex : ""}`
            return (
              <div key={option} className="flex items-center space-x-2">
                <RadioGroupItem
                  id={optionId}
                  value={option}
                  style={{
                    borderColor: error ? theme.destructive : theme.border,
                    color: theme.text,
                  }}
                />
                <Label htmlFor={optionId} className="text-sm font-normal cursor-pointer" style={{ color: theme.text }}>
                  {option}
                </Label>
              </div>
            )
          })}

          {hasOtherOption && (
            <div className="space-y-2">
              <div className="flex items-center space-x-2">
                <RadioGroupItem
                  id={`${block.id}-other${instanceIndex !== undefined ? `-${instanceIndex}` : ""}`}
                  value="other"
                  style={{
                    borderColor: error ? theme.destructive : theme.border,
                    color: theme.text,
                  }}
                />
                <Label
                  htmlFor={`${block.id}-other${instanceIndex !== undefined ? `-${instanceIndex}` : ""}`}
                  className="text-sm font-normal cursor-pointer"
                  style={{ color: theme.text }}
                >
                  Other
                </Label>
              </div>

              {showOtherInput && (
                <div className="ml-6">
                  <Input
                    type="text"
                    value={otherValue}
                    onChange={handleOtherValueChange}
                    onBlur={handleBlur}
                    placeholder="Please specify..."
                    className="text-sm"
                    style={{
                      backgroundColor: theme.card,
                      borderColor: error ? theme.destructive : theme.border,
                      color: theme.text,
                    }}
                  />
                </div>
              )}
            </div>
          )}
        </div>
      </RadioGroup>

      {/* Show message if using example data due to API error */}
      {apiError && block.exampleApiData && (
        <div className="text-xs text-muted-foreground">Using example data (API unavailable)</div>
      )}

      {error && (
        <p className="text-sm mt-1" style={{ color: theme.destructive }}>
          {error}
        </p>
      )}
    </div>
  )
}
