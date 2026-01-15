"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Check, Copy, RefreshCw } from "lucide-react"

interface JsonEditorProps {
  formStructure: any
  onUpdate: (updatedJson: any) => void
}

export default function JsonEditor({ formStructure, onUpdate }: JsonEditorProps) {
  const [jsonValue, setJsonValue] = useState("")
  const [isValid, setIsValid] = useState(true)
  const [errorMessage, setErrorMessage] = useState("")
  const [copied, setCopied] = useState(false)

  // Update the editor when the form structure changes
  useEffect(() => {
    try {
      // Ensure the theme is properly structured
      const formStructureWithTheme = {
        ...formStructure,
        theme: formStructure.theme
          ? {
              name: formStructure.theme.name || "Custom Theme",
              useSystemTheme: formStructure.theme.useSystemTheme || false,
              light: formStructure.theme.light || {
                primary: formStructure.theme.primary || "#8cc739",
                secondary: formStructure.theme.secondary || "#0070f3",
                accent: formStructure.theme.accent || "#044507",
                background: formStructure.theme.background || "#ffffff",
                text: formStructure.theme.text || "#1a202c",
                card: "#ffffff",
                border: "#e2e8f0",
                textSecondary: "#718096",
                buttonText: "#ffffff",
                success: "#10b981",
                warning: "#f59e0b",
                destructive: "#ef4444",
              },
              dark: formStructure.theme.dark || {
                primary: formStructure.theme.primary || "#8cc739",
                secondary: formStructure.theme.secondary || "#0070f3",
                accent: formStructure.theme.accent || "#044507",
                background: "#1a202c",
                text: "#f7fafc",
                card: "#2d3748",
                border: "#4a5568",
                textSecondary: "#a0aec0",
                buttonText: "#ffffff",
                success: "#10b981",
                warning: "#f59e0b",
                destructive: "#ef4444",
              },
              // Include legacy properties for backward compatibility
              primary: formStructure.theme.light?.primary || formStructure.theme.primary || "#8cc739",
              secondary: formStructure.theme.light?.secondary || formStructure.theme.secondary || "#0070f3",
              accent: formStructure.theme.light?.accent || formStructure.theme.accent || "#044507",
              background: formStructure.theme.light?.background || formStructure.theme.background || "#ffffff",
              text: formStructure.theme.light?.text || formStructure.theme.text || "#1a202c",
            }
          : {
              name: "Default Theme",
              useSystemTheme: false,
              light: {
                primary: "#8cc739",
                secondary: "#0070f3",
                accent: "#044507",
                background: "#ffffff",
                text: "#1a202c",
                card: "#ffffff",
                border: "#e2e8f0",
                textSecondary: "#718096",
                buttonText: "#ffffff",
                success: "#10b981",
                warning: "#f59e0b",
                destructive: "#ef4444",
              },
              dark: {
                primary: "#8cc739",
                secondary: "#0070f3",
                accent: "#044507",
                background: "#1a202c",
                text: "#f7fafc",
                card: "#2d3748",
                border: "#4a5568",
                textSecondary: "#a0aec0",
                buttonText: "#ffffff",
                success: "#10b981",
                warning: "#f59e0b",
                destructive: "#ef4444",
              },
              primary: "#8cc739",
              secondary: "#0070f3",
              accent: "#044507",
              background: "#ffffff",
              text: "#1a202c",
            },
      }

      const formatted = JSON.stringify(formStructureWithTheme, null, 2)
      setJsonValue(formatted)
      setIsValid(true)
      setErrorMessage("")
    } catch (error) {
      setIsValid(false)
      setErrorMessage("Invalid JSON structure")
    }
  }, [formStructure])

  const handleJsonChange = (value: string) => {
    setJsonValue(value)
    try {
      const parsed = JSON.parse(value)
      setIsValid(true)
      setErrorMessage("")
    } catch (error) {
      setIsValid(false)
      setErrorMessage("Invalid JSON: " + (error as Error).message)
    }
  }

  const applyChanges = () => {
    if (!isValid) return

    try {
      const parsed = JSON.parse(jsonValue)

      // Ensure the theme structure is properly handled
      if (parsed.theme) {
        // Make sure the theme has both light and dark properties
        if (!parsed.theme.light) {
          parsed.theme.light = {
            primary: parsed.theme.primary || "#8cc739",
            secondary: parsed.theme.secondary || "#0070f3",
            accent: parsed.theme.accent || "#044507",
            background: parsed.theme.background || "#ffffff",
            text: parsed.theme.text || "#1a202c",
            card: "#ffffff",
            border: "#e2e8f0",
            textSecondary: "#718096",
            buttonText: "#ffffff",
            success: "#10b981",
            warning: "#f59e0b",
            destructive: "#ef4444",
          }
        }

        if (!parsed.theme.dark) {
          parsed.theme.dark = {
            primary: parsed.theme.primary || "#8cc739",
            secondary: parsed.theme.secondary || "#0070f3",
            accent: parsed.theme.accent || "#044507",
            background: "#1a202c",
            text: "#f7fafc",
            card: "#2d3748",
            border: "#4a5568",
            textSecondary: "#a0aec0",
            buttonText: "#ffffff",
            success: "#10b981",
            warning: "#f59e0b",
            destructive: "#ef4444",
          }
        }

        // Ensure legacy properties are present for backward compatibility
        parsed.theme.primary = parsed.theme.light.primary || parsed.theme.primary || "#8cc739"
        parsed.theme.secondary = parsed.theme.light.secondary || parsed.theme.secondary || "#0070f3"
        parsed.theme.accent = parsed.theme.light.accent || parsed.theme.accent || "#044507"
        parsed.theme.background = parsed.theme.light.background || parsed.theme.background || "#ffffff"
        parsed.theme.text = parsed.theme.light.text || parsed.theme.text || "#1a202c"
      }

      onUpdate(parsed)
    } catch (error) {
      setIsValid(false)
      setErrorMessage("Failed to apply changes: " + (error as Error).message)
    }
  }

  const copyToClipboard = () => {
    navigator.clipboard.writeText(jsonValue)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const resetJson = () => {
    try {
      // Ensure the theme is properly structured
      const formStructureWithTheme = {
        ...formStructure,
        theme: formStructure.theme
          ? {
              name: formStructure.theme.name || "Custom Theme",
              useSystemTheme: formStructure.theme.useSystemTheme || false,
              light: formStructure.theme.light || {
                primary: formStructure.theme.primary || "#8cc739",
                secondary: formStructure.theme.secondary || "#0070f3",
                accent: formStructure.theme.accent || "#044507",
                background: formStructure.theme.background || "#ffffff",
                text: formStructure.theme.text || "#1a202c",
                card: "#ffffff",
                border: "#e2e8f0",
                textSecondary: "#718096",
                buttonText: "#ffffff",
                success: "#10b981",
                warning: "#f59e0b",
                destructive: "#ef4444",
              },
              dark: formStructure.theme.dark || {
                primary: formStructure.theme.primary || "#8cc739",
                secondary: formStructure.theme.secondary || "#0070f3",
                accent: formStructure.theme.accent || "#044507",
                background: "#1a202c",
                text: "#f7fafc",
                card: "#2d3748",
                border: "#4a5568",
                textSecondary: "#a0aec0",
                buttonText: "#ffffff",
                success: "#10b981",
                warning: "#f59e0b",
                destructive: "#ef4444",
              },
              // Include legacy properties for backward compatibility
              primary: formStructure.theme.light?.primary || formStructure.theme.primary || "#8cc739",
              secondary: formStructure.theme.light?.secondary || formStructure.theme.secondary || "#0070f3",
              accent: formStructure.theme.light?.accent || formStructure.theme.accent || "#044507",
              background: formStructure.theme.light?.background || formStructure.theme.background || "#ffffff",
              text: formStructure.theme.light?.text || formStructure.theme.text || "#1a202c",
            }
          : {
              name: "Default Theme",
              useSystemTheme: false,
              light: {
                primary: "#8cc739",
                secondary: "#0070f3",
                accent: "#044507",
                background: "#ffffff",
                text: "#1a202c",
                card: "#ffffff",
                border: "#e2e8f0",
                textSecondary: "#718096",
                buttonText: "#ffffff",
                success: "#10b981",
                warning: "#f59e0b",
                destructive: "#ef4444",
              },
              dark: {
                primary: "#8cc739",
                secondary: "#0070f3",
                accent: "#044507",
                background: "#1a202c",
                text: "#f7fafc",
                card: "#2d3748",
                border: "#4a5568",
                textSecondary: "#a0aec0",
                buttonText: "#ffffff",
                success: "#10b981",
                warning: "#f59e0b",
                destructive: "#ef4444",
              },
              primary: "#8cc739",
              secondary: "#0070f3",
              accent: "#044507",
              background: "#ffffff",
              text: "#1a202c",
            },
      }

      const formatted = JSON.stringify(formStructureWithTheme, null, 2)
      setJsonValue(formatted)
      setIsValid(true)
      setErrorMessage("")
    } catch (error) {
      setIsValid(false)
      setErrorMessage("Invalid JSON structure")
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-lg font-medium text-[#044507]">JSON Editor</h3>
          <p className="text-sm text-gray-500">Edit the form structure directly in JSON format</p>
        </div>
        <div className="flex space-x-2">
          <Button variant="outline" size="sm" onClick={copyToClipboard} className="flex items-center">
            {copied ? <Check className="h-4 w-4 mr-1" /> : <Copy className="h-4 w-4 mr-1" />}
            {copied ? "Copied!" : "Copy"}
          </Button>
          <Button variant="outline" size="sm" onClick={resetJson} className="flex items-center">
            <RefreshCw className="h-4 w-4 mr-1" />
            Reset
          </Button>
        </div>
      </div>

      <div className={`border rounded-md ${!isValid ? "border-red-500" : ""}`}>
        <textarea
          value={jsonValue}
          onChange={(e) => handleJsonChange(e.target.value)}
          className="w-full h-[500px] p-4 font-mono text-sm resize-none focus:outline-none rounded-md"
          spellCheck="false"
        />
      </div>

      {!isValid && <div className="text-red-500 text-sm">{errorMessage}</div>}

      <Button onClick={applyChanges} disabled={!isValid} className="bg-[#8cc739] hover:bg-[#7ab32d] text-white">
        Apply Changes
      </Button>
    </div>
  )
}

