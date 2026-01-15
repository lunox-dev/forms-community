"use client"

import { useState, useEffect, useMemo } from "react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Settings, Webhook, FileJson, Palette, AlertTriangle } from "lucide-react"
import type { FormSettings as FormSettingsType } from "@/lib/block-types"
import type { FormStructure, Theme } from "@/lib/block-types"
import JsonEditor from "@/components/build/settings/json-editor"
import ModulesSettings from "@/components/build/settings/modules-settings"
import GeneralSettings from "@/components/build/settings/general-settings"
import ThemeSettings from "@/components/build/settings/theme-settings"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { InfoIcon } from "lucide-react"

interface FormSettingsProps {
  settings: FormSettingsType
  onUpdate: (settings: Partial<FormSettingsType>) => void
  formJsonStructure: any
  form: FormStructure
  onUpdateForm: (updates: Partial<FormStructure>) => void
  onUpdateJson: (updatedJson: any) => void
}

export default function FormSettings({
  settings,
  onUpdate,
  formJsonStructure,
  form,
  onUpdateForm,
  onUpdateJson,
}: FormSettingsProps) {
  const [activeTab, setActiveTab] = useState("general")
  const isArchived = form.status === "archived"

  const handleUpdateTheme = (theme: Theme) => {
    onUpdateForm({ theme })
  }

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

  // Check for specific permissions
  const canEditJson = hasPermission("form.edit.json")
  const canEditTheme = hasPermission("form.edit.theme")
  const canManageStatus = hasPermission("form.setting.manage") || hasPermission("form.setting.*") || hasPermission("*")
  const hasAnyModulePermission =
    hasPermission("form.module.*") ||
    hasPermission("form.module.email") ||
    hasPermission("form.module.webhook") ||
    hasPermission("form.module.pdf")

  // Check for general settings permissions
  const canViewUrl = hasPermission("form.setting.url")
  const canViewStatus = hasPermission("form.setting.status")
  const canViewResponses = hasPermission("form.response.count")
  const canViewSharedUsers = hasPermission("form.setting.*") && form.sharedUsers && form.sharedUsers.length > 0

  // Determine if general tab should be shown
  const showGeneralTab = canViewUrl || canViewStatus || canViewResponses || canViewSharedUsers || canManageStatus

  // Calculate available tabs using useMemo to prevent recreation on each render
  const availableTabs = useMemo(() => {
    return [
      ...(showGeneralTab ? ["general"] : []),
      ...(canEditTheme ? ["theme"] : []),
      ...(hasAnyModulePermission ? ["modules"] : []),
      ...(canEditJson ? ["json"] : []),
    ]
  }, [showGeneralTab, canEditTheme, hasAnyModulePermission, canEditJson])

  // If active tab is one the user doesn't have permission for, switch to the first available tab
  useEffect(() => {
    if (!availableTabs.includes(activeTab) && availableTabs.length > 0) {
      setActiveTab(availableTabs[0])
    }
  }, [activeTab, availableTabs])

  // Force general tab when form is archived
  useEffect(() => {
    if (isArchived && activeTab !== "general" && availableTabs.includes("general")) {
      setActiveTab("general")
    }
  }, [isArchived, activeTab, availableTabs])

  // If no tabs are available, show a message
  if (availableTabs.length === 0) {
    return (
      <Alert className="bg-amber-50 border-amber-200 dark:bg-amber-900/20 dark:border-amber-800">
        <InfoIcon className="h-4 w-4 text-amber-600 dark:text-amber-400" />
        <AlertDescription className="text-amber-700 dark:text-amber-300">
          No settings are available for you to view or modify.
        </AlertDescription>
      </Alert>
    )
  }

  // Show archived form message
  if (isArchived && !canManageStatus) {
    return (
      <div className="space-y-6">
        <Alert className="bg-red-50 border-red-200 dark:bg-red-900/20 dark:border-red-800">
          <AlertTriangle className="h-4 w-4 text-red-600 dark:text-red-400" />
          <AlertDescription className="text-red-700 dark:text-red-300">
            This form is archived and cannot be modified. Contact a form administrator to unarchive it.
          </AlertDescription>
        </Alert>

        <Tabs value="general" onValueChange={setActiveTab}>
          <TabsList
            className="grid"
            style={{
              gridTemplateColumns: `repeat(1, 1fr)`,
            }}
          >
            <TabsTrigger value="general" className="flex items-center justify-center">
              <Settings className="h-4 w-4 mr-2" />
              <span>General</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="general" className="mt-4">
            <GeneralSettings form={form} onUpdate={onUpdateForm} />
          </TabsContent>
        </Tabs>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList
          className="grid"
          style={{
            gridTemplateColumns: `repeat(${availableTabs.length}, 1fr)`,
          }}
        >
          {showGeneralTab && (
            <TabsTrigger value="general" className="flex items-center justify-center">
              <Settings className="h-4 w-4 mr-2" />
              <span>General</span>
            </TabsTrigger>
          )}

          {canEditTheme && (
            <TabsTrigger value="theme" className="flex items-center justify-center" disabled={isArchived}>
              <Palette className="h-4 w-4 mr-2" />
              <span>Theme</span>
            </TabsTrigger>
          )}

          {hasAnyModulePermission && (
            <TabsTrigger value="modules" className="flex items-center justify-center" disabled={isArchived}>
              <Webhook className="h-4 w-4 mr-2" />
              <span>Modules</span>
            </TabsTrigger>
          )}

          {canEditJson && (
            <TabsTrigger value="json" className="flex items-center justify-center" disabled={isArchived}>
              <FileJson className="h-4 w-4 mr-2" />
              <span>JSON</span>
            </TabsTrigger>
          )}
        </TabsList>

        {showGeneralTab && (
          <TabsContent value="general" className="mt-4">
            <GeneralSettings form={form} onUpdate={onUpdateForm} />
          </TabsContent>
        )}

        {canEditTheme && (
          <TabsContent value="theme" className="mt-4">
            <ThemeSettings theme={form.theme} onUpdateTheme={handleUpdateTheme} />
          </TabsContent>
        )}

        {hasAnyModulePermission && (
          <TabsContent value="modules" className="mt-4 relative">
            {/* Coming Soon Overlay - Only for Modules tab */}
            <div className="absolute inset-0 bg-white/70 dark:bg-black/70 backdrop-blur-sm z-50 flex flex-col items-center justify-center rounded-lg">
              <div className="text-center px-4 py-6 bg-white/80 dark:bg-gray-900/80 rounded-xl shadow-lg max-w-md">
                <h3 className="text-2xl font-bold text-gray-800 dark:text-gray-100 mb-2">Coming Soon...</h3>
                <p className="text-gray-600 dark:text-gray-300">
                  We're working hard to bring you advanced form modules. Stay tuned for updates!
                </p>
              </div>
            </div>

            <ModulesSettings
              settings={settings}
              onUpdate={onUpdate}
              permissions={form.currentUser?.permissions || []}
            />
          </TabsContent>
        )}

        {canEditJson && (
          <TabsContent value="json" className="mt-4">
            <JsonEditor formStructure={formJsonStructure} onUpdate={onUpdateJson} />
          </TabsContent>
        )}
      </Tabs>
    </div>
  )
}
