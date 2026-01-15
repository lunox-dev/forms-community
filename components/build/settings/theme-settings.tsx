"use client"

import { useState, useEffect, useMemo } from "react"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Sun, Moon, RefreshCw, Check, Palette } from "lucide-react"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Switch } from "@/components/ui/switch"
import { cn } from "@/lib/utils"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"

interface ThemeColor {
  primary: string
  secondary: string
  accent: string
  background: string
  card: string
  border: string
  text: string
  textSecondary: string
  buttonText: string
  success: string
  warning: string
  destructive: string
}

interface AdvancedTheme {
  name: string
  light: ThemeColor
  dark: ThemeColor
  useSystemTheme: boolean
}

interface ThemeSettingsProps {
  theme: any
  onUpdateTheme: (theme: any) => void
}

// Predefined theme presets
const themePresets = [
  {
    name: "Default",
    light: {
      primary: "#8cc739",
      secondary: "#0070f3",
      accent: "#044507",
      background: "#ffffff",
      card: "#ffffff",
      border: "#e2e8f0",
      text: "#1a202c",
      textSecondary: "#718096",
      buttonText: "#ffffff",
      success: "#10b981",
      warning: "#f59e0b",
      destructive: "#ef4444",
    },
    dark: {
      primary: "#8cc739",
      secondary: "#3b82f6",
      accent: "#84cc16",
      background: "#1a202c",
      card: "#2d3748",
      border: "#4a5568",
      text: "#f7fafc",
      textSecondary: "#a0aec0",
      buttonText: "#ffffff",
      success: "#10b981",
      warning: "#f59e0b",
      destructive: "#ef4444",
    },
  },
  {
    name: "Ocean",
    light: {
      primary: "#0ea5e9",
      secondary: "#6366f1",
      accent: "#0369a1",
      background: "#f0f9ff",
      card: "#ffffff",
      border: "#e0f2fe",
      text: "#0c4a6e",
      textSecondary: "#64748b",
      buttonText: "#ffffff",
      success: "#10b981",
      warning: "#f59e0b",
      destructive: "#ef4444",
    },
    dark: {
      primary: "#0ea5e9",
      secondary: "#818cf8",
      accent: "#38bdf8",
      background: "#0c4a6e",
      card: "#075985",
      border: "#0369a1",
      text: "#e0f2fe",
      textSecondary: "#bae6fd",
      buttonText: "#ffffff",
      success: "#10b981",
      warning: "#f59e0b",
      destructive: "#ef4444",
    },
  },
  {
    name: "Sunset",
    light: {
      primary: "#f97316",
      secondary: "#ec4899",
      accent: "#ea580c",
      background: "#fff7ed",
      card: "#ffffff",
      border: "#ffedd5",
      text: "#7c2d12",
      textSecondary: "#64748b",
      buttonText: "#ffffff",
      success: "#10b981",
      warning: "#f59e0b",
      destructive: "#ef4444",
    },
    dark: {
      primary: "#f97316",
      secondary: "#ec4899",
      accent: "#fb923c",
      background: "#431407",
      card: "#7c2d12",
      border: "#9a3412",
      text: "#ffedd5",
      textSecondary: "#fed7aa",
      buttonText: "#ffffff",
      success: "#10b981",
      warning: "#f59e0b",
      destructive: "#ef4444",
    },
  },
  {
    name: "Forest",
    light: {
      primary: "#16a34a",
      secondary: "#059669",
      accent: "#15803d",
      background: "#f0fdf4",
      card: "#ffffff",
      border: "#dcfce7",
      text: "#14532d",
      textSecondary: "#64748b",
      buttonText: "#ffffff",
      success: "#10b981",
      warning: "#f59e0b",
      destructive: "#ef4444",
    },
    dark: {
      primary: "#16a34a",
      secondary: "#10b981",
      accent: "#4ade80",
      background: "#14532d",
      card: "#166534",
      border: "#15803d",
      text: "#dcfce7",
      textSecondary: "#bbf7d0",
      buttonText: "#ffffff",
      success: "#10b981",
      warning: "#f59e0b",
      destructive: "#ef4444",
    },
  },
  {
    name: "Lavender",
    light: {
      primary: "#8b5cf6",
      secondary: "#a855f7",
      accent: "#7c3aed",
      background: "#f5f3ff",
      card: "#ffffff",
      border: "#ede9fe",
      text: "#5b21b6",
      textSecondary: "#64748b",
      buttonText: "#ffffff",
      success: "#10b981",
      warning: "#f59e0b",
      destructive: "#ef4444",
    },
    dark: {
      primary: "#8b5cf6",
      secondary: "#a855f7",
      accent: "#c4b5fd",
      background: "#4c1d95",
      card: "#5b21b6",
      border: "#6d28d9",
      text: "#ede9fe",
      textSecondary: "#ddd6fe",
      buttonText: "#ffffff",
      success: "#10b981",
      warning: "#f59e0b",
      destructive: "#ef4444",
    },
  },
  {
    name: "Slate",
    light: {
      primary: "#475569",
      secondary: "#64748b",
      accent: "#334155",
      background: "#f8fafc",
      card: "#ffffff",
      border: "#e2e8f0",
      text: "#0f172a",
      textSecondary: "#64748b",
      buttonText: "#ffffff",
      success: "#10b981",
      warning: "#f59e0b",
      destructive: "#ef4444",
    },
    dark: {
      primary: "#475569",
      secondary: "#64748b",
      accent: "#94a3b8",
      background: "#0f172a",
      card: "#1e293b",
      border: "#334155",
      text: "#f8fafc",
      textSecondary: "#e2e8f0",
      buttonText: "#ffffff",
      success: "#10b981",
      warning: "#f59e0b",
      destructive: "#ef4444",
    },
  },
  {
    name: "Rose",
    light: {
      primary: "#e11d48",
      secondary: "#be123c",
      accent: "#f43f5e",
      background: "#fff1f2",
      card: "#ffffff",
      border: "#ffe4e6",
      text: "#881337",
      textSecondary: "#64748b",
      buttonText: "#ffffff",
      success: "#10b981",
      warning: "#f59e0b",
      destructive: "#ef4444",
    },
    dark: {
      primary: "#e11d48",
      secondary: "#be123c",
      accent: "#fda4af",
      background: "#881337",
      card: "#9f1239",
      border: "#be123c",
      text: "#ffe4e6",
      textSecondary: "#fecdd3",
      buttonText: "#ffffff",
      success: "#10b981",
      warning: "#f59e0b",
      destructive: "#ef4444",
    },
  },
  {
    name: "Amber",
    light: {
      primary: "#d97706",
      secondary: "#b45309",
      accent: "#f59e0b",
      background: "#fffbeb",
      card: "#ffffff",
      border: "#fef3c7",
      text: "#78350f",
      textSecondary: "#64748b",
      buttonText: "#ffffff",
      success: "#10b981",
      warning: "#f59e0b",
      destructive: "#ef4444",
    },
    dark: {
      primary: "#d97706",
      secondary: "#b45309",
      accent: "#fbbf24",
      background: "#78350f",
      card: "#92400e",
      border: "#b45309",
      text: "#fef3c7",
      textSecondary: "#fde68a",
      buttonText: "#ffffff",
      success: "#10b981",
      warning: "#f59e0b",
      destructive: "#ef4444",
    },
  },
]

