"use client"

import type React from "react"

import { useState, useEffect, useRef, useCallback } from "react"
import { nanoid } from "nanoid"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import BlockEditor from "@/components/build/editor/block-editor"
import PagesList from "@/components/build/editor/pages-list"
import PageContent from "@/components/build/editor/page-content"
import FormSettings from "@/components/build/settings/form-settings"
import FormBuilderHeader from "@/components/build/form-builder-header"
import FormRender from "@/components/render/form"
import type { Block, BlockType, FormStructure, Page, Section } from "@/lib/block-types"
import { generateKey } from "@/lib/utils"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { EyeOff, AlertTriangle, Lock } from "lucide-react"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"

interface FormBuilderProps {
  initialFormData?: FormStructure
  onSaveForm?: (formData: FormStructure) => void
}

export default function FormBuilder({ initialFormData, onSaveForm }: FormBuilderProps) {
  // Initialize with a default form structure or the provided initialFormData
  const [form, setForm] = useState<FormStructure>(() => {
    if (initialFormData) {
      return initialFormData
    }

    // Default form structure if no initialFormData is provided
    const defaultForm: FormStructure = {
      id: nanoid(),
      key: generateKey(),
      title: "Untitled Form",
      description: "",
      pages: [
        {
          id: nanoid(),
          key: generateKey(),
          title: "Page 1",
          description: "",
          sections: [
            {
              id: nanoid(),
              key: generateKey(),
              title: "Section 1",
              description: "",
              blocks: [],
              collapsed: false,
            },
          ],
        },
      ],
      settings: {
        apiIntegration: false,
        webhook: false,
        pdfVerify: false,
        confirmationEmail: false,
      },
      status: "draft",
      lastSaved: new Date().toISOString(),
      theme: {
        primary: "hsl(var(--primary))",
        secondary: "hsl(var(--secondary))",
        accent: "hsl(var(--accent))",
        background: "hsl(var(--background))",
        text: "hsl(var(--foreground))",
        name: "Default Theme",
      },
    }
    return defaultForm
  })

  const [currentPageIndex, setCurrentPageIndex] = useState(0)
  const [editingBlockData, setEditingBlockData] = useState<{
    blockId: string | null
    pageIndex: number
    sectionIndex: number
  }>({
    blockId: null,
    pageIndex: 0,
    sectionIndex: 0,
  })
  const [activeTab, setActiveTab] = useState(form.viewOnly ? "settings" : "editor")
  const [showPagesList, setShowPagesList] = useState(false)
  const [previewVisible, setPreviewVisible] = useState(false)
  // Add autoSaveEnabled state and autoSaveInterval ref
  const [autoSaveEnabled, setAutoSaveEnabled] = useState<boolean>(
    initialFormData?.currentUser?.settings?.preferences?.auto_save ?? true,
  )
  const autoSaveIntervalRef = useRef<NodeJS.Timeout | null>(null)
  // Add a new state for ignoring validations
  const [ignoreValidations, setIgnoreValidations] = useState(false)

  const mainContainerRef = useRef<HTMLDivElement>(null)

  // Helper function to check if user has a specific permission
  const hasPermission = (permission: string) => {
    if (!form.currentUser?.permissions) return false

    // Check for wildcard permissions
    if (form.currentUser.permissions.includes("*")) return true

    // Check for exact permission match
    if (form.currentUser.permissions.includes(permission)) return true

    // Check for wildcard permission match (e.g., form.module.*)
    const permissionBase = permission.split(".").slice(0, 2).join(".") + ".*"
    return form.currentUser.permissions.includes(permissionBase)
  }

  // Check if user has access to any settings
  const canEditJson = hasPermission("form.edit.json")
  const canEditTheme = hasPermission("form.edit.theme")
  const hasAnyModulePermission =
    hasPermission("form.module.*") ||
    hasPermission("form.module.email") ||
    hasPermission("form.module.webhook") ||
    hasPermission("form.module.pdf")
  const canViewStatus = hasPermission("form.setting.status")
  const canViewUrl = hasPermission("form.setting.url")
  const canViewResponses = hasPermission("form.response.count")
  const canViewSharedUsers = hasPermission("form.setting.*") && form.sharedUsers && form.sharedUsers.length > 0

  // Determine if user has access to any settings
  const hasSettingsAccess =
    canEditJson ||
    canEditTheme ||
    hasAnyModulePermission ||
    canViewStatus ||
    canViewUrl ||
    canViewResponses ||
    canViewSharedUsers

  // Set showPagesList based on the number of pages in initialFormData
  useEffect(() => {
    if (initialFormData && initialFormData.pages.length > 1) {
      setShowPagesList(true)
    }
  }, [initialFormData])

  // Ensure currentPageIndex is valid
  useEffect(() => {
    if (form.pages.length === 0) {
      // If there are no pages, add a default page
      const newPage: Page = {
        id: nanoid(),
        key: generateKey(),
        title: "Page 1",
        description: "",
        sections: [
          {
            id: nanoid(),
            key: generateKey(),
            title: "Section 1",
            description: "",
            blocks: [],
            collapsed: false,
          },
        ],
      }

      setForm((prev) => ({
        ...prev,
        pages: [newPage],
      }))
      setCurrentPageIndex(0)
    } else if (currentPageIndex >= form.pages.length) {
      // If currentPageIndex is out of bounds, set it to the last page
      setCurrentPageIndex(form.pages.length - 1)
    }
  }, [form.pages.length, currentPageIndex])

  // Find the currently edited block
  const currentEditingBlock =
    editingBlockData.blockId &&
    form.pages[editingBlockData.pageIndex]?.sections[editingBlockData.sectionIndex]?.blocks.find(
      (block) => block.id === editingBlockData.blockId,
    )

  // Update the saveForm function to include auto_save preference and show saving state
  const [isSaving, setIsSaving] = useState(false)

  // Update the saveForm function to include auto_save preference
  const saveForm = useCallback(() => {
    const updatedForm = {
      ...form,
      lastSaved: new Date().toISOString(),
    }

    setForm(updatedForm)
    setIsSaving(true)

    // Call the onSaveForm prop if provided
    if (onSaveForm) {
      try {
        onSaveForm(updatedForm)
        setIsSaving(false)
      } catch (error: unknown) {
        console.error("Error saving form:", error)
        setIsSaving(false)
      }
    } else {
      // Default behavior if no onSaveForm is provided
      console.log("Form saved:", updatedForm)
      setIsSaving(false)
    }
  }, [form, onSaveForm])

  // Update the publishForm function to show saving state
  const publishForm = useCallback(() => {
    const updatedForm = {
      ...form,
      status: "published" as const,
      lastSaved: new Date().toISOString(),
    }

    setForm(updatedForm)
    setIsSaving(true)

    // Call the onSaveForm prop if provided
    if (onSaveForm) {
      try {
        onSaveForm(updatedForm)
        setIsSaving(false)
      } catch (error: unknown) {
        console.error("Error publishing form:", error)
        setIsSaving(false)
      }
    } else {
      // Default behavior if no onSaveForm is provided
      console.log("Form published:", updatedForm)
      setIsSaving(false)
    }
  }, [form, onSaveForm])

  // Toggle preview
  const togglePreview = () => {
    console.log("Toggling preview from", previewVisible, "to", !previewVisible)
    setPreviewVisible(!previewVisible)
  }

  // Add a new page
  const addPage = () => {
    // Don't allow adding pages in view-only mode
    if (form.viewOnly) return

    const newPage: Page = {
      id: nanoid(),
      key: generateKey(),
      title: `Page ${form.pages.length + 1}`,
      description: "",
      sections: [
        {
          id: nanoid(),
          key: generateKey(),
          title: `Section 1`,
          description: "",
          blocks: [],
          collapsed: false,
        },
      ],
    }

    setForm({
      ...form,
      pages: [...form.pages, newPage],
    })

    // Navigate to the new page
    setCurrentPageIndex(form.pages.length)
    // Show pages list when multiple pages exist
    setShowPagesList(true)
  }

  // Add a new section to the current page
  const addSection = (pageIndex: number) => {
    // Don't allow adding sections in view-only mode
    if (form.viewOnly) return

    const updatedPages = [...form.pages]
    const page = updatedPages[pageIndex]

    if (page) {
      const newSectionNumber = page.sections.length + 1
      page.sections.push({
        id: nanoid(),
        key: generateKey(),
        title: `Section ${newSectionNumber}`,
        description: "",
        blocks: [],
        collapsed: false,
      })

      setForm({
        ...form,
        pages: updatedPages,
      })
    }
  }

  // Add a new block to a section
  const addBlock = (pageIndex: number, sectionIndex: number, type: BlockType) => {
    // Don't allow adding blocks in view-only mode
    if (form.viewOnly) return

    const updatedPages = [...form.pages]
    const section = updatedPages[pageIndex]?.sections[sectionIndex]

    if (section) {
      const newBlock: Block = {
        id: nanoid(),
        key: generateKey(),
        type,
        label: `New ${type} question`,
        required: false,
        options: type === "multipleChoice" || type === "checkbox" ? ["Option 1"] : [],
        validationType: type === "text" ? "text" : undefined,
      }

      section.blocks.push(newBlock)

      setForm({
        ...form,
        pages: updatedPages,
      })

      // Set this block as the currently editing block
      setEditingBlockData({
        blockId: newBlock.id,
        pageIndex,
        sectionIndex,
      })
    }
  }

  // Update a block
  const updateBlock = (updatedBlock: Block) => {
    // Don't allow updating blocks in view-only mode
    if (form.viewOnly) return

    const { pageIndex, sectionIndex } = editingBlockData
    const updatedPages = [...form.pages]
    const section = updatedPages[pageIndex]?.sections[sectionIndex]

    if (section) {
      section.blocks = section.blocks.map((block) => (block.id === updatedBlock.id ? updatedBlock : block))

      setForm({
        ...form,
        pages: updatedPages,
      })
    }
  }

  // Delete a block
  const deleteBlock = (pageIndex: number, sectionIndex: number, blockId: string) => {
    // Don't allow deleting blocks in view-only mode
    if (form.viewOnly) return

    const updatedPages = [...form.pages]
    const section = updatedPages[pageIndex]?.sections[sectionIndex]

    if (section) {
      section.blocks = section.blocks.filter((block) => block.id !== blockId)

      setForm({
        ...form,
        pages: updatedPages,
      })

      // Clear editing if the deleted block was being edited
      if (editingBlockData.blockId === blockId) {
        setEditingBlockData({
          blockId: null,
          pageIndex,
          sectionIndex,
        })
      }
    }
  }

  // Update section
  const updateSection = (pageIndex: number, sectionIndex: number, updates: Partial<Section>) => {
    // Don't allow updating sections in view-only mode
    if (form.viewOnly) return

    const updatedPages = [...form.pages]
    const section = updatedPages[pageIndex]?.sections[sectionIndex]

    if (section) {
      updatedPages[pageIndex].sections[sectionIndex] = {
        ...section,
        ...updates,
      }

      setForm({
        ...form,
        pages: updatedPages,
      })
    }
  }

  // Delete a section
  const deleteSection = (pageIndex: number, sectionIndex: number) => {
    // Don't allow deleting sections in view-only mode
    if (form.viewOnly) return

    const updatedPages = [...form.pages]

    if (updatedPages[pageIndex]) {
      // Don't delete if it's the only section
      if (updatedPages[pageIndex].sections.length > 1) {
        updatedPages[pageIndex].sections = updatedPages[pageIndex].sections.filter((_, index) => index !== sectionIndex)

        setForm({
          ...form,
          pages: updatedPages,
        })

        // Clear editing if a block in the deleted section was being edited
        if (editingBlockData.sectionIndex === sectionIndex) {
          setEditingBlockData({
            blockId: null,
            pageIndex,
            sectionIndex: 0,
          })
        }
      }
    }
  }

  // Update page
  const updatePage = (pageIndex: number, updates: Partial<Page>) => {
    // Don't allow updating pages in view-only mode
    if (form.viewOnly) return

    const updatedPages = [...form.pages]

    if (updatedPages[pageIndex]) {
      updatedPages[pageIndex] = {
        ...updatedPages[pageIndex],
        ...updates,
      }

      setForm({
        ...form,
        pages: updatedPages,
      })
    }
  }

  // Delete a page
  const deletePage = (pageIndex: number) => {
    // Don't allow deleting pages in view-only mode
    if (form.viewOnly) return

    // Don't delete if it's the only page
    if (form.pages.length > 1) {
      const updatedPages = form.pages.filter((_, index) => index !== pageIndex)

      setForm({
        ...form,
        pages: updatedPages,
      })

      // Adjust current page index if needed
      if (currentPageIndex >= updatedPages.length) {
        setCurrentPageIndex(updatedPages.length - 1)
      }

      // Clear editing if a block in the deleted page was being edited
      if (editingBlockData.pageIndex === pageIndex) {
        setEditingBlockData({
          blockId: null,
          pageIndex: Math.min(pageIndex, updatedPages.length - 1),
          sectionIndex: 0,
        })
      }

      // Hide pages list if only one page remains
      if (updatedPages.length === 1) {
        setShowPagesList(false)
      }
    }
  }

  // Update form settings
  const updateFormSettings = (settings: any) => {
    setForm({
      ...form,
      settings: {
        ...form.settings,
        ...settings,
      },
    })
  }

  // Update form properties
  const updateFormProperties = (updates: Partial<FormStructure>) => {
    setForm({
      ...form,
      ...updates,
    })
  }

  // Update form title and description
  const updateFormBasics = (title: string, description: string) => {
    // Don't allow updating title/description in view-only mode
    if (form.viewOnly) return

    setForm({
      ...form,
      title,
      description,
    })
  }

  // Move block within a section or to another section
  const moveBlock = (
    sourcePageIndex: number,
    sourceSectionIndex: number,
    sourceBlockIndex: number,
    targetPageIndex: number,
    targetSectionIndex: number,
    targetBlockIndex: number,
  ) => {
    // Don't allow moving blocks in view-only mode
    if (form.viewOnly) return

    const updatedPages = [...form.pages]

    // Get the block to move
    const sourceSection = updatedPages[sourcePageIndex]?.sections[sourceSectionIndex]
    if (!sourceSection) return

    const [movedBlock] = sourceSection.blocks.splice(sourceBlockIndex, 1)

    // Add the block to the target location
    const targetSection = updatedPages[targetPageIndex]?.sections[targetSectionIndex]
    if (!targetSection) return

    targetSection.blocks.splice(targetBlockIndex, 0, movedBlock)

    setForm({
      ...form,
      pages: updatedPages,
    })
  }

  // Move section within a page or to another page
  const moveSection = (
    sourcePageIndex: number,
    sourceSectionIndex: number,
    targetPageIndex: number,
    targetSectionIndex: number,
  ) => {
    // Don't allow moving sections in view-only mode
    if (form.viewOnly) return

    const updatedPages = [...form.pages]

    // Get the section to move
    const sourcePage = updatedPages[sourcePageIndex]
    if (!sourcePage) return

    const [movedSection] = sourcePage.sections.splice(sourceSectionIndex, 1)

    // Add the section to the target location
    const targetPage = updatedPages[targetPageIndex]
    if (!targetPage) return

    targetPage.sections.splice(targetSectionIndex, 0, movedSection)

    setForm({
      ...form,
      pages: updatedPages,
    })
  }

  // Helper function to map block types to JSON structure types
  const mapBlockTypeToJsonType = (blockType: BlockType): string => {
    switch (blockType) {
      case "text":
        return "text"
      case "textarea":
        return "textarea"
      case "multipleChoice":
        return "radio"
      case "checkbox":
        return "checkbox"
      case "date":
        return "date"
      case "file":
        return "file"
      default:
        return blockType
    }
  }

  // Helper function to map JSON types to block types
  const mapJsonTypeToBlockType = (jsonType: string): BlockType => {
    switch (jsonType) {
      case "text":
        return "text"
      case "textarea":
        return "textarea"
      case "radio":
        return "multipleChoice"
      case "checkbox":
        return "checkbox"
      case "date":
        return "date"
      case "file":
        return "file"
      default:
        return "text" // Default to text if unknown
    }
  }

  // Convert form to JSON structure for export/display
  const getFormJsonStructure = () => {
    // Create a properly structured theme object for the JSON
    const themeForJson = {
      name: form.theme?.name || "Custom Theme",
      useSystemTheme: form.theme?.useSystemTheme || false,
      light: form.theme?.light || {
        primary: form.theme?.primary || "#8cc739",
        secondary: form.theme?.secondary || "#0070f3",
        accent: form.theme?.accent || "#044507",
        background: form.theme?.background || "#ffffff",
        card: "#ffffff",
        border: "#e2e8f0",
        text: form.theme?.text || "#1a202c",
        textSecondary: "#718096",
        buttonText: "#ffffff",
        success: "#10b981",
        warning: "#f59e0b",
        destructive: "#ef4444",
      },
      dark: form.theme?.dark || {
        primary: form.theme?.primary || "#8cc739",
        secondary: form.theme?.secondary || "#0070f3",
        accent: form.theme?.accent || "#044507",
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
      // Include legacy properties for backward compatibility
      primary: form.theme?.light?.primary || form.theme?.primary || "#8cc739",
      secondary: form.theme?.light?.secondary || form.theme?.secondary || "#0070f3",
      accent: form.theme?.light?.accent || form.theme?.accent || "#044507",
      background: form.theme?.light?.background || form.theme?.background || "#ffffff",
      text: form.theme?.light?.text || form.theme?.text || "#1a202c",
    }

    return {
      title: form.title,
      description: form.description,
      theme: themeForJson,
      pages: form.pages.map((page) => ({
        name: page.title,
        key: page.key,
        sections: page.sections.map((section) => {
          // Base section object
          const sectionObj: any = {
            name: section.title,
            key: section.key,
            description: section.description,
            fields: section.blocks.map((block) => {
              const baseField = {
                key: block.key,
                type: mapBlockTypeToJsonType(block.type as BlockType),
                question: block.label,
                required: block.required,
              }

              // Add type-specific properties
              switch (block.type) {
                case "text":
                  return {
                    ...baseField,
                    placeholder: block.placeholder || "",
                    validation: {
                      type: block.validationType || "string",
                      message: block.invalidMessage || "",
                      min: block.minChars,
                      max: block.maxChars,
                      pattern: block.regexPattern,
                    },
                  }
                case "textarea":
                  return {
                    ...baseField,
                    placeholder: block.placeholder || "",
                    help: block.helpText || "",
                    richText: block.useRichText === true, // Explicitly convert to boolean
                    validation: {
                      type: "string",
                      message: block.invalidMessage || "",
                      min: block.minChars,
                      max: block.maxChars,
                    },
                  }
                case "multipleChoice":
                  return {
                    ...baseField,
                    options: block.apiFetch?.enabled
                      ? {
                          fetch: {
                            url: block.apiFetch.url,
                            method: block.apiFetch.method,
                            body: block.apiFetch.body,
                            responsePath: block.apiFetch.responsePath,
                            labelPath: block.apiFetch.labelPath,
                            valuePath: block.apiFetch.valuePath,
                            authHeader: block.apiFetch.authHeader,
                            maxFields: block.maxApiFields || 10,
                          },
                        }
                      : { values: block.options || [] },
                    displayMethod: block.displayMethod || "radio",
                    otherOption: {
                      include: block.hasOtherOption || false,
                      validation: block.hasOtherOption
                        ? {
                            type: "string",
                            message: block.otherOptionInvalidMessage || "",
                            pattern: block.otherOptionRegex,
                          }
                        : undefined,
                    },
                  }
                case "checkbox":
                  return {
                    ...baseField,
                    options: block.apiFetch?.enabled
                      ? {
                          fetch: {
                            url: block.apiFetch.url,
                            method: block.apiFetch.method,
                            body: block.apiFetch.body,
                            responsePath: block.apiFetch.responsePath,
                            labelPath: block.apiFetch.labelPath,
                            valuePath: block.apiFetch.valuePath,
                            authHeader: block.apiFetch.authHeader,
                            maxFields: block.maxApiFields || 10,
                          },
                        }
                      : { values: block.options || [] },
                    otherOption: {
                      include: block.hasOtherOption || false,
                      validation: block.hasOtherOption
                        ? {
                            type: "string",
                            message: block.otherOptionInvalidMessage || "",
                            pattern: block.otherOptionRegex,
                          }
                        : undefined,
                    },
                  }
                case "date":
                  return {
                    ...baseField,
                    validation: {
                      type: "date",
                      message: block.invalidMessage || "Valid date required",
                    },
                  }
                case "file":
                  return {
                    ...baseField,
                    validation: {
                      type: "file",
                      message: block.invalidMessage || "",
                      fileTypes: block.fileTypes ? block.fileTypes.split(",").map((t) => t.trim()) : [],
                      maxSizeMB: block.maxFileSize ? Number.parseInt(block.maxFileSize) : 5,
                    },
                  }
                default:
                  return baseField
              }
            }),
          }

          // Only add repeatable properties if the section is actually repeatable
          if (section.repeatable) {
            sectionObj.repeatable = true

            // Only include min/max if they're not default values
            if (section.minInstances !== undefined && section.minInstances !== 1) {
              sectionObj.minInstances = section.minInstances
            }

            // Always include maxInstances if the section is repeatable
            sectionObj.maxInstances = section.maxInstances || 0

            if (section.instanceLabel) {
              sectionObj.instanceLabel = section.instanceLabel
            }
          }

          return sectionObj
        }),
      })),
    }
  }

  // Update form from JSON
  const updateFormFromJson = (jsonData: any) => {
    // Don't allow updating from JSON in view-only mode unless user has JSON edit permission
    if (form.viewOnly && !canEditJson) return false

    try {
      // Validate the JSON structure
      if (!jsonData.pages || !Array.isArray(jsonData.pages)) {
        throw new Error("Invalid JSON structure: missing pages array")
      }

      // Create a new form structure based on the JSON
      const updatedForm: FormStructure = {
        ...form,
        title: jsonData.title || form.title,
        description: jsonData.description || form.description,
        theme: jsonData.theme || form.theme,
        pages: jsonData.pages.map((page: any) => {
          return {
            id: nanoid(),
            key: page.key || generateKey(),
            title: page.name || "Untitled Page",
            description: page.description || "",
            sections: Array.isArray(page.sections)
              ? page.sections.map((section: any) => {
                  return {
                    id: nanoid(),
                    key: section.key || generateKey(),
                    title: section.name || "Untitled Section",
                    description: section.description || "",
                    collapsed: false,
                    repeatable: section.repeatable || false,
                    minInstances: section.minInstances,
                    maxInstances: section.maxInstances,
                    instanceLabel: section.instanceLabel,
                    blocks: Array.isArray(section.fields)
                      ? section.fields.map((field: any) => {
                          // Convert JSON field to Block
                          const blockType = mapJsonTypeToBlockType(field.type)
                          const block: Block = {
                            id: nanoid(),
                            key: field.key || generateKey(),
                            type: blockType,
                            label: field.question || "Untitled Question",
                            required: field.required || false,
                            helpText: field.help || "",
                          }

                          // Add type-specific properties
                          if (field.placeholder) block.placeholder = field.placeholder
                          if (field.validation) {
                            if (blockType === "text") {
                              block.validationType = (field.validation.type as any) || "text"
                              block.regexPattern = field.validation.pattern
                              block.invalidMessage = field.validation.message
                              block.minChars = field.validation.min
                              block.maxChars = field.validation.max
                            }
                          }

                          if (field.options && field.options.values) {
                            block.options = field.options.values
                          }

                          if (field.options && field.options.fetch) {
                            block.apiFetch = {
                              url: field.options.fetch.url || "",
                              method: field.options.fetch.method || "GET",
                              body: field.options.fetch.body || "",
                              responsePath: field.options.fetch.responsePath || "",
                              labelPath: field.options.fetch.labelPath || "",
                              valuePath: field.options.fetch.valuePath || "",
                              authHeader: field.options.fetch.authHeader || "",
                              enabled: true,
                            }
                            block.maxApiFields = field.options.fetch.maxFields || 10
                          }

                          if (field.otherOption) {
                            block.hasOtherOption = field.otherOption.include
                            if (field.otherOption.validation) {
                              block.otherOptionRegex = field.otherOption.validation.pattern
                              block.otherOptionInvalidMessage = field.otherOption.validation.message
                            }
                          }

                          if (blockType === "textarea" && field.richText !== undefined) {
                            block.useRichText = field.richText
                          }

                          if (blockType === "multipleChoice" && field.displayMethod) {
                            block.displayMethod = field.displayMethod
                          }

                          return block
                        })
                      : [],
                  }
                })
              : [
                  {
                    id: nanoid(),
                    key: generateKey(),
                    title: "Section 1",
                    description: "",
                    blocks: [],
                    collapsed: false,
                  },
                ],
          }
        }),
        viewOnly: form.viewOnly, // Preserve view-only mode
      }

      // Update the form
      setForm(updatedForm)
      return true
    } catch (error) {
      console.error("Error updating form from JSON:", error)
      return false
    }
  }

  const handleContainerClick = (e: React.MouseEvent) => {
    // If the click target is the main container or a direct child that's not interactive
    if (
      e.target === mainContainerRef.current ||
      (e.target instanceof Element && e.target.classList.contains("form-builder-container"))
    ) {
      // Clear the editing block
      setEditingBlockData({
        blockId: null,
        pageIndex: currentPageIndex,
        sectionIndex: 0,
      })
    }
  }

  // Add the updateBlock function to handle inline editing
  // Add this function to update a block from any component
  const updateBlockFromAny = (updatedBlock: Block) => {
    // Don't allow updating blocks in view-only mode
    if (form.viewOnly) return

    // Find the page and section containing this block
    let foundPageIndex = -1
    let foundSectionIndex = -1

    const updatedPages = [...form.pages]

    // Find the block's location
    updatedPages.forEach((page, pageIndex) => {
      page.sections.forEach((section, sectionIndex) => {
        const blockIndex = section.blocks.findIndex((b) => b.id === updatedBlock.id)
        if (blockIndex !== -1) {
          foundPageIndex = pageIndex
          foundSectionIndex = sectionIndex
          // Update the block
          updatedPages[pageIndex].sections[sectionIndex].blocks[blockIndex] = updatedBlock
        }
      })
    })

    if (foundPageIndex !== -1 && foundSectionIndex !== -1) {
      setForm({
        ...form,
        pages: updatedPages,
      })

      // If this is the currently editing block, update the editing data too
      if (editingBlockData.blockId === updatedBlock.id) {
        setEditingBlockData({
          ...editingBlockData,
          pageIndex: foundPageIndex,
          sectionIndex: foundSectionIndex,
        })
      }
    }
  }

  // Add a useEffect to clear the editing block when the activeTab changes
  useEffect(() => {
    if (activeTab !== "editor") {
      // Clear editing block when navigating away from the editor
      setEditingBlockData({
        blockId: null,
        pageIndex: currentPageIndex,
        sectionIndex: 0,
      })
    }
  }, [activeTab, currentPageIndex])

  // Add useEffect for auto-save functionality
  useEffect(() => {
    // Clear any existing interval when component mounts or autoSaveEnabled changes
    if (autoSaveIntervalRef.current) {
      clearInterval(autoSaveIntervalRef.current)
      autoSaveIntervalRef.current = null
    }

    // Set up auto-save interval if enabled
    if (autoSaveEnabled && onSaveForm) {
      autoSaveIntervalRef.current = setInterval(() => {
        // Only save if there are unsaved changes
        const currentTime = new Date().getTime()
        const lastSavedTime = form.lastSaved ? new Date(form.lastSaved).getTime() : 0
        const timeSinceLastSave = currentTime - lastSavedTime

        // If it's been more than 30 seconds since the last save, save the form
        if (timeSinceLastSave > 30000) {
          saveForm()
        }
      }, 30000) // Check every 30 seconds
    }

    // Clean up interval on unmount
    return () => {
      if (autoSaveIntervalRef.current) {
        clearInterval(autoSaveIntervalRef.current)
        autoSaveIntervalRef.current = null
      }
    }
  }, [autoSaveEnabled, form, onSaveForm, saveForm])

  // Add an event listener to sync the preview theme with the website theme

  // Add this useEffect after the other theme-related effects
  useEffect(() => {
    // Function to handle theme change events
    const handleThemeChange = (event: any) => {
      if (event.detail && event.detail.theme) {
        // Update preview visibility or other theme-related state if needed
        if (previewVisible) {
          // Force re-render of the preview with the new theme
          setPreviewVisible(false)
          setTimeout(() => setPreviewVisible(true), 0)
        }
      }
    }

    // Add event listener for custom theme change events
    window.addEventListener("themeChange", handleThemeChange)

    // Clean up
    return () => {
      window.removeEventListener("themeChange", handleThemeChange)
    }
  }, [previewVisible])

  // Pass autoSaveEnabled and setAutoSaveEnabled to FormBuilderHeader
  return (
    <div className="flex flex-col min-h-screen">
      <FormBuilderHeader
        form={form}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onSave={saveForm}
        onPublish={publishForm}
        formStatus={form.status || "draft"}
        previewVisible={previewVisible}
        togglePreview={togglePreview}
        onAddPage={form.viewOnly ? undefined : addPage}
        formJsonStructure={getFormJsonStructure()}
        onUpdateJson={updateFormFromJson}
        autoSaveEnabled={autoSaveEnabled}
        setAutoSaveEnabled={setAutoSaveEnabled}
        hasPublishPermission={form.currentUser?.permissions.some(
          (p) => p === "form.setting.*" || p === "form.setting.status" || p === "*",
        )}
        hasSettingsAccess={hasSettingsAccess}
        isSaving={isSaving}
      />

      <div className="flex-1 p-6 bg-background" ref={mainContainerRef} onClick={handleContainerClick}>
        {form.viewOnly && activeTab === "editor" && (
          <Alert className="mb-4 border-amber-200 bg-amber-50 dark:bg-amber-900/20 dark:border-amber-800">
            <EyeOff className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            <AlertDescription className="text-amber-700 dark:text-amber-300">
              You are in view-only mode. You cannot edit the form content.
            </AlertDescription>
          </Alert>
        )}

        {form.status === "archived" && activeTab !== "settings" && (
          <Alert className="mb-4 border-gray-200 bg-gray-50 dark:bg-gray-800/50 dark:border-gray-700">
            <AlertTriangle className="h-4 w-4 text-gray-600 dark:text-gray-400" />
            <AlertTitle className="text-gray-800 dark:text-gray-300">Form is Archived</AlertTitle>
            <AlertDescription className="text-gray-700 dark:text-gray-400">
              This form is archived and cannot be edited. Go to the settings tab to unarchive it.
            </AlertDescription>
          </Alert>
        )}

        {form.status === "closed" && (
          <Alert className="mb-4 border-gray-200 bg-gray-50 dark:bg-gray-800/50 dark:border-gray-700">
            <Lock className="h-4 w-4 text-gray-600 dark:text-gray-400" />
            <AlertTitle className="text-gray-800 dark:text-gray-300">Form is Closed</AlertTitle>
            <AlertDescription className="text-gray-700 dark:text-gray-400">
              This form is closed and no longer accepting new responses, but can still be edited.
            </AlertDescription>
          </Alert>
        )}

        {previewVisible && (
          <div className="mb-6 border rounded-lg overflow-hidden bg-card relative z-0">
            <div className="bg-muted border-b px-4 py-2 flex justify-between items-center">
              <h3 className="font-medium text-foreground">Form Preview</h3>
              <div className="flex items-center space-x-4">
                <div className="flex items-center space-x-2">
                  <Label htmlFor="ignore-validations" className="text-sm cursor-pointer">
                    Ignore Validations
                  </Label>
                  <Switch id="ignore-validations" checked={ignoreValidations} onCheckedChange={setIgnoreValidations} />
                </div>
                <Button variant="ghost" size="sm" onClick={togglePreview} className="text-muted-foreground h-8">
                  Close Preview
                </Button>
              </div>
            </div>
            <div className="p-4 bg-muted relative" style={{ pointerEvents: "auto" }}>
              <FormRender form={form} isEndUserView={true} ignoreValidations={ignoreValidations} />
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 form-builder-container">
          <div className="lg:col-span-2">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-6">
              <TabsList className="hidden">
                <TabsTrigger value="editor">Form Editor</TabsTrigger>
                <TabsTrigger value="settings">Settings</TabsTrigger>
              </TabsList>

              <TabsContent value="editor" className="mt-4">
                {/* Form Title and Description */}
                <Card className="p-6 mb-6">
                  <Input
                    value={form.title}
                    onChange={(e) => updateFormBasics(e.target.value, form.description)}
                    className={`text-2xl font-bold border-none outline-none mb-2 bg-transparent text-accent ${form.viewOnly ? "cursor-not-allowed opacity-80" : ""}`}
                    placeholder="Form Title"
                    readOnly={form.viewOnly}
                  />
                  <Textarea
                    value={form.description}
                    onChange={(e) => updateFormBasics(form.title, e.target.value)}
                    className={`border-none outline-none resize-none bg-transparent ${form.viewOnly ? "cursor-not-allowed opacity-80" : ""}`}
                    placeholder="Form Description"
                    rows={2}
                    readOnly={form.viewOnly}
                  />
                </Card>

                {/* Pages Navigation - Only show if multiple pages exist */}
                {(showPagesList || form.pages.length > 1) && (
                  <div className="flex mb-4">
                    <PagesList
                      pages={form.pages}
                      currentPageIndex={currentPageIndex}
                      onPageSelect={setCurrentPageIndex}
                      onAddPage={form.viewOnly ? () => {} : addPage}
                      onUpdatePage={form.viewOnly ? () => {} : updatePage}
                      onDeletePage={form.viewOnly ? () => {} : deletePage}
                    />
                  </div>
                )}

                <PageContent
                  page={form.pages[currentPageIndex]}
                  pageIndex={currentPageIndex}
                  editingBlockId={editingBlockData.blockId}
                  onEditBlock={
                    form.viewOnly
                      ? undefined
                      : (blockId, sectionIndex) =>
                          setEditingBlockData({
                            blockId,
                            pageIndex: currentPageIndex,
                            sectionIndex,
                          })
                  }
                  onAddSection={form.viewOnly ? undefined : () => addSection(currentPageIndex)}
                  onAddBlock={form.viewOnly ? undefined : addBlock}
                  onDeleteBlock={
                    form.viewOnly
                      ? undefined
                      : (sectionIndex, blockId) => deleteBlock(currentPageIndex, sectionIndex, blockId)
                  }
                  onUpdateSection={
                    form.viewOnly
                      ? undefined
                      : (sectionIndex, updates) => updateSection(currentPageIndex, sectionIndex, updates)
                  }
                  onDeleteSection={
                    form.viewOnly ? undefined : (sectionIndex) => deleteSection(currentPageIndex, sectionIndex)
                  }
                  onMoveBlock={
                    form.viewOnly
                      ? undefined
                      : (sourceSectionIndex, sourceBlockIndex, targetSectionIndex, targetBlockIndex) =>
                          moveBlock(
                            currentPageIndex,
                            sourceSectionIndex,
                            sourceBlockIndex,
                            currentPageIndex,
                            targetSectionIndex,
                            targetBlockIndex,
                          )
                  }
                  onUpdateBlock={form.viewOnly ? undefined : updateBlockFromAny}
                  viewOnly={form.viewOnly}
                />
              </TabsContent>

              <TabsContent value="settings" className="mt-4">
                <FormSettings
                  settings={form.settings}
                  onUpdate={updateFormSettings}
                  formJsonStructure={getFormJsonStructure()}
                  form={form}
                  onUpdateForm={updateFormProperties}
                  onUpdateJson={updateFormFromJson}
                />
              </TabsContent>
            </Tabs>
          </div>

          <div className="lg:col-span-1">
            {currentEditingBlock && !form.viewOnly ? (
              <Card className="p-4 sticky top-20">
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-lg font-medium text-accent">Edit Question</h2>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0"
                    onClick={() =>
                      setEditingBlockData({
                        blockId: null,
                        pageIndex: currentPageIndex,
                        sectionIndex: 0,
                      })
                    }
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="text-muted-foreground"
                    >
                      <line x1="18" y1="6" x2="6" y2="18"></line>
                      <line x1="6" y1="6" x2="18" y2="18"></line>
                    </svg>
                    <span className="sr-only">Close</span>
                  </Button>
                </div>
                <BlockEditor
                  key={currentEditingBlock.id}
                  block={currentEditingBlock}
                  onUpdate={updateBlock}
                  onClose={() =>
                    setEditingBlockData({
                      blockId: null,
                      pageIndex: currentPageIndex,
                      sectionIndex: 0,
                    })
                  }
                />
              </Card>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  )
}

