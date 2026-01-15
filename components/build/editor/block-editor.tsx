"use client"

import { useState, useEffect } from "react"
import { PlusCircle, Trash2, Play, Database, RefreshCw, Check, Lock, HelpCircle, Info } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { JsonSelector } from "@/components/build/editor/json-utils"
import type {
  Block,
  TextValidationType,
  DatePickerType,
  FileSize,
  MultipleChoiceDisplayMethod,
  ApiFetchConfig,
} from "@/lib/block-types"

interface BlockEditorProps {
  block: Block
  onUpdate: (block: Block) => void
  onClose?: () => void
}

export default function BlockEditor({ block, onUpdate, onClose }: BlockEditorProps) {
  const [currentBlock, setCurrentBlock] = useState<Block>(block)
  const [apiTestStatus, setApiTestStatus] = useState<"idle" | "loading" | "success" | "error">("idle")
  const [apiTestError, setApiTestError] = useState<string | null>(null)
  const [apiResponseData, setApiResponseData] = useState<any>(null)
  const [optionsSource, setOptionsSource] = useState<"manual" | "api">(block.apiFetch?.enabled ? "api" : "manual")
  const [useAuth, setUseAuth] = useState<boolean>(!!block.apiFetch?.authHeader)
  const [authHeader, setAuthHeader] = useState<string>(block.apiFetch?.authHeader || "")

  // Update local state when the block prop changes
  useEffect(() => {
    setCurrentBlock(block)
    setOptionsSource(block.apiFetch?.enabled ? "api" : "manual")
    setUseAuth(!!block.apiFetch?.authHeader)
    setAuthHeader(block.apiFetch?.authHeader || "")
  }, [block])

  const handleChange = (field: keyof Block, value: any) => {
    const updatedBlock = { ...currentBlock, [field]: value }
    setCurrentBlock(updatedBlock)
    onUpdate(updatedBlock)
  }

  const addOption = () => {
    if (!currentBlock.options) return
    const updatedOptions = [...currentBlock.options, `Option ${currentBlock.options.length + 1}`]
    handleChange("options", updatedOptions)
  }

  const updateOption = (index: number, value: string) => {
    if (!currentBlock.options) return
    const updatedOptions = [...currentBlock.options]
    updatedOptions[index] = value
    handleChange("options", updatedOptions)
  }

  const removeOption = (index: number) => {
    if (!currentBlock.options) return
    const updatedOptions = currentBlock.options.filter((_, i) => i !== index)
    handleChange("options", updatedOptions)
  }

  const updateApiFetch = (field: keyof ApiFetchConfig, value: any) => {
    const currentApiFetch = currentBlock.apiFetch || {
      url: "",
      method: "GET",
      responsePath: "",
      labelPath: "",
      valuePath: "",
      enabled: false,
      authHeader: "",
    }
    const updatedApiFetch = { ...currentApiFetch, [field]: value }
    handleChange("apiFetch", updatedApiFetch)
  }

  const toggleOptionsSource = (source: "manual" | "api") => {
    setOptionsSource(source)
    if (source === "api") {
      // Enable API fetch
      const apiFetch: ApiFetchConfig = {
        url: currentBlock.apiFetch?.url || "",
        method: currentBlock.apiFetch?.method || "GET",
        responsePath: currentBlock.apiFetch?.responsePath || "",
        labelPath: currentBlock.apiFetch?.labelPath || "",
        valuePath: currentBlock.apiFetch?.valuePath || "",
        enabled: true,
        authHeader: useAuth ? authHeader : "",
      }
      handleChange("apiFetch", apiFetch)
    } else {
      // Disable API fetch but keep the config
      if (currentBlock.apiFetch) {
        updateApiFetch("enabled", false)
      }
    }
  }

  // Let's improve the testApiEndpoint function to handle errors better

  // Replace the testApiEndpoint function with this improved version:
  const testApiEndpoint = async () => {
    if (!currentBlock.apiFetch?.url) {
      setApiTestError("No API URL provided")
      setApiTestStatus("error")
      return
    }

    // Validate URL format before attempting to fetch
    try {
      new URL(currentBlock.apiFetch.url)
    } catch (urlError) {
      setApiTestError("Invalid URL format. Please enter a valid URL including http:// or https://")
      setApiTestStatus("error")
      return
    }

    setApiTestStatus("loading")
    setApiTestError(null)
    setApiResponseData(null)

    try {
      // Start with default or existing headers
      const headers: Record<string, string> = {
        ...(currentBlock.apiFetch.headers || {}),
        "Content-Type": "application/json",
        Accept: "application/json",
      }

      // Add authorization header if enabled - this will override any existing Authorization header
      if (useAuth && authHeader) {
        headers["Authorization"] = authHeader
      }

      // Use AbortController to set a timeout for the fetch request
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 10000) // 10 second timeout

      try {
        const response = await fetch(currentBlock.apiFetch.url, {
          method: currentBlock.apiFetch.method,
          headers: headers,
          signal: controller.signal,
          ...(currentBlock.apiFetch.method === "POST" && currentBlock.apiFetch.body
            ? { body: currentBlock.apiFetch.body }
            : {}),
        })

        clearTimeout(timeoutId)

        if (!response.ok) {
          let errorMessage = `API request failed with status ${response.status}`
          try {
            const errorData = await response.json()
            if (errorData && errorData.message) {
              errorMessage += `: ${errorData.message}`
            }
          } catch (jsonError) {
            // Ignore JSON parsing errors for error responses
          }
          throw new Error(errorMessage)
        }

        let data
        const contentType = response.headers.get("content-type")
        if (contentType && contentType.includes("application/json")) {
          data = await response.json()
        } else {
          throw new Error("API response is not in JSON format")
        }

        setApiResponseData(data)
        setApiTestStatus("success")
      } catch (fetchError) {
        clearTimeout(timeoutId)
        if (fetchError.name === "AbortError") {
          throw new Error("Request timed out after 10 seconds")
        }
        throw fetchError
      }
    } catch (error) {
      console.error("API test error:", error)
      const message = error instanceof Error ? error.message : "An unknown error occurred during the API test"
      setApiTestError(message)
      setApiTestStatus("error")
    }
  }

  // Also improve the extractDataFromPath function to handle errors better
  const extractDataFromPath = (data: any, path: string): any[] => {
    if (!path) return Array.isArray(data) ? data : []

    try {
      // Handle array notation like "results[0]"
      const arrayRegex = /(\w+)\[(\d+)\]/
      const pathParts = path.split(".")
      let result = data

      for (const part of pathParts) {
        if (!result) {
          console.warn(`Path part "${part}" not found in data`, result)
          return []
        }

        // Check if this part has array notation
        const arrayMatch = part.match(arrayRegex)

        if (arrayMatch) {
          // Handle array notation
          const arrayName = arrayMatch[1]
          const arrayIndex = Number.parseInt(arrayMatch[2], 10)

          if (result[arrayName] && Array.isArray(result[arrayName]) && result[arrayName].length > arrayIndex) {
            result = result[arrayName][arrayIndex]
          } else {
            console.warn(`Array path "${part}" not valid in data`, result)
            return []
          }
        } else if (result && typeof result === "object") {
          // Regular property access
          result = result[part]
          if (result === undefined) {
            console.warn(`Property "${part}" not found in data`, data)
            return []
          }
        } else {
          console.warn(`Cannot access "${part}" in non-object data`, result)
          return []
        }
      }

      return Array.isArray(result) ? result : []
    } catch (error) {
      console.error("Error extracting data from path:", error)
      return []
    }
  }

  const handleSelectArrayPath = (path: string) => {
    updateApiFetch("responsePath", path)
  }

  const handleSelectLabelField = (field: string) => {
    updateApiFetch("labelPath", field)
    updateExampleValues(currentBlock.apiFetch?.responsePath || "", field, currentBlock.apiFetch?.valuePath || "")
  }

  const handleSelectValueField = (field: string) => {
    updateApiFetch("valuePath", field)
    updateExampleValues(currentBlock.apiFetch?.responsePath || "", currentBlock.apiFetch?.labelPath || "", field)
  }

  const updateExampleValues = (arrayPath: string, labelField: string, valueField: string) => {
    if (!apiResponseData || !arrayPath || !labelField) return
    const arrayData = extractDataFromPath(apiResponseData, arrayPath)
    if (arrayData.length > 0) {
      const exampleValues = arrayData
        .slice(0, 5)
        .map((item) => (item && typeof item === "object" ? String(item[labelField] || "") : ""))
        .filter(Boolean)
      const updatedBlock = {
        ...currentBlock,
        exampleApiData: exampleValues,
        apiFetch: {
          ...currentBlock.apiFetch,
          responsePath: arrayPath,
          labelPath: labelField,
          valuePath: valueField,
          enabled: true,
          authHeader: useAuth ? authHeader : "",
        },
      }
      setCurrentBlock(updatedBlock)
      onUpdate(updatedBlock)
    }
  }

  const handleAuthHeaderChange = (header: string) => {
    setAuthHeader(header)
    updateApiFetch("authHeader", header)
  }

  const handleUseAuthChange = (use: boolean) => {
    setUseAuth(use)
    if (!use) {
      updateApiFetch("authHeader", "")
    } else if (authHeader) {
      updateApiFetch("authHeader", authHeader)
    }
  }

  const fileSizeOptions: FileSize[] = ["1MB", "5MB", "10MB", "15MB", "20MB", "50MB", "100MB"]
  const maxApiFieldsOptions = [
    { value: 5, label: "5 items" },
    { value: 10, label: "10 items" },
    { value: 20, label: "20 items" },
    { value: 50, label: "50 items" },
    { value: 100, label: "100 items" },
    { value: 0, label: "Unlimited" },
  ]

  return (
    <TooltipProvider>
      <div className="space-y-4">
        <div>
          <Label htmlFor="question-label" className="flex items-center gap-1.5">
            Question
            <Tooltip>
              <TooltipTrigger asChild>
                <HelpCircle className="h-3.5 w-3.5 text-muted-foreground cursor-help" />
              </TooltipTrigger>
              <TooltipContent>
                <p className="max-w-xs">
                  This is the question or prompt that will be shown to users filling out the form
                </p>
              </TooltipContent>
            </Tooltip>
          </Label>
          <Input
            id="question-label"
            value={currentBlock.label}
            onChange={(e) => handleChange("label", e.target.value)}
            className="mt-1"
          />
        </div>

        {(currentBlock.type === "text" || currentBlock.type === "textarea") && (
          <Tabs defaultValue="basic" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="basic">Basic</TabsTrigger>
              <TabsTrigger value="validation">Validation</TabsTrigger>
            </TabsList>
            <TabsContent value="basic" className="space-y-4">
              <div>
                <Label htmlFor="placeholder" className="flex items-center gap-1.5">
                  Placeholder
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <HelpCircle className="h-3.5 w-3.5 text-muted-foreground cursor-help" />
                    </TooltipTrigger>
                    <TooltipContent>
                      <p className="max-w-xs">Text that appears in the field before the user enters anything</p>
                    </TooltipContent>
                  </Tooltip>
                </Label>
                <Input
                  id="placeholder"
                  value={currentBlock.placeholder || ""}
                  onChange={(e) => handleChange("placeholder", e.target.value)}
                  className="mt-1"
                />
              </div>
              {currentBlock.type === "textarea" && (
                <div className="flex items-center justify-between">
                  <Label htmlFor="rich-text-toggle" className="flex items-center gap-1.5">
                    Use Rich Text Editor
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <HelpCircle className="h-3.5 w-3.5 text-muted-foreground cursor-help" />
                      </TooltipTrigger>
                      <TooltipContent>
                        <p className="max-w-xs">Enables formatting options like bold, italic, and lists</p>
                      </TooltipContent>
                    </Tooltip>
                  </Label>
                  <Switch
                    id="rich-text-toggle"
                    checked={currentBlock.useRichText === true}
                    onCheckedChange={(checked) => handleChange("useRichText", Boolean(checked))}
                  />
                </div>
              )}
            </TabsContent>
            <TabsContent value="validation" className="space-y-4">
              {currentBlock.type === "text" && (
                <div>
                  <Label htmlFor="validation-type" className="flex items-center gap-1.5">
                    Validation Type
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <HelpCircle className="h-3.5 w-3.5 text-muted-foreground cursor-help" />
                      </TooltipTrigger>
                      <TooltipContent>
                        <p className="max-w-xs">Ensures the user enters the correct type of information</p>
                      </TooltipContent>
                    </Tooltip>
                  </Label>
                  <Select
                    value={currentBlock.validationType || "text"}
                    onValueChange={(value) => handleChange("validationType", value as TextValidationType)}
                  >
                    <SelectTrigger id="validation-type" className="mt-1">
                      <SelectValue placeholder="Select validation type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="text">Text</SelectItem>
                      <SelectItem value="email">Email</SelectItem>
                      <SelectItem value="number">Number</SelectItem>
                      <SelectItem value="phone">Phone Number</SelectItem>
                      <SelectItem value="url">URL</SelectItem>
                      <SelectItem value="regex">Custom Regex</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}
              {currentBlock.validationType === "regex" && (
                <div>
                  <Label htmlFor="regex-pattern" className="flex items-center gap-1.5">
                    Regex Pattern
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <HelpCircle className="h-3.5 w-3.5 text-muted-foreground cursor-help" />
                      </TooltipTrigger>
                      <TooltipContent>
                        <p className="max-w-xs">Advanced pattern matching for custom validation</p>
                      </TooltipContent>
                    </Tooltip>
                  </Label>
                  <Input
                    id="regex-pattern"
                    value={currentBlock.regexPattern || ""}
                    onChange={(e) => handleChange("regexPattern", e.target.value)}
                    placeholder="e.g. ^[a-zA-Z0-9]+$"
                    className="mt-1"
                  />
                </div>
              )}
              <div>
                <Label htmlFor="invalid-message" className="flex items-center gap-1.5">
                  Custom Invalid Message
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <HelpCircle className="h-3.5 w-3.5 text-muted-foreground cursor-help" />
                    </TooltipTrigger>
                    <TooltipContent>
                      <p className="max-w-xs">Message shown when the user's input doesn't pass validation</p>
                    </TooltipContent>
                  </Tooltip>
                </Label>
                <Input
                  id="invalid-message"
                  value={currentBlock.invalidMessage || ""}
                  onChange={(e) => handleChange("invalidMessage", e.target.value)}
                  placeholder="e.g. Please enter a valid value"
                  className="mt-1"
                />
                <p className="text-xs text-muted-foreground mt-1">Optional message to show when validation fails</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="min-chars" className="flex items-center gap-1.5">
                    Min Characters
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <HelpCircle className="h-3.5 w-3.5 text-muted-foreground cursor-help" />
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>Minimum number of characters required</p>
                      </TooltipContent>
                    </Tooltip>
                  </Label>
                  <Input
                    id="min-chars"
                    type="number"
                    min="0"
                    value={currentBlock.minChars || ""}
                    onChange={(e) =>
                      handleChange("minChars", e.target.value ? Number.parseInt(e.target.value) : undefined)
                    }
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="max-chars" className="flex items-center gap-1.5">
                    Max Characters
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <HelpCircle className="h-3.5 w-3.5 text-muted-foreground cursor-help" />
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>Maximum number of characters allowed</p>
                      </TooltipContent>
                    </Tooltip>
                  </Label>
                  <Input
                    id="max-chars"
                    type="number"
                    min="0"
                    value={currentBlock.maxChars || ""}
                    onChange={(e) =>
                      handleChange("maxChars", e.target.value ? Number.parseInt(e.target.value) : undefined)
                    }
                    className="mt-1"
                  />
                </div>
              </div>
            </TabsContent>
          </Tabs>
        )}

        {(currentBlock.type === "multipleChoice" || currentBlock.type === "checkbox") && (
          <div className="space-y-4">
            {currentBlock.type === "multipleChoice" && (
              <div>
                <Label htmlFor="display-method" className="flex items-center gap-1.5">
                  Display Method
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <HelpCircle className="h-3.5 w-3.5 text-muted-foreground cursor-help" />
                    </TooltipTrigger>
                    <TooltipContent>
                      <p className="max-w-xs">How the options will be displayed to users</p>
                    </TooltipContent>
                  </Tooltip>
                </Label>
                <Select
                  value={currentBlock.displayMethod || "radio"}
                  onValueChange={(value) => handleChange("displayMethod", value as MultipleChoiceDisplayMethod)}
                >
                  <SelectTrigger id="display-method" className="mt-1">
                    <SelectValue placeholder="Select display method" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="radio">Radio Buttons</SelectItem>
                    <SelectItem value="dropdown">Dropdown</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="border rounded-md overflow-hidden border-border">
              <div className="bg-muted p-3 border-b border-border">
                <Label className="font-medium flex items-center gap-1.5">
                  Options Source
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <HelpCircle className="h-3.5 w-3.5 text-muted-foreground cursor-help" />
                    </TooltipTrigger>
                    <TooltipContent>
                      <p className="max-w-xs">Choose where the options will come from</p>
                    </TooltipContent>
                  </Tooltip>
                </Label>
                <div className="flex mt-2 bg-background rounded-md p-1 border border-border">
                  <Button
                    type="button"
                    variant={optionsSource === "manual" ? "default" : "ghost"}
                    className={`flex-1 text-sm h-8 ${optionsSource === "manual" ? "" : "text-muted-foreground"}`}
                    onClick={() => toggleOptionsSource("manual")}
                  >
                    Manual Entry
                  </Button>
                  <Button
                    type="button"
                    variant={optionsSource === "api" ? "default" : "ghost"}
                    className={`flex-1 text-sm h-8 ${optionsSource === "api" ? "" : "text-muted-foreground"}`}
                    onClick={() => toggleOptionsSource("api")}
                  >
                    <Database className="h-3.5 w-3.5 mr-1" />
                    API Fetch
                  </Button>
                </div>
              </div>
              <div className="p-3">
                {optionsSource === "manual" ? (
                  <div className="space-y-2 p-3 bg-background">
                    <Label className="flex items-center gap-1.5">
                      Options
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <HelpCircle className="h-3.5 w-3.5 text-muted-foreground cursor-help" />
                        </TooltipTrigger>
                        <TooltipContent>
                          <p className="max-w-xs">The choices that will be presented to users</p>
                        </TooltipContent>
                      </Tooltip>
                    </Label>
                    {currentBlock.options?.map((option, index) => (
                      <div key={index} className="flex items-center gap-2">
                        <Input
                          value={option}
                          onChange={(e) => updateOption(index, e.target.value)}
                          className="flex-1"
                        />
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => removeOption(index)}
                          disabled={currentBlock.options?.length === 1}
                          className="text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                    <Button variant="outline" size="sm" onClick={addOption} className="mt-2">
                      <PlusCircle className="h-4 w-4 mr-2" />
                      Add Option
                    </Button>
                    <div className="mt-4 pt-4 border-t border-border">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="other-option-toggle" className="text-sm flex items-center gap-1.5">
                          Include "Other" option
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <HelpCircle className="h-3.5 w-3.5 text-muted-foreground cursor-help" />
                            </TooltipTrigger>
                            <TooltipContent>
                              <p className="max-w-xs">Adds a text field for users to enter their own option</p>
                            </TooltipContent>
                          </Tooltip>
                        </Label>
                        <Switch
                          id="other-option-toggle"
                          checked={currentBlock.hasOtherOption || false}
                          onCheckedChange={(checked) => handleChange("hasOtherOption", checked)}
                        />
                      </div>
                      {currentBlock.hasOtherOption && (
                        <div className="mt-2 pl-4 border-l-2 border-muted space-y-3">
                          <div>
                            <Label htmlFor="other-regex" className="text-sm flex items-center gap-1.5">
                              Validation Pattern (Optional)
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <HelpCircle className="h-3.5 w-3.5 text-muted-foreground cursor-help" />
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p className="max-w-xs">Pattern to validate the "Other" text input</p>
                                </TooltipContent>
                              </Tooltip>
                            </Label>
                            <Input
                              id="other-regex"
                              value={currentBlock.otherOptionRegex || ""}
                              onChange={(e) => handleChange("otherOptionRegex", e.target.value)}
                              placeholder="e.g. ^[a-zA-Z0-9]+$"
                              className="mt-1"
                            />
                          </div>
                          <div>
                            <Label htmlFor="other-invalid-message" className="text-sm flex items-center gap-1.5">
                              Invalid Message
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <HelpCircle className="h-3.5 w-3.5 text-muted-foreground cursor-help" />
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p className="max-w-xs">Message shown when the "Other" input is invalid</p>
                                </TooltipContent>
                              </Tooltip>
                            </Label>
                            <Input
                              id="other-invalid-message"
                              value={currentBlock.otherOptionInvalidMessage || ""}
                              onChange={(e) => handleChange("otherOptionInvalidMessage", e.target.value)}
                              placeholder="e.g. Please enter a valid value"
                              className="mt-1"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4 p-3 bg-background">
                    <div className="space-y-3">
                      <div>
                        <Label htmlFor="api-url" className="flex items-center gap-1.5">
                          API Endpoint URL
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <HelpCircle className="h-3.5 w-3.5 text-muted-foreground cursor-help" />
                            </TooltipTrigger>
                            <TooltipContent>
                              <p className="max-w-xs">The URL that will provide the options data</p>
                            </TooltipContent>
                          </Tooltip>
                        </Label>
                        <Input
                          id="api-url"
                          value={currentBlock.apiFetch?.url || ""}
                          onChange={(e) => updateApiFetch("url", e.target.value)}
                          placeholder="https://api.example.com/data"
                          className="mt-1"
                        />
                      </div>
                      <div>
                        <Label htmlFor="api-method" className="flex items-center gap-1.5">
                          Request Method
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <HelpCircle className="h-3.5 w-3.5 text-muted-foreground cursor-help" />
                            </TooltipTrigger>
                            <TooltipContent>
                              <p className="max-w-xs">HTTP method used to fetch the data</p>
                            </TooltipContent>
                          </Tooltip>
                        </Label>
                        <Select
                          value={currentBlock.apiFetch?.method || "GET"}
                          onValueChange={(value) => updateApiFetch("method", value)}
                        >
                          <SelectTrigger id="api-method" className="mt-1">
                            <SelectValue placeholder="Select method" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="GET">GET</SelectItem>
                            <SelectItem value="POST">POST</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label htmlFor="max-api-fields" className="flex items-center gap-1.5">
                          Max Fields to Display
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <HelpCircle className="h-3.5 w-3.5 text-muted-foreground cursor-help" />
                            </TooltipTrigger>
                            <TooltipContent>
                              <p className="max-w-xs">Maximum number of options to display from the API response</p>
                            </TooltipContent>
                          </Tooltip>
                        </Label>
                        <Select
                          value={String(currentBlock.maxApiFields || 10)}
                          onValueChange={(value) => handleChange("maxApiFields", Number(value))}
                        >
                          <SelectTrigger id="max-api-fields" className="mt-1">
                            <SelectValue placeholder="Select maximum fields" />
                          </SelectTrigger>
                          <SelectContent>
                            {maxApiFieldsOptions.map((option) => (
                              <SelectItem key={option.value} value={String(option.value)}>
                                {option.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="border border-border rounded-md p-3 bg-muted/30">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-2">
                            <Lock className="h-4 w-4 text-muted-foreground" />
                            <Label htmlFor="use-auth-api" className="text-sm font-medium flex items-center gap-1.5">
                              Use Authentication
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <HelpCircle className="h-3.5 w-3.5 text-muted-foreground cursor-help" />
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p className="max-w-xs">Add authentication to access protected APIs</p>
                                </TooltipContent>
                              </Tooltip>
                            </Label>
                          </div>
                          <Switch id="use-auth-api" checked={useAuth} onCheckedChange={handleUseAuthChange} />
                        </div>
                        {useAuth && (
                          <div className="mt-2">
                            <Label htmlFor="auth-header-api" className="text-sm flex items-center gap-1.5">
                              Authorization Header
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <HelpCircle className="h-3.5 w-3.5 text-muted-foreground cursor-help" />
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p className="max-w-xs">Usually in the format "Bearer your-token-here"</p>
                                </TooltipContent>
                              </Tooltip>
                            </Label>
                            <Input
                              id="auth-header-api"
                              value={authHeader}
                              onChange={(e) => handleAuthHeaderChange(e.target.value)}
                              placeholder="Bearer token123..."
                              className="mt-1"
                            />
                            <p className="text-xs text-muted-foreground mt-1">
                              This header will be sent with all API requests
                            </p>
                          </div>
                        )}
                      </div>
                      {currentBlock.apiFetch?.method === "POST" && (
                        <div>
                          <Label htmlFor="api-body" className="flex items-center gap-1.5">
                            Request Body (JSON)
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <HelpCircle className="h-3.5 w-3.5 text-muted-foreground cursor-help" />
                              </TooltipTrigger>
                              <TooltipContent>
                                <p className="max-w-xs">Data to send with POST requests</p>
                              </TooltipContent>
                            </Tooltip>
                          </Label>
                          <Textarea
                            id="api-body"
                            value={currentBlock.apiFetch?.body || ""}
                            onChange={(e) => updateApiFetch("body", e.target.value)}
                            placeholder='{"key": "value"}'
                            className="mt-1 font-mono text-sm"
                            rows={3}
                          />
                        </div>
                      )}
                      <Button
                        onClick={testApiEndpoint}
                        disabled={apiTestStatus === "loading" || !currentBlock.apiFetch?.url}
                        className="flex items-center"
                      >
                        {apiTestStatus === "loading" ? (
                          <>
                            <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                            Testing...
                          </>
                        ) : (
                          <>
                            <Play className="h-4 w-4 mr-2" />
                            Test API Endpoint
                          </>
                        )}
                      </Button>
                      {apiTestStatus === "error" && (
                        <Alert variant="destructive">
                          <AlertDescription>
                            {apiTestError || "An error occurred while testing the API endpoint."}
                          </AlertDescription>
                        </Alert>
                      )}
                    </div>
                    {apiTestStatus === "success" && apiResponseData && (
                      <div className="mt-4 pt-4 border-t border-border">
                        <div className="bg-muted/30 p-3 rounded-md mb-3">
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Info className="h-4 w-4" />
                            <p>Select data from the API response to populate your options</p>
                          </div>
                        </div>
                        <JsonSelector
                          data={apiResponseData}
                          onSelectArrayPath={handleSelectArrayPath}
                          onSelectLabelField={handleSelectLabelField}
                          onSelectValueField={handleSelectValueField}
                          selectedArrayPath={currentBlock.apiFetch?.responsePath}
                          selectedLabelField={currentBlock.apiFetch?.labelPath}
                          selectedValueField={currentBlock.apiFetch?.valuePath}
                        />
                      </div>
                    )}
                    {currentBlock.exampleApiData && currentBlock.exampleApiData.length > 0 && (
                      <div className="bg-primary/10 border border-primary/20 rounded-md p-3 mt-4">
                        <div className="flex items-start">
                          <Check className="h-5 w-5 text-primary mr-2 flex-shrink-0 mt-0.5" />
                          <div>
                            <p className="text-sm font-medium text-foreground">Configuration Complete</p>
                            <p className="text-xs text-muted-foreground mt-1">Example values that will be displayed:</p>
                            <div className="mt-1 flex flex-wrap gap-1">
                              {currentBlock.exampleApiData.map((item, index) => (
                                <Badge key={index} variant="outline" className="bg-background text-foreground">
                                  {item}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
        {currentBlock.type === "date" && (
          <div>
            <Label htmlFor="date-picker-type" className="flex items-center gap-1.5">
              Date Picker Type
              <Tooltip>
                <TooltipTrigger asChild>
                  <HelpCircle className="h-3.5 w-3.5 text-muted-foreground cursor-help" />
                </TooltipTrigger>
                <TooltipContent>
                  <p className="max-w-xs">Choose what kind of date selection to offer</p>
                </TooltipContent>
              </Tooltip>
            </Label>
            <Select
              value={currentBlock.datePickerType || "date"}
              onValueChange={(value) => handleChange("datePickerType", value as DatePickerType)}
            >
              <SelectTrigger id="date-picker-type" className="mt-1">
                <SelectValue placeholder="Select date picker type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="date">Date Picker</SelectItem>
                <SelectItem value="dateRange">Date Range Picker</SelectItem>
                <SelectItem value="dateTime">Date & Time Picker</SelectItem>
                <SelectItem value="time">Time Picker</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}
        {currentBlock.type === "file" && (
          <div className="space-y-4">
            <div>
              <Label htmlFor="file-types" className="flex items-center gap-1.5">
                Allowed File Types
                <Tooltip>
                  <TooltipTrigger asChild>
                    <HelpCircle className="h-3.5 w-3.5 text-muted-foreground cursor-help" />
                  </TooltipTrigger>
                  <TooltipContent>
                    <p className="max-w-xs">Comma-separated list of file extensions (e.g., .pdf,.jpg,.png)</p>
                  </TooltipContent>
                </Tooltip>
              </Label>
              <Input
                id="file-types"
                value={currentBlock.fileTypes || ""}
                onChange={(e) => handleChange("fileTypes", e.target.value)}
                placeholder="e.g. .pdf,.jpg,.png"
                className="mt-1"
              />
              <p className="text-xs text-muted-foreground mt-1">Comma-separated list of file extensions</p>
            </div>
            <div>
              <Label htmlFor="max-file-size" className="flex items-center gap-1.5">
                Maximum File Size
                <Tooltip>
                  <TooltipTrigger asChild>
                    <HelpCircle className="h-3.5 w-3.5 text-muted-foreground cursor-help" />
                  </TooltipTrigger>
                  <TooltipContent>
                    <p className="max-w-xs">Largest file size users can upload</p>
                  </TooltipContent>
                </Tooltip>
              </Label>
              <Select
                value={currentBlock.maxFileSize || "5MB"}
                onValueChange={(value) => handleChange("maxFileSize", value as FileSize)}
              >
                <SelectTrigger id="max-file-size" className="mt-1">
                  <SelectValue placeholder="Select maximum file size" />
                </SelectTrigger>
                <SelectContent>
                  {fileSizeOptions.map((size) => (
                    <SelectItem key={size} value={size}>
                      {size}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        )}
        <div className="flex items-center justify-between">
          <Label htmlFor="required-toggle" className="flex items-center gap-1.5">
            Required
            <Tooltip>
              <TooltipTrigger asChild>
                <HelpCircle className="h-3.5 w-3.5 text-muted-foreground cursor-help" />
              </TooltipTrigger>
              <TooltipContent>
                <p className="max-w-xs">Users must complete this field to submit the form</p>
              </TooltipContent>
            </Tooltip>
          </Label>
          <Switch
            id="required-toggle"
            checked={currentBlock.required}
            onCheckedChange={(checked) => handleChange("required", checked)}
          />
        </div>
        <div>
          <Label htmlFor="help-text" className="flex items-center gap-1.5">
            Help Text
            <Tooltip>
              <TooltipTrigger asChild>
                <HelpCircle className="h-3.5 w-3.5 text-muted-foreground cursor-help" />
              </TooltipTrigger>
              <TooltipContent>
                <p className="max-w-xs">Additional instructions shown below the field</p>
              </TooltipContent>
            </Tooltip>
          </Label>
          <Textarea
            id="help-text"
            value={currentBlock.helpText || ""}
            onChange={(e) => handleChange("helpText", e.target.value)}
            className="mt-1"
            placeholder="Additional instructions for this question"
          />
        </div>
      </div>
    </TooltipProvider>
  )
}

