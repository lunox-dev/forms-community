"use client"

import type React from "react"

import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { useState, useEffect } from "react"
import type { Block } from "@/lib/block-types"
import { Loader2 } from "lucide-react"

interface PreviewProps {
  block: Block
  isEndUserView?: boolean
}

export function TextPreview({ block }: PreviewProps) {
  return (
    <Input
      type={
        block.validationType === "email"
          ? "email"
          : block.validationType === "number"
            ? "number"
            : block.validationType === "url"
              ? "url"
              : block.validationType === "phone"
                ? "tel"
                : "text"
      }
      placeholder={block.placeholder || `Enter ${block.validationType || "text"}...`}
      disabled
    />
  )
}

export function TextareaPreview({ block }: PreviewProps) {
  return <Textarea placeholder={block.placeholder || "Enter your answer..."} disabled rows={4} />
}

export function MultipleChoicePreview({ block, isEndUserView = true }: PreviewProps) {
  const [options, setOptions] = useState<string[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [selectedValue, setSelectedValue] = useState<string>("")

  useEffect(() => {
    // Check if API fetch is configured and has a valid URL
    if (block.apiFetch?.enabled && block.apiFetch.url) {
      setIsLoading(true)
      setError(null)

      const fetchOptions = async () => {
        try {
          // Validate URL before attempting to fetch
          try {
            new URL(block.apiFetch!.url)
          } catch (urlError) {
            throw new Error("Invalid URL format")
          }

          const headers: HeadersInit = {
            "Content-Type": "application/json",
          }

          // Add authentication header if provided
          if (block.apiFetch?.authHeader) {
            headers["Authorization"] = block.apiFetch.authHeader
          }

          const response = await fetch(block.apiFetch!.url, {
            method: block.apiFetch!.method || "GET",
            headers,
            body: block.apiFetch!.method !== "GET" && block.apiFetch!.body ? block.apiFetch!.body : undefined,
          })

          if (!response.ok) {
            throw new Error(`API request failed with status ${response.status}`)
          }

          const data = await response.json()

          // Extract the array from the response using the responsePath
          let items = data
          if (block.apiFetch!.responsePath) {
            const paths = block.apiFetch!.responsePath.split(".")
            for (const path of paths) {
              if (!items || typeof items !== "object") {
                throw new Error(`Cannot access path "${path}" in response data`)
              }
              items = items[path]
            }
          }

          if (!Array.isArray(items)) {
            throw new Error("Response data is not an array")
          }

          // Determine how many items to show
          const maxItems = block.maxApiFields === 0 ? items.length : block.maxApiFields || 10

          // Extract the label and value from each item
          const fetchedOptions = items.slice(0, maxItems).map((item) => {
            let label = item
            if (block.apiFetch!.labelPath) {
              const paths = block.apiFetch!.labelPath.split(".")
              for (const path of paths) {
                if (label && typeof label === "object") {
                  label = label[path]
                } else {
                  break
                }
              }
            }
            return String(label || "")
          })

          setOptions(fetchedOptions)
        } catch (err) {
          console.error("Error fetching options:", err)
          const errorMessage = err instanceof Error ? err.message : "Failed to load options"
          setError(errorMessage)

          // Fall back to example data if available
          if (block.exampleApiData?.length) {
            setOptions(block.exampleApiData)
          } else if (block.options?.length) {
            setOptions(block.options)
          } else {
            setOptions(["Option 1", "Option 2"])
          }
        } finally {
          setIsLoading(false)
        }
      }

      // Use a timeout to prevent immediate fetch on mount
      const timeoutId = setTimeout(() => {
        fetchOptions()
      }, 100)

      return () => clearTimeout(timeoutId)
    } else if (block.options?.length) {
      // Use the provided options if API fetch is not enabled
      setOptions(block.options)
    } else {
      // Default options if none are provided
      setOptions(["Option 1", "Option 2"])
    }
  }, [block.apiFetch, block.options, block.exampleApiData, block.maxApiFields])

  if (block.displayMethod === "dropdown") {
    return (
      <Select
        disabled={!isEndUserView}
        value={selectedValue}
        onValueChange={isEndUserView ? setSelectedValue : undefined}
      >
        <SelectTrigger className="w-full">
          <SelectValue placeholder="-- Select an option --" />
        </SelectTrigger>
        <SelectContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-2">
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
              <span>Loading options...</span>
            </div>
          ) : error ? (
            <div className="text-destructive p-2 text-sm">{error}</div>
          ) : (
            <>
              {options.map((option, index) => (
                <SelectItem key={index} value={option}>
                  {option}
                </SelectItem>
              ))}
              {block.hasOtherOption && <SelectItem value="other">Other...</SelectItem>}
            </>
          )}
        </SelectContent>
      </Select>
    )
  }

  return (
    <div>
      {isLoading ? (
        <div className="flex items-center text-muted-foreground py-2">
          <Loader2 className="h-4 w-4 animate-spin mr-2" />
          <span>Loading options...</span>
        </div>
      ) : (
        <RadioGroup
          className="space-y-3"
          value={selectedValue}
          onValueChange={isEndUserView ? setSelectedValue : undefined}
        >
          {error ? (
            <div className="text-destructive p-2 text-sm border border-destructive/20 rounded-md bg-destructive/10">
              {error}
            </div>
          ) : (
            <>
              {options.map((option, index) => (
                <div
                  key={index}
                  className="flex items-center space-x-2 p-2 rounded-md hover:bg-muted border border-transparent hover:border-border transition-colors"
                >
                  <RadioGroupItem value={option} id={`option-${index}`} disabled={!isEndUserView} />
                  <Label htmlFor={`option-${index}`} className="cursor-pointer w-full">
                    {option}
                  </Label>
                </div>
              ))}
              {block.hasOtherOption && (
                <div className="flex items-center space-x-2 p-2 rounded-md bg-muted border border-border">
                  <RadioGroupItem value="other" id="option-other" disabled={!isEndUserView} />
                  <Label htmlFor="option-other" className="cursor-pointer mr-2">
                    Other:
                  </Label>
                  <Input
                    placeholder="Please specify..."
                    className="flex-1"
                    disabled={!isEndUserView || selectedValue !== "other"}
                  />
                </div>
              )}
            </>
          )}
        </RadioGroup>
      )}
    </div>
  )
}

