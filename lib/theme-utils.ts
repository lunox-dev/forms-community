import type { Theme, ThemeColor } from "@/lib/block-types"

/**
 * Converts a theme from any format (legacy or new) to the full structured format
 */
export function normalizeTheme(theme: any): Theme {
  // If the theme already has light/dark properties, ensure they're complete
  if (theme?.light) {
    return {
      name: theme.name || "Custom Theme",
      useSystemTheme: theme.useSystemTheme || false,
      light: {
        primary: theme.light.primary || "#8cc739",
        secondary: theme.light.secondary || "#0070f3",
        accent: theme.light.accent || "#044507",
        background: theme.light.background || "#ffffff",
        text: theme.light.text || "#1a202c",
        card: theme.light.card || "#ffffff",
        border: theme.light.border || "#e2e8f0",
        textSecondary: theme.light.textSecondary || "#718096",
        buttonText: theme.light.buttonText || "#ffffff",
        success: theme.light.success || "#10b981",
        warning: theme.light.warning || "#f59e0b",
        destructive: theme.light.destructive || "#ef4444",
      },
      dark: theme.dark || {
        primary: theme.light.primary || "#8cc739",
        secondary: theme.light.secondary || "#0070f3",
        accent: theme.light.accent || "#044507",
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
      primary: theme.light.primary || theme.primary || "#8cc739",
      secondary: theme.light.secondary || theme.secondary || "#0070f3",
      accent: theme.light.accent || theme.accent || "#044507",
      background: theme.light.background || theme.background || "#ffffff",
      text: theme.light.text || theme.text || "#1a202c",
    }
  }

  // Convert from legacy format to new format
  return {
    name: theme?.name || "Default Theme",
    useSystemTheme: theme?.useSystemTheme || false,
    // Legacy properties for backward compatibility
    primary: theme?.primary || "#8cc739",
    secondary: theme?.secondary || "#0070f3",
    accent: theme?.accent || "#044507",
    background: theme?.background || "#ffffff",
    text: theme?.text || "#1a202c",
    // New structured format
    light: {
      primary: theme?.primary || "#8cc739",
      secondary: theme?.secondary || "#0070f3",
      accent: theme?.accent || "#044507",
      background: theme?.background || "#ffffff",
      text: theme?.text || "#1a202c",
      card: "#ffffff",
      border: "#e2e8f0",
      textSecondary: "#718096",
      buttonText: "#ffffff",
      success: "#10b981",
      warning: "#f59e0b",
      destructive: "#ef4444",
    },
    dark: {
      primary: theme?.primary || "#8cc739",
      secondary: theme?.secondary || "#0070f3",
      accent: theme?.accent || "#044507",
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
  }
}

/**
 * Extracts the appropriate theme colors based on mode
 */
export function getThemeColors(theme: Theme, mode: "light" | "dark" = "light"): ThemeColor {
  if (mode === "dark" && theme.dark) {
    return theme.dark
  }

  if (theme.light) {
    return theme.light
  }

  // Fallback to legacy format
  return {
    primary: theme.primary || "#8cc739",
    secondary: theme.secondary || "#0070f3",
    accent: theme.accent || "#044507",
    background: theme.background || "#ffffff",
    text: theme.text || "#1a202c",
    card: "#ffffff",
    border: "#e2e8f0",
    textSecondary: "#718096",
    buttonText: "#ffffff",
    success: "#10b981",
    warning: "#f59e0b",
    destructive: "#ef4444",
  }
}

