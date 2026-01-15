"use client"

import { useState, useEffect } from "react"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import type { Block } from "@/lib/block-types"

interface CheckboxRenderProps {
  block: Block
  theme: any
  isEndUserView?: boolean
  value: string[]
  onChange: (value: string[]) => void
  onBlur?: () => void
  error?: string | null
}

export function CheckboxRender({
  block,
  theme,
  isEndUserView = true,
  value = [],
  onChange,
  onBlur,
  error,
}: CheckboxRenderProps) {
  const [otherValue, setOtherValue] = useState("")
  const [showOtherInput, setShowOtherInput] = useState(false)
  const [apiOptions, setApiOptions] = useState<string[]>([])
  const [isLoadingApi, setIsLoadingApi] = useState(false)
  const [apiError, setApiError] = useState<string | null>(null)

  // Ensure value is always an array
  const selectedValues = Array.isArray(value) ? value : []

  // Get options from block configuration or API
  const staticOptions = block.options || []
  const hasOtherOption = block.hasOtherOption || false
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
    const hasOtherSelected = selectedValues.some((val) => {
      const stringVal = String(val || "")
      return stringVal !== "" && !options.includes(stringVal)
    })

    if (hasOtherSelected) {
      setShowOtherInput(true)
      const otherVal = selectedValues.find((val) => {
        const stringVal = String(val || "")
        return stringVal !== "" && !options.includes(stringVal)
      })
      setOtherValue(String(otherVal || ""))
    }
  }, [selectedValues, options])

  const handleCheckboxChange = (option: string, checked: boolean) => {
    let newValues = [...selectedValues]

    if (checked) {
      // Add the option if it's not already selected
      if (!newValues.includes(option)) {
        newValues.push(option)
      }
    } else {
      // Remove the option
      newValues = newValues.filter((val) => val !== option)
    }

    onChange(newValues)
  }

  const handleOtherToggle = (checked: boolean) => {
    setShowOtherInput(checked)

    if (!checked) {
      // Remove any "other" values when unchecking
      const newValues = selectedValues.filter((val) => options.includes(String(val || "")))
      setOtherValue("")
      onChange(newValues)
    }
  }

  const handleOtherValueChange = (newOtherValue: string) => {
    setOtherValue(newOtherValue)

    // Remove any existing "other" values and add the new one
    const standardValues = selectedValues.filter((val) => options.includes(String(val || "")))
    const newValues = newOtherValue.trim() ? [...standardValues, newOtherValue.trim()] : standardValues

    onChange(newValues)
  }

  if (isLoadingApi) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="flex items-center space-x-2">
            <Skeleton className="h-4 w-4" />
            <Skeleton className="h-4 w-24" />
          </div>
        ))}
      </div>
    )
  }

  if (apiError && !block.exampleApiData) {
    return <div className="text-sm text-destructive">Error loading options: {apiError}</div>
  }

  return (
    <div className="space-y-3">
      {/* Render standard options */}
      {options.map((option, index) => {
        const isChecked = selectedValues.includes(option)
        const optionId = `${block.id}-option-${index}`

        return (
          <div key={option} className="flex items-center space-x-2">
            <Checkbox
              id={optionId}
              checked={isChecked}
              onCheckedChange={(checked) => handleCheckboxChange(option, checked as boolean)}
              onBlur={onBlur}
              style={{
                borderColor: error ? theme.destructive : theme.border,
              }}
            />
            <Label htmlFor={optionId} className="text-sm font-normal cursor-pointer" style={{ color: theme.text }}>
              {option}
            </Label>
          </div>
        )
      })}

      {/* Show message if using example data due to API error */}
      {apiError && block.exampleApiData && (
        <div className="text-xs text-muted-foreground">Using example data (API unavailable)</div>
      )}

      {/* Render "Other" option if enabled */}
      {hasOtherOption && (
        <div className="space-y-2">
          <div className="flex items-center space-x-2">
            <Checkbox
              id={`${block.id}-other`}
              checked={showOtherInput}
              onCheckedChange={handleOtherToggle}
              onBlur={onBlur}
              style={{
                borderColor: error ? theme.destructive : theme.border,
              }}
            />
            <Label
              htmlFor={`${block.id}-other`}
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
                onChange={(e) => handleOtherValueChange(e.target.value)}
                onBlur={onBlur}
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

      {/* Error message */}
      {error && (
        <p className="text-sm mt-1" style={{ color: theme.destructive }}>
          {error}
        </p>
      )}
    </div>
  )
}