// Common colors palette for the color picker
const colorPalette = [
  // Greens
  "#8cc739",
  "#16a34a",
  "#22c55e",
  "#4ade80",
  "#86efac",
  // Blues
  "#0ea5e9",
  "#3b82f6",
  "#60a5fa",
  "#93c5fd",
  "#bfdbfe",
  // Purples
  "#8b5cf6",
  "#a855f7",
  "#d946ef",
  "#c084fc",
  "#e9d5ff",
  // Reds
  "#ef4444",
  "#f87171",
  "#fca5a5",
  "#dc2626",
  "#b91c1c",
  // Oranges
  "#f97316",
  "#fb923c",
  "#fdba74",
  "#ea580c",
  "#c2410c",
  // Yellows
  "#eab308",
  "#facc15",
  "#fde047",
  "#ca8a04",
  "#a16207",
  // Grays
  "#0f172a",
  "#1e293b",
  "#475569",
  "#94a3b8",
  "#e2e8f0",
  // Misc
  "#000000",
  "#ffffff",
  "#18181b",
  "#27272a",
  "#f4f4f5",
]

// Helper function to convert HSL variables to hex colors
function convertHslToHex(hslValue: string): string {
  if (!hslValue || typeof hslValue !== "string") {
    return "#000000"
  }

  if (!hslValue.startsWith("hsl")) {
    return hslValue
  }

  // Default fallback colors for common HSL variables
  const hslMap: Record<string, string> = {
    "hsl(var(--primary))": "#8cc739",
    "hsl(var(--secondary))": "#0070f3",
    "hsl(var(--accent))": "#044507",
    "hsl(var(--background))": "#ffffff",
    "hsl(var(--card))": "#ffffff",
    "hsl(var(--border))": "#e2e8f0",
    "hsl(var(--foreground))": "#1a202c",
    "hsl(var(--muted-foreground))": "#718096",
    "hsl(var(--primary-foreground))": "#ffffff",
    "hsl(var(--success))": "#10b981",
    "hsl(var(--warning))": "#f59e0b",
    "hsl(var(--destructive))": "#ef4444",
  }

  return hslMap[hslValue] || "#000000"
}

