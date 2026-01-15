export const getDefaultThemeValues = (themeKey: string) => ({
  primary: "#8cc739",
  secondary: "#0070f3",
  accent: "#044507",
  background: themeKey === "dark" ? "#1a1a1a" : "#ffffff",
  text: themeKey === "dark" ? "#ffffff" : "#1a202c",
  card: themeKey === "dark" ? "#2a2a2a" : "#ffffff",
  border: themeKey === "dark" ? "#444444" : "#e2e8f0",
  textSecondary: themeKey === "dark" ? "#a0aec0" : "#718096",
  buttonText: "#ffffff",
  destructive: "#ef4444",
})

export const getFormTheme = (themeModeObject: any, defaultThemeValues: ReturnType<typeof getDefaultThemeValues>) => ({
  primary: themeModeObject.primary || defaultThemeValues.primary,
  secondary: themeModeObject.secondary || defaultThemeValues.secondary,
  accent: themeModeObject.accent || defaultThemeValues.accent,
  background: themeModeObject.background || defaultThemeValues.background,
  text: themeModeObject.text || defaultThemeValues.text,
  card: themeModeObject.card || defaultThemeValues.card,
  border: themeModeObject.border || defaultThemeValues.border,
  textSecondary: themeModeObject.textSecondary || defaultThemeValues.textSecondary,
  buttonText: themeModeObject.buttonText || defaultThemeValues.buttonText,
  destructive: themeModeObject.destructive || defaultThemeValues.destructive,
}) 