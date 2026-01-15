export type BlockType = "text" | "textarea" | "multipleChoice" | "checkbox" | "date" | "file"

export type TextValidationType = "text" | "email" | "number" | "phone" | "url" | "regex"

export type DatePickerType = "date" | "dateRange" | "dateTime" | "time"

export type FileSize = "1MB" | "5MB" | "10MB" | "15MB" | "20MB" | "50MB" | "100MB"

export type MultipleChoiceDisplayMethod = "radio" | "dropdown"

export interface ApiFetchConfig {
  url: string
  method: string
  body?: string
  responsePath?: string
  labelPath?: string
  valuePath?: string
  enabled: boolean
  authHeader?: string
  headers?: Record<string, string>
}

export interface ThemeColor {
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

export interface Theme {
  name?: string
  light?: ThemeColor
  dark?: ThemeColor
  useSystemTheme?: boolean
  // Legacy theme properties
  primary?: string
  secondary?: string
  accent?: string
  background?: string
  text?: string
}

export interface Block {
  id: string
  key?: string
  type: string
  label: string
  required?: boolean
  helpText?: string
  placeholder?: string
  validationType?: string
  minChars?: number
  maxChars?: number
  regexPattern?: string
  options?: string[]
  exampleApiData?: string[]
  displayMethod?: string
  hasOtherOption?: boolean
  otherOptionRegex?: string
  otherOptionInvalidMessage?: string
  datePickerType?: string
  fileTypes?: string
  maxFileSize?: string
  apiFetch?: ApiFetchConfig
  maxApiFields?: number
  useRichText?: boolean
  invalidMessage?: string
  enabled?: boolean
}

export interface Section {
  id: string
  key: string
  title: string
  description: string
  blocks: Block[]
  collapsed?: boolean
  repeatable?: boolean
  minInstances?: number
  maxInstances?: number
  instanceLabel?: string // Label for each instance (e.g., "Service", "Education", etc.)
}

export interface Page {
  id: string
  key: string
  title: string
  description: string
  sections: Section[]
}

export interface FormSettings {
  apiIntegration: boolean
  webhook: boolean
  pdfVerify: boolean
  confirmationEmail: boolean
  emailSubject?: string
  emailBody?: string
  emailSender?: string
  customPayload?: string
  customVariables?: Array<{ id: string; fieldId: string; customName: string }>
  webhookPayload?: string
  webhookEvents?: {
    onSubmit: boolean
    onSave: boolean
    onError: boolean
  }
}

// Update the FormStructure interface to include submission deadline and max responses
export interface FormStructure {
  id: string
  key: string
  title: string
  description: string
  pages: Page[]
  settings: FormSettings
  status?: "draft" | "published" | "archived" | "closed"
  lastSaved?: string
  url?: string | null
  submissionDeadline?: string | null
  maxResponses?: number | null
  sharedUsers?: Array<{
    user: {
      name: string
      email: string
    }
    permissions: string[]
  }>
  formUsers?: Array<{
    userId: string
    name: string
    permissions: string[]
    settings: {
      preference: {
        auto_save: boolean
      }
    }
  }>
  currentUser?: {
    permissions: string[]
    settings: {
      preferences: {
        auto_save: boolean
      }
    }
  }
  theme: Theme
  viewOnly?: boolean // Add this flag to indicate view-only mode
}