export default function ThemeSettings({ theme, onUpdateTheme }: ThemeSettingsProps) {
  // Convert the existing theme to the new format if needed
  const initialTheme = useMemo(() => {
    const defaultTheme = themePresets[0] // Use the first preset as default

    return {
      name: theme?.name || "Custom Theme",
      useSystemTheme: theme?.useSystemTheme || false,
      light: {
        primary: theme?.light?.primary || convertHslToHex(theme?.primary || "hsl(var(--primary))"),
        secondary: theme?.light?.secondary || convertHslToHex(theme?.secondary || "hsl(var(--secondary))"),
        accent: theme?.light?.accent || convertHslToHex(theme?.accent || "hsl(var(--accent))"),
        background: theme?.light?.background || convertHslToHex(theme?.background || "hsl(var(--background))"),
        card: theme?.light?.card || convertHslToHex("hsl(var(--card))"),
        border: theme?.light?.border || convertHslToHex("hsl(var(--border))"),
        text: theme?.light?.text || convertHslToHex(theme?.text || "hsl(var(--foreground))"),
        textSecondary: theme?.light?.textSecondary || convertHslToHex("hsl(var(--muted-foreground))"),
        buttonText: theme?.light?.buttonText || convertHslToHex("hsl(var(--primary-foreground))"),
        success: theme?.light?.success || convertHslToHex("hsl(var(--success))"),
        warning: theme?.light?.warning || convertHslToHex("hsl(var(--warning))"),
        destructive: theme?.light?.destructive || convertHslToHex("hsl(var(--destructive))"),
      },
      dark: {
        primary: theme?.dark?.primary || theme?.darkPrimary || convertHslToHex(theme?.primary || "hsl(var(--primary))"),
        secondary:
          theme?.dark?.secondary ||
          theme?.darkSecondary ||
          convertHslToHex(theme?.secondary || "hsl(var(--secondary))"),
        accent: theme?.dark?.accent || theme?.darkAccent || convertHslToHex(theme?.accent || "hsl(var(--accent))"),
        background: theme?.dark?.background || theme?.darkBackground || "#1a202c",
        card: theme?.dark?.card || theme?.darkCard || "#2d3748",
        border: theme?.dark?.border || theme?.darkBorder || "#4a5568",
        text: theme?.dark?.text || theme?.darkText || "#f7fafc",
        textSecondary: theme?.dark?.textSecondary || theme?.darkTextSecondary || "#a0aec0",
        buttonText: theme?.dark?.buttonText || theme?.darkButtonText || "#ffffff",
        success: theme?.dark?.success || theme?.darkSuccess || "#10b981",
        warning: theme?.dark?.warning || theme?.darkWarning || "#f59e0b",
        destructive: theme?.dark?.destructive || theme?.darkDestructive || "#ef4444",
      },
    }
  }, [theme])

  const [currentTheme, setCurrentTheme] = useState<AdvancedTheme>(initialTheme)
  const [activeTab, setActiveTab] = useState<"light" | "dark">("light")
  const [themeName, setThemeName] = useState(initialTheme.name)
  const [previewMode, setPreviewMode] = useState<"light" | "dark">("light")
  const [useSystemTheme, setUseSystemTheme] = useState(initialTheme.useSystemTheme)
  const [hasChanges, setHasChanges] = useState(false)

  // Track changes to determine if Apply button should be enabled
  useEffect(() => {
    const themeChanged =
      JSON.stringify(currentTheme.light) !== JSON.stringify(initialTheme.light) ||
      JSON.stringify(currentTheme.dark) !== JSON.stringify(initialTheme.dark) ||
      themeName !== initialTheme.name ||
      useSystemTheme !== initialTheme.useSystemTheme

    setHasChanges(themeChanged)
  }, [currentTheme, themeName, useSystemTheme, initialTheme])

  const handleColorChange = (colorKey: keyof ThemeColor, value: string) => {
    setCurrentTheme((prev) => ({
      ...prev,
      [activeTab]: {
        ...prev[activeTab],
        [colorKey]: value,
      },
    }))
  }

  const applyTheme = () => {
    // Create a properly structured theme object for the JSON
    // This format matches what the form expects in the JSON
    const updatedTheme = {
      name: themeName,
      useSystemTheme,
      light: { ...currentTheme.light },
      dark: { ...currentTheme.dark },
      // Also include the legacy format properties for backward compatibility
      primary: currentTheme.light.primary,
      secondary: currentTheme.light.secondary,
      accent: currentTheme.light.accent,
      background: currentTheme.light.background,
      text: currentTheme.light.text,
    }

    onUpdateTheme(updatedTheme)
    setHasChanges(false)
  }

  const applyPreset = (preset: any) => {
    setCurrentTheme({
      ...currentTheme,
      light: { ...preset.light },
      dark: { ...preset.dark },
    })
    setThemeName(preset.name)
  }

  const resetTheme = () => {
    setCurrentTheme(initialTheme)
    setThemeName(initialTheme.name)
    setUseSystemTheme(initialTheme.useSystemTheme)
    setHasChanges(false)
  }

  // Helper function to determine if a color is light or dark
  const isColorLight = (color: string) => {
    // Simple implementation - convert hex to RGB and check brightness
    let hex = color.replace("#", "")
    if (hex.length === 3) {
      hex = hex
        .split("")
        .map((h) => h + h)
        .join("")
    }

    // Handle HSL values
    if (color.startsWith("hsl")) {
      return true // Default to light for HSL values
    }

    const r = Number.parseInt(hex.substr(0, 2), 16)
    const g = Number.parseInt(hex.substr(2, 2), 16)
    const b = Number.parseInt(hex.substr(4, 2), 16)

    // Calculate perceived brightness
    const brightness = (r * 299 + g * 587 + b * 114) / 1000
    return brightness > 128
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-medium text-accent flex items-center">
          <Palette className="h-5 w-5 mr-2" />
          Theme Customization
        </h3>
        <div className="flex items-center space-x-2">
          <Button variant="outline" size="sm" onClick={resetTheme} disabled={!hasChanges}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Reset
          </Button>
          <Button size="sm" onClick={applyTheme} disabled={!hasChanges}>
            <Check className="h-4 w-4 mr-2" />
            Apply Theme
          </Button>
        </div>
      </div>

      <Card className="p-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="space-y-4 md:col-span-2">
            <div className="flex justify-between items-center mb-4">
              <div>
                <Label htmlFor="theme-name">Theme Name</Label>
                <Input
                  id="theme-name"
                  value={themeName}
                  onChange={(e) => setThemeName(e.target.value)}
                  className="mt-1"
                />
              </div>
              <div className="flex items-center space-x-2">
                <Label htmlFor="use-system-theme" className="cursor-pointer">
                  Use System Theme
                </Label>
                <Switch id="use-system-theme" checked={useSystemTheme} onCheckedChange={setUseSystemTheme} />
              </div>
            </div>

            <div className="mb-6">
              <h4 className="font-medium mb-3">Theme Presets</h4>
              <ScrollArea className="h-20 w-full rounded-md border">
                <div className="flex flex-wrap gap-2 p-2">
                  {themePresets.map((preset) => (
                    <TooltipProvider key={preset.name}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => applyPreset(preset)}
                            className="relative overflow-hidden h-16 w-24"
                          >
                            <div className="absolute inset-0 flex flex-col">
                              <div className="w-full h-1/2 flex">
                                <div className="w-1/3 h-full" style={{ backgroundColor: preset.light.primary }}></div>
                                <div className="w-1/3 h-full" style={{ backgroundColor: preset.light.secondary }}></div>
                                <div className="w-1/3 h-full" style={{ backgroundColor: preset.light.accent }}></div>
                              </div>
                              <div className="w-full h-1/2 flex">
                                <div className="w-1/3 h-full" style={{ backgroundColor: preset.dark.primary }}></div>
                                <div className="w-1/3 h-full" style={{ backgroundColor: preset.dark.secondary }}></div>
                                <div className="w-1/3 h-full" style={{ backgroundColor: preset.dark.accent }}></div>
                              </div>
                            </div>
                            <span className="relative z-10 text-xs font-medium bg-background/80 px-2 py-1 rounded">
                              {preset.name}
                            </span>
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>{preset.name} Theme</p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  ))}
                </div>
              </ScrollArea>
            </div>

            <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as "light" | "dark")}>
              <TabsList className="grid grid-cols-2 mb-4">
                <TabsTrigger value="light" className="flex items-center">
                  <Sun className="h-4 w-4 mr-2" />
                  Light Mode
                </TabsTrigger>
                <TabsTrigger value="dark" className="flex items-center">
                  <Moon className="h-4 w-4 mr-2" />
                  Dark Mode
                </TabsTrigger>
              </TabsList>

              {["light", "dark"].map((mode) => (
                <TabsContent key={mode} value={mode} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <ColorPicker
                      label="Primary Color"
                      value={currentTheme[mode as "light" | "dark"].primary}
                      onChange={(value) => handleColorChange("primary", value)}
                    />
                    <ColorPicker
                      label="Secondary Color"
                      value={currentTheme[mode as "light" | "dark"].secondary}
                      onChange={(value) => handleColorChange("secondary", value)}
                    />
                    <ColorPicker
                      label="Accent Color"
                      value={currentTheme[mode as "light" | "dark"].accent}
                      onChange={(value) => handleColorChange("accent", value)}
                    />
                    <ColorPicker
                      label="Background Color"
                      value={currentTheme[mode as "light" | "dark"].background}
                      onChange={(value) => handleColorChange("background", value)}
                    />
                    <ColorPicker
                      label="Card Color"
                      value={currentTheme[mode as "light" | "dark"].card}
                      onChange={(value) => handleColorChange("card", value)}
                    />
                    <ColorPicker
                      label="Border Color"
                      value={currentTheme[mode as "light" | "dark"].border}
                      onChange={(value) => handleColorChange("border", value)}
                    />
                    <ColorPicker
                      label="Text Color"
                      value={currentTheme[mode as "light" | "dark"].text}
                      onChange={(value) => handleColorChange("text", value)}
                    />
                    <ColorPicker
                      label="Secondary Text Color"
                      value={currentTheme[mode as "light" | "dark"].textSecondary}
                      onChange={(value) => handleColorChange("textSecondary", value)}
                    />
                    <ColorPicker
                      label="Button Text Color"
                      value={currentTheme[mode as "light" | "dark"].buttonText}
                      onChange={(value) => handleColorChange("buttonText", value)}
                    />
                    <ColorPicker
                      label="Success Color"
                      value={currentTheme[mode as "light" | "dark"].success}
                      onChange={(value) => handleColorChange("success", value)}
                    />
                    <ColorPicker
                      label="Warning Color"
                      value={currentTheme[mode as "light" | "dark"].warning}
                      onChange={(value) => handleColorChange("warning", value)}
                    />
                    <ColorPicker
                      label="Destructive Color"
                      value={currentTheme[mode as "light" | "dark"].destructive}
                      onChange={(value) => handleColorChange("destructive", value)}
                    />
                  </div>
                </TabsContent>
              ))}
            </Tabs>
          </div>

          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h4 className="font-medium">Preview</h4>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPreviewMode(previewMode === "light" ? "dark" : "light")}
                className="flex items-center"
              >
                {previewMode === "light" ? (
                  <>
                    <Moon className="h-4 w-4 mr-2" />
                    Dark Preview
                  </>
                ) : (
                  <>
                    <Sun className="h-4 w-4 mr-2" />
                    Light Preview
                  </>
                )}
              </Button>
            </div>

            <div
              className="rounded-lg overflow-hidden shadow-sm"
              style={{
                backgroundColor: currentTheme[previewMode].background,
                color: currentTheme[previewMode].text,
                border: `1px solid ${currentTheme[previewMode].border}`,
              }}
            >
              <div
                className="p-4"
                style={{
                  borderBottom: `1px solid ${currentTheme[previewMode].border}`,
                }}
              >
                <h3 className="font-bold text-lg" style={{ color: currentTheme[previewMode].accent }}>
                  Form Preview
                </h3>
                <p className="text-sm" style={{ color: currentTheme[previewMode].textSecondary }}>
                  This is how your form will look
                </p>
              </div>
              <div className="p-4 space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1" style={{ color: currentTheme[previewMode].text }}>
                    Full Name
                  </label>
                  <input
                    type="text"
                    className="w-full px-3 py-2 rounded-md"
                    style={{
                      backgroundColor: currentTheme[previewMode].card,
                      border: `1px solid ${currentTheme[previewMode].border}`,
                      color: currentTheme[previewMode].text,
                    }}
                    placeholder="John Doe"
                  />
                  <p className="text-xs mt-1" style={{ color: currentTheme[previewMode].textSecondary }}>
                    Enter your full name as it appears on your ID
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1" style={{ color: currentTheme[previewMode].text }}>
                    Select an option
                  </label>
                  <div className="space-y-2">
                    <div
                      className="p-2 rounded-md flex items-center"
                      style={{
                        backgroundColor: currentTheme[previewMode].card,
                      }}
                    >
                      <div
                        className="w-4 h-4 rounded-full mr-2"
                        style={{ backgroundColor: currentTheme[previewMode].primary }}
                      ></div>
                      <span>Option One</span>
                    </div>
                    <div
                      className="p-2 rounded-md flex items-center"
                      style={{
                        backgroundColor: currentTheme[previewMode].card,
                        border: `1px solid ${currentTheme[previewMode].border}`,
                      }}
                    >
                      <div
                        className="w-4 h-4 rounded-full mr-2"
                        style={{ border: `1px solid ${currentTheme[previewMode].primary}` }}
                      ></div>
                      <span>Option Two</span>
                    </div>
                  </div>
                </div>

                <div className="flex space-x-2">
                  <button
                    className="px-4 py-2 rounded-md"
                    style={{
                      backgroundColor: currentTheme[previewMode].primary,
                      color: currentTheme[previewMode].buttonText,
                    }}
                  >
                    Submit
                  </button>
                  <button
                    className="px-4 py-2 rounded-md"
                    style={{
                      backgroundColor: "transparent",
                      border: `1px solid ${currentTheme[previewMode].border}`,
                      color: currentTheme[previewMode].text,
                    }}
                  >
                    Cancel
                  </button>
                </div>

                <div
                  className="p-3 rounded-md"
                  style={{
                    backgroundColor: currentTheme[previewMode].card,
                    borderTop: `1px solid ${currentTheme[previewMode].border}`,
                    borderRight: `1px solid ${currentTheme[previewMode].border}`,
                    borderBottom: `1px solid ${currentTheme[previewMode].border}`,
                    borderLeft: `4px solid ${currentTheme[previewMode].accent}`,
                  }}
                >
                  <p className="text-sm" style={{ color: currentTheme[previewMode].text }}>
                    This is a note or instruction that might appear in your form.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-4">
              <h5 className="text-sm font-medium mb-2">Theme JSON Preview</h5>
              <div className="bg-muted p-2 rounded-md text-xs overflow-auto max-h-32">
                <pre>
                  {JSON.stringify(
                    {
                      name: themeName,
                      useSystemTheme,
                      light: currentTheme.light,
                      dark: currentTheme.dark,
                      // Legacy format for backward compatibility
                      primary: currentTheme.light.primary,
                      secondary: currentTheme.light.secondary,
                      accent: currentTheme.light.accent,
                      background: currentTheme.light.background,
                      text: currentTheme.light.text,
                    },
                    null,
                    2,
                  )}
                </pre>
              </div>
            </div>
          </div>
        </div>
      </Card>
    </div>
  )
}

