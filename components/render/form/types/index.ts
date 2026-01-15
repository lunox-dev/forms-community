import type { FormStructure, Block, Section } from "@/lib/block-types"

export type ValidationErrors = Record<string, string | null>

export interface FormPreviewProps {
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

export interface PreviewComponentProps {
  block: Block
  theme: any
  value?: string | string[]
  onChange?: (value: any) => void
  onBlur?: () => void
  error?: string | null
  isEndUserView?: boolean
  instanceIndex?: number
  actualSetValidationErrors?: React.Dispatch<React.SetStateAction<Record<string, string | null>>>
}

export interface RepeatableSectionProps {
  section: Section
  formTheme: any
  actualSectionInstances: Record<string, number>
  actualSetSectionInstances: (newInstances: Record<string, number> | ((prev: Record<string, number>) => Record<string, number>)) => void
  renderBlockPreview: (block: Block, instanceIndex?: number) => React.ReactNode
  debugCounter: number
} 