export function CheckboxPreview({ block, isEndUserView = true }: PreviewProps) {
  const [options, setOptions] = useState<string[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [selectedValues, setSelectedValues] = useState<string[]>([])
  const [otherValue, setOtherValue] = useState<string>("")

  const handleCheckboxChange = (option: string) => {
    if (isEndUserView) {
      setSelectedValues((prev) => (prev.includes(option) ? prev.filter((item) => item !== option) : [...prev, option]))
    }
  }

  useEffect(() => {
    // Check if API fetch is configured and has a valid URL
    if (block.apiFetch?.enabled && block.apiFetch.url) {
      setIsLoading(true)
      setError(null)

      const fetchOptions = async () => {
        try {
          // Validate URL before attempting to fetch
          try {
            new URL(block.apiFetch!.url)
          } catch (urlError) {
            throw new Error("Invalid URL format")
          }

          const headers: HeadersInit = {
            "Content-Type": "application/json",
          }

          // Add authentication header if provided
          if (block.apiFetch?.authHeader) {
            headers["Authorization"] = block.apiFetch.authHeader
          }

          const response = await fetch(block.apiFetch!.url, {
            method: block.apiFetch!.method || "GET",
            headers,
            body: block.apiFetch!.method !== "GET" && block.apiFetch!.body ? block.apiFetch!.body : undefined,
          })

          if (!response.ok) {
            throw new Error(`API request failed with status ${response.status}`)
          }

          const data = await response.json()

          // Extract the array from the response using the responsePath
          let items = data
          if (block.apiFetch!.responsePath) {
            const paths = block.apiFetch!.responsePath.split(".")
            for (const path of paths) {
              if (!items || typeof items !== "object") {
                throw new Error(`Cannot access path "${path}" in response data`)
              }
              items = items[path]
            }
          }

          if (!Array.isArray(items)) {
            throw new Error("Response data is not an array")
          }

          // Determine how many items to show
          const maxItems = block.maxApiFields === 0 ? items.length : block.maxApiFields || 10

          // Extract the label and value from each item
          const fetchedOptions = items.slice(0, maxItems).map((item) => {
            let label = item
            if (block.apiFetch!.labelPath) {
              const paths = block.apiFetch!.labelPath.split(".")
              for (const path of paths) {
                if (label && typeof label === "object") {
                  label = label[path]
                } else {
                  break
                }
              }
            }
            return String(label || "")
          })

          setOptions(fetchedOptions)
        } catch (err) {
          console.error("Error fetching options:", err)
          const errorMessage = err instanceof Error ? err.message : "Failed to load options"
          setError(errorMessage)

          // Fall back to example data if available
          if (block.exampleApiData?.length) {
            setOptions(block.exampleApiData)
          } else if (block.options?.length) {
            setOptions(block.options)
          } else {
            setOptions(["Option 1", "Option 2"])
          }
        } finally {
          setIsLoading(false)
        }
      }

      // Use a timeout to prevent immediate fetch on mount
      const timeoutId = setTimeout(() => {
        fetchOptions()
      }, 100)

      return () => clearTimeout(timeoutId)
    } else if (block.options?.length) {
      // Use the provided options if API fetch is not enabled
      setOptions(block.options)
    } else {
      // Default options if none are provided
      setOptions(["Option 1", "Option 2"])
    }
  }, [block.apiFetch, block.options, block.exampleApiData, block.maxApiFields])

  return (
    <div>
      {isLoading ? (
        <div className="flex items-center text-muted-foreground py-2">
          <Loader2 className="h-4 w-4 animate-spin mr-2" />
          <span>Loading options...</span>
        </div>
      ) : (
        <div className="space-y-3">
          {error ? (
            <div className="text-destructive p-2 text-sm border border-destructive/20 rounded-md bg-destructive/10">
              {error}
            </div>
          ) : (
            <>
              {options.map((option, index) => (
                <div
                  key={index}
                  className="flex items-center space-x-2 p-2 rounded-md hover:bg-muted border border-transparent hover:border-border transition-colors"
                >
                  <Checkbox
                    id={`checkbox-${index}`}
                    disabled={!isEndUserView}
                    checked={selectedValues.includes(option)}
                    onCheckedChange={() => handleCheckboxChange(option)}
                  />
                  <Label htmlFor={`checkbox-${index}`} className="cursor-pointer w-full">
                    {option}
                  </Label>
                </div>
              ))}
              {block.hasOtherOption && (
                <div className="space-y-2 mt-4">
                  <div className="flex items-center p-2 rounded-md bg-muted border border-border">
                    <Checkbox
                      id="checkbox-other"
                      disabled={!isEndUserView}
                      checked={selectedValues.includes("other")}
                      onCheckedChange={() => handleCheckboxChange("other")}
                    />
                    <Label htmlFor="checkbox-other" className="cursor-pointer ml-2 mr-2">
                      Other:
                    </Label>
                    <Input
                      placeholder="Please specify..."
                      className="flex-1"
                      disabled={!isEndUserView || !selectedValues.includes("other")}
                      value={otherValue}
                      onChange={(e) => isEndUserView && setOtherValue(e.target.value)}
                    />
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}

export function DatePreview({ block, isEndUserView = true }: PreviewProps) {
  const [startDate, setStartDate] = useState<string>("")
  const [endDate, setEndDate] = useState<string>("")
  const [time, setTime] = useState<string>("")

  switch (block.datePickerType) {
    case "dateRange":
      return (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="text-xs text-muted-foreground mb-1">Start Date</div>
              <Input
                type="date"
                disabled={!isEndUserView}
                value={startDate}
                onChange={(e) => isEndUserView && setStartDate(e.target.value)}
              />
            </div>
            <div>
              <div className="text-xs text-muted-foreground mb-1">End Date</div>
              <Input
                type="date"
                disabled={!isEndUserView}
                value={endDate}
                onChange={(e) => isEndUserView && setEndDate(e.target.value)}
              />
            </div>
          </div>
        </div>
      )
    case "dateTime":
      return (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <div className="text-xs text-muted-foreground mb-1">Date</div>
              <Input
                type="date"
                disabled={!isEndUserView}
                value={startDate}
                onChange={(e) => isEndUserView && setStartDate(e.target.value)}
              />
            </div>
            <div className="relative flex-1">
              <div className="text-xs text-muted-foreground mb-1">Time</div>
              <Input
                type="time"
                disabled={!isEndUserView}
                value={time}
                onChange={(e) => isEndUserView && setTime(e.target.value)}
              />
            </div>
          </div>
        </div>
      )
    case "time":
      return (
        <div className="relative max-w-[200px]">
          <Input
            type="time"
            disabled={!isEndUserView}
            value={time}
            onChange={(e) => isEndUserView && setTime(e.target.value)}
          />
        </div>
      )
    default:
      return (
        <div className="relative max-w-[300px]">
          <Input
            type="date"
            disabled={!isEndUserView}
            value={startDate}
            onChange={(e) => isEndUserView && setStartDate(e.target.value)}
          />
        </div>
      )
  }
}

export function FilePreview({ block, isEndUserView = true }: PreviewProps) {
  const [fileName, setFileName] = useState<string>("")

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (isEndUserView && e.target.files && e.target.files.length > 0) {
      setFileName(e.target.files[0].name)
    }
  }

  if (isEndUserView) {
    return (
      <div className="border-2 border-dashed border-border rounded-md p-6 flex flex-col items-center justify-center bg-muted hover:bg-muted/80 transition-colors cursor-pointer">
        <label className="w-full h-full flex flex-col items-center cursor-pointer">
          <div className="h-12 w-12 rounded-full bg-[#e5801020] flex items-center justify-center mb-2">
            <svg className="h-6 w-6 text-[#e58010]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
              />
            </svg>
          </div>
          <p className="text-sm font-medium text-foreground">
            {fileName ? fileName : "Click to upload or drag and drop"}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            {block.fileTypes ? `Allowed: ${block.fileTypes}` : ""}
            {block.maxFileSize ? ` (Max: ${block.maxFileSize})` : ""}
          </p>
          <input type="file" className="hidden" onChange={handleFileChange} accept={block.fileTypes} />
        </label>
      </div>
    )
  }

  return (
    <div className="border-2 border-dashed border-border rounded-md p-6 flex flex-col items-center justify-center bg-muted">
      <div className="flex flex-col items-center">
        <div className="h-12 w-12 rounded-full bg-[#e5801020] flex items-center justify-center mb-2">
          <svg className="h-6 w-6 text-[#e58010]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
            />
          </svg>
        </div>
        <p className="text-sm font-medium text-foreground">Click to upload or drag and drop</p>
        <p className="text-xs text-muted-foreground mt-1">
          {block.fileTypes ? `Allowed: ${block.fileTypes}` : ""}
          {block.maxFileSize ? ` (Max: ${block.maxFileSize})` : ""}
        </p>
      </div>
    </div>
  )
}