interface ColorPickerProps {
  label: string
  value: string
  onChange: (value: string) => void
}

function ColorPicker({ label, value, onChange }: ColorPickerProps) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <div className="flex items-center space-x-2">
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className="w-full justify-between"
              style={{
                backgroundColor: value,
                color: isColorLight(value) ? "#000000" : "#ffffff",
                borderColor: "hsl(var(--border))",
              }}
            >
              <span className="truncate">{value}</span>
              <div className="h-4 w-4 rounded-full border" style={{ backgroundColor: value }} />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-64">
            <div className="space-y-2">
              <div className="flex justify-between">
                <Label>Color</Label>
                <div className="flex items-center space-x-2">
                  <div className="h-5 w-5 rounded-full border" style={{ backgroundColor: value }} />
                  <span className="text-xs">{value}</span>
                </div>
              </div>
              <Input
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder="#000000 or hsl value"
                className="mb-2"
              />
              <div className="grid grid-cols-5 gap-1">
                {colorPalette.map((color) => (
                  <button
                    key={color}
                    className={cn(
                      "h-6 w-6 rounded-md border border-gray-200",
                      value === color && "ring-2 ring-primary",
                    )}
                    style={{ backgroundColor: color }}
                    onClick={() => onChange(color)}
                    title={color}
                  />
                ))}
              </div>
            </div>
          </PopoverContent>
        </Popover>
      </div>
    </div>
  )
}

// Helper function to determine if a color is light or dark
function isColorLight(color: string) {
  // Simple implementation - convert hex to RGB and check brightness
  if (!color.startsWith("#")) {
    return true // Default for non-hex colors
  }

  let hex = color.replace("#", "")
  if (hex.length === 3) {
    hex = hex
      .split("")
      .map((h) => h + h)
      .join("")
  }

  const r = Number.parseInt(hex.substr(0, 2), 16)
  const g = Number.parseInt(hex.substr(2, 2), 16)
  const b = Number.parseInt(hex.substr(4, 2), 16)

  // Calculate perceived brightness
  const brightness = (r * 299 + g * 587 + b * 114) / 1000
  return brightness > 128
}

