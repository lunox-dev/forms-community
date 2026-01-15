"use client"

import { toast } from "@/components/ui/use-toast"
import FormBuilder from "@/components/build/editor/form-builder"
import type { FormStructure } from "@/lib/block-types"
import { Card } from "@/components/ui/card"
import { FileText, Lock, Info, AlertTriangle } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"

interface BuilderProps {
  initialFormData: FormStructure
  onSaveForm: (formData: FormStructure) => Promise<{ success: boolean; message: string }>
}

// Update the Builder component to handle archived forms
export default function Builder({ initialFormData, onSaveForm }: BuilderProps) {
  // Check if user has any edit permissions
  const hasEditPermission = initialFormData.currentUser?.permissions.some(
    (p) => p.startsWith("form.edit.") || p === "form.edit.*" || p === "*",
  )

  // Check if user has any settings permissions
  const hasSettingsPermission = initialFormData.currentUser?.permissions.some(
    (p) =>
      p.startsWith("form.setting.") ||
      p === "form.setting.*" ||
      p.startsWith("form.module.") ||
      p === "form.module.*" ||
      p === "*",
  )

  // Check if form is archived
  const isArchived = initialFormData.status === "archived"

  // Check if user has manage permissions to unarchive
  const hasManagePermission = initialFormData.currentUser?.permissions.some(
    (p) => p === "form.setting.manage" || p === "form.setting.*" || p === "*",
  )

  // Handle form save with toast notifications
  const handleSaveForm = async (formData: FormStructure, autoSaveEnabled?: boolean) => {
    // Don't allow saving if form is archived
    if (isArchived) {
      toast({
        title: "Form is archived",
        description: "This form is archived and cannot be edited. Unarchive it first to make changes.",
        variant: "destructive",
      })
      return false
    }

    const result = await onSaveForm(formData, autoSaveEnabled)

    if (result.success) {
      toast({
        title: "Form saved successfully",
        description: "Your form has been updated.",
      })
    } else {
      toast({
        title: "Error saving form",
        description: result.message,
        variant: "destructive",
      })
    }

    return result.success
  }

  // If form is archived, show a warning and view-only mode
  if (isArchived) {
    return (
      <div className="container py-4">
        <Alert className="mb-4 border-red-200 bg-red-50 dark:bg-red-900/20 dark:border-red-800">
          <AlertTriangle className="h-4 w-4 text-red-600 dark:text-red-400" />
          <AlertTitle className="text-red-800 dark:text-red-400">Form is Archived</AlertTitle>
          <AlertDescription className="text-red-700 dark:text-red-300">
            This form is archived and cannot be edited.
            {hasManagePermission
              ? " Use the settings tab to unarchive it."
              : " Contact a form administrator to unarchive it."}
          </AlertDescription>
        </Alert>

        <FormBuilder
          initialFormData={{
            ...initialFormData,
            viewOnly: true, // Force view-only mode for archived forms
          }}
          onSaveForm={handleSaveForm}
        />
      </div>
    )
  }

  // If user has settings permissions but no edit permissions, show form builder in view-only mode
  if (!hasEditPermission && hasSettingsPermission) {
    return (
      <div className="container py-4">
        <Alert className="mb-4 border-amber-200 bg-amber-50 dark:bg-amber-900/20 dark:border-amber-800">
          <Info className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          <AlertTitle className="text-amber-800 dark:text-amber-400">View-Only Mode</AlertTitle>
          <AlertDescription className="text-amber-700 dark:text-amber-300">
            You can access settings but cannot edit the form content.
          </AlertDescription>
        </Alert>

        <FormBuilder
          initialFormData={{
            ...initialFormData,
            viewOnly: true, // Pass a flag to indicate view-only mode
          }}
          onSaveForm={handleSaveForm}
        />
      </div>
    )
  }

  // If user has no permissions at all, show a more restrictive view-only mode
  if (!hasEditPermission && !hasSettingsPermission) {
    return (
      <div className="container py-8">
        <Card className="p-6 border-amber-200 bg-amber-50 dark:bg-amber-900/20 dark:border-amber-800">
          <div className="flex items-start space-x-4">
            <div className="bg-amber-100 dark:bg-amber-800 p-3 rounded-full">
              <Lock className="h-6 w-6 text-amber-600 dark:text-amber-400" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-amber-800 dark:text-amber-400 mb-2">View-Only Mode</h2>
              <p className="text-amber-700 dark:text-amber-300 mb-4">
                You don't have permission to edit this form or access its settings. You can view the form details, but
                cannot make changes.
              </p>
              <div className="bg-white dark:bg-gray-800 rounded-md p-4 border border-amber-200 dark:border-amber-800">
                <h3 className="font-medium text-lg mb-2">{initialFormData.title}</h3>
                <p className="text-gray-600 dark:text-gray-300 mb-4">{initialFormData.description}</p>
                <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                  <FileText className="h-4 w-4 mr-1" />
                  <span>
                    {initialFormData.pages.length} page{initialFormData.pages.length !== 1 ? "s" : ""} with{" "}
                    {initialFormData.pages.reduce(
                      (total, page) =>
                        total +
                        page.sections.reduce((sectionTotal, section) => sectionTotal + section.blocks.length, 0),
                      0,
                    )}{" "}
                    question
                    {initialFormData.pages.reduce(
                      (total, page) =>
                        total +
                        page.sections.reduce((sectionTotal, section) => sectionTotal + section.blocks.length, 0),
                      0,
                    ) !== 1
                      ? "s"
                      : ""}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </Card>
      </div>
    )
  }

  // If user has edit permissions, show the normal form builder
  return (
    <div className="container py-4">
      <FormBuilder initialFormData={initialFormData} onSaveForm={handleSaveForm} />
    </div>
  )
}

