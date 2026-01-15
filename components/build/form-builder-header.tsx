"use client"
import { Button } from "@/components/ui/button"
import {
  Save,
  Eye,
  EyeOff,
  FileText,
  Settings,
  CheckCircle2,
  Clock,
  PlusCircle,
  Archive,
  Lock,
  Loader2,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { ThemeToggle } from "@/components/build/theme-toggle"
import type { FormStructure } from "@/lib/block-types"

// Update the FormBuilderHeader component to show saving state
interface FormBuilderHeaderProps {
  form: FormStructure
  activeTab: string
  setActiveTab: (tab: string) => void
  onSave: () => void
  onPublish: () => void
  formStatus: "draft" | "published" | "archived" | "closed"
  previewVisible: boolean
  togglePreview: () => void
  onAddPage?: () => void
  formJsonStructure?: any
  onUpdateJson?: (updatedJson: any) => void
  autoSaveEnabled?: boolean
  setAutoSaveEnabled?: (enabled: boolean) => void
  hasPublishPermission?: boolean
  hasSettingsAccess?: boolean
  isSaving?: boolean
}

// Update the component to include isSaving prop
export default function FormBuilderHeader({
  form,
  activeTab,
  setActiveTab,
  onSave,
  onPublish,
  formStatus,
  previewVisible,
  togglePreview,
  onAddPage,
  formJsonStructure,
  onUpdateJson,
  autoSaveEnabled = true,
  setAutoSaveEnabled,
  hasPublishPermission = true,
  hasSettingsAccess = true,
  isSaving = false,
}: FormBuilderHeaderProps) {
  // Add a function to handle tab changes
  const handleTabChange = (tab: string) => {
    setActiveTab(tab)
  }

  // Update the toggleAutoSave function to directly send a request to the backend
  const toggleAutoSave = () => {
    if (setAutoSaveEnabled) {
      const newAutoSaveValue = !autoSaveEnabled
      setAutoSaveEnabled(newAutoSaveValue)

      // Send a direct request to update the auto-save preference
      fetch("/api/form/preferences", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          formId: form.id,
          auto_save: newAutoSaveValue,
        }),
      }).catch((error) => {
        console.error("Error updating auto-save preference:", error)
        // Revert the UI state if the request fails
        setAutoSaveEnabled(!newAutoSaveValue)
      })
    }
  }

  // Format the last saved time in user's local timezone without timezone in brackets

  return (
    <div className="bg-background border-b sticky top-0 z-50 px-4 py-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <h1 className="text-xl font-semibold text-accent truncate max-w-[300px]">{form.title || "Untitled Form"}</h1>
          <Badge
            variant={
              formStatus === "published"
                ? "default"
                : formStatus === "archived"
                  ? "destructive"
                  : formStatus === "closed"
                    ? "secondary"
                    : "outline"
            }
            className={
              formStatus === "published"
                ? "bg-green-100 text-green-800 hover:bg-green-100 dark:bg-green-900 dark:text-green-100 dark:hover:bg-green-900"
                : formStatus === "archived"
                  ? "bg-red-100 text-red-800 hover:bg-red-100 dark:bg-red-900 dark:text-red-100 dark:hover:bg-red-900"
                  : formStatus === "closed"
                    ? "bg-gray-100 text-gray-800 hover:bg-gray-100 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-800"
                    : "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-900 dark:text-amber-100 dark:border-amber-800"
            }
          >
            {formStatus === "published" ? (
              <div className="flex items-center">
                <CheckCircle2 className="h-3 w-3 mr-1" />
                Published
              </div>
            ) : formStatus === "archived" ? (
              <div className="flex items-center">
                <Archive className="h-3 w-3 mr-1" />
                Archived
              </div>
            ) : formStatus === "closed" ? (
              <div className="flex items-center">
                <Lock className="h-3 w-3 mr-1" />
                Closed
              </div>
            ) : (
              <div className="flex items-center">
                <Clock className="h-3 w-3 mr-1" />
                Draft
              </div>
            )}
          </Badge>

          {/* Last saved timestamp */}

          {/* Auto-save indicator */}
          {setAutoSaveEnabled && (
            <div className="flex items-center">
              <button
                onClick={toggleAutoSave}
                className={`flex items-center text-xs px-2 py-1 rounded ${
                  autoSaveEnabled
                    ? "bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                    : "bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400"
                }`}
              >
                {autoSaveEnabled ? (
                  <>
                    <span className="inline-block h-2 w-2 rounded-full bg-green-500 mr-1.5 animate-pulse"></span>
                    Auto-save on
                  </>
                ) : (
                  <>
                    <span className="inline-block h-2 w-2 rounded-full bg-gray-400 mr-1.5"></span>
                    Auto-save off
                  </>
                )}
              </button>
            </div>
          )}

          {/* Saving indicator */}
          {isSaving && (
            <div className="flex items-center text-xs px-2 py-1 rounded bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
              <Loader2 className="h-3 w-3 mr-1.5 animate-spin" />
              Saving...
            </div>
          )}
        </div>

        <div className="flex items-center space-x-2">
          <ThemeToggle />

          <Button variant="outline" size="sm" onClick={togglePreview}>
            {previewVisible ? (
              <>
                <EyeOff className="h-4 w-4 mr-1" />
                Hide Preview
              </>
            ) : (
              <>
                <Eye className="h-4 w-4 mr-1" />
                Preview
              </>
            )}
          </Button>

          {/* Only show Settings button if user has access to any settings */}
          {hasSettingsAccess && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleTabChange(activeTab === "editor" ? "settings" : "editor")}
            >
              {activeTab === "editor" ? (
                <>
                  <Settings className="h-4 w-4 mr-1" />
                  Settings
                </>
              ) : (
                <>
                  <FileText className="h-4 w-4 mr-1" />
                  Form Editor
                </>
              )}
            </Button>
          )}

          {onAddPage && formStatus !== "archived" && (
            <Button variant="outline" size="sm" onClick={onAddPage}>
              <PlusCircle className="h-4 w-4 mr-1" />
              Add Page
            </Button>
          )}

          {formStatus !== "archived" && (
            <Button variant="outline" size="sm" onClick={onSave} disabled={isSaving}>
              {isSaving ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Save className="h-4 w-4 mr-1" />}
              Save
            </Button>
          )}

          {/* Show Publish button if form is in draft status and user has permission */}
          {formStatus === "draft" && hasPublishPermission && (
            <Button
              size="sm"
              onClick={onPublish}
              className="bg-primary text-primary-foreground hover:bg-primary/90"
              disabled={isSaving}
            >
              <CheckCircle2 className="h-4 w-4 mr-1" />
              Publish
            </Button>
          )}

          {/* Show Unpublish button if form is published and user has permission */}
          {formStatus === "published" && hasPublishPermission && (
            <Button
              size="sm"
              onClick={onPublish}
              variant="outline"
              className="border-amber-300 text-amber-700 hover:bg-amber-50"
              disabled={isSaving}
            >
              <Clock className="h-4 w-4 mr-1" />
              Unpublish
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}

