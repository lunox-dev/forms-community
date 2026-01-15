"use client"

import { useState } from "react"
import { Card } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Webhook, Mail, FileText, AlertCircle } from "lucide-react"
import type { FormSettings } from "@/lib/block-types"

interface ModulesSettingsProps {
  settings: FormSettings
  onUpdate: (settings: Partial<FormSettings>) => void
  permissions: string[]
}

export default function ModulesSettings({ settings, onUpdate, permissions }: ModulesSettingsProps) {
  const [isConfiguring, setIsConfiguring] = useState<string | null>(null)

  // Helper function to check if user has a specific permission
  const hasPermission = (permission: string) => {
    // Check for wildcard permissions
    if (permissions.includes("*") || permissions.includes("form.module.*")) return true

    // Check for exact permission match
    return permissions.includes(permission)
  }

  // Check for specific module permissions
  const canUseWebhook = hasPermission("form.module.webhook")
  const canUseEmail = hasPermission("form.module.email")
  const canUsePdf = hasPermission("form.module.pdf")

  const toggleModule = (module: keyof FormSettings) => {
    onUpdate({ [module]: !settings[module] })
  }

  const configureModule = (module: string) => {
    setIsConfiguring(module)
    // In a real implementation, this would open a configuration modal or panel
  }

  return (
    <div className="space-y-6">
      <h3 className="text-lg font-medium text-[#044507] mb-4">Form Modules</h3>

      {!canUseWebhook && !canUseEmail && !canUsePdf && (
        <div className="flex items-center p-4 mb-4 text-amber-800 border border-amber-300 rounded-md bg-amber-50 dark:bg-amber-900/30 dark:border-amber-800 dark:text-amber-200">
          <AlertCircle className="h-5 w-5 mr-2 flex-shrink-0" />
          <div>
            <p className="text-sm">
              You don't have permission to use any modules. Contact your administrator for access.
            </p>
          </div>
        </div>
      )}

      {canUseWebhook && (
        <Card className="p-6">
          <div className="flex items-start justify-between">
            <div className="flex items-start space-x-4">
              <div className="p-2 bg-blue-50 rounded-md dark:bg-blue-900/20">
                <Webhook className="h-6 w-6 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <h4 className="text-base font-medium mb-1">Webhook Integration</h4>
                <p className="text-sm text-gray-500 mb-2">Send form submissions to external services via webhooks</p>
                <div className="flex items-center mt-2">
                  <Switch id="webhook" checked={settings.webhook} onCheckedChange={() => toggleModule("webhook")} />
                  <Label htmlFor="webhook" className="ml-2">
                    {settings.webhook ? "Enabled" : "Disabled"}
                  </Label>
                </div>
              </div>
            </div>
            {settings.webhook && (
              <Button variant="outline" size="sm" onClick={() => configureModule("webhook")} className="ml-4">
                Configure
              </Button>
            )}
          </div>
        </Card>
      )}

      {canUseEmail && (
        <Card className="p-6">
          <div className="flex items-start justify-between">
            <div className="flex items-start space-x-4">
              <div className="p-2 bg-green-50 rounded-md dark:bg-green-900/20">
                <Mail className="h-6 w-6 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <h4 className="text-base font-medium mb-1">Email Notifications</h4>
                <p className="text-sm text-gray-500 mb-2">
                  Send confirmation emails to users and notifications to admins
                </p>
                <div className="flex items-center mt-2">
                  <Switch
                    id="email"
                    checked={settings.confirmationEmail}
                    onCheckedChange={() => toggleModule("confirmationEmail")}
                  />
                  <Label htmlFor="email" className="ml-2">
                    {settings.confirmationEmail ? "Enabled" : "Disabled"}
                  </Label>
                </div>
              </div>
            </div>
            {settings.confirmationEmail && (
              <Button variant="outline" size="sm" onClick={() => configureModule("email")} className="ml-4">
                Configure
              </Button>
            )}
          </div>
        </Card>
      )}

      {canUsePdf && (
        <Card className="p-6">
          <div className="flex items-start justify-between">
            <div className="flex items-start space-x-4">
              <div className="p-2 bg-amber-50 rounded-md dark:bg-amber-900/20">
                <FileText className="h-6 w-6 text-amber-600 dark:text-amber-400" />
              </div>
              <div>
                <h4 className="text-base font-medium mb-1">PDF Generation</h4>
                <p className="text-sm text-gray-500 mb-2">Generate PDF documents from form submissions</p>
                <div className="flex items-center mt-2">
                  <Switch id="pdf" checked={settings.pdfVerify} onCheckedChange={() => toggleModule("pdfVerify")} />
                  <Label htmlFor="pdf" className="ml-2">
                    {settings.pdfVerify ? "Enabled" : "Disabled"}
                  </Label>
                </div>
              </div>
            </div>
            {settings.pdfVerify && (
              <Button variant="outline" size="sm" onClick={() => configureModule("pdf")} className="ml-4">
                Configure
              </Button>
            )}
          </div>
        </Card>
      )}
    </div>
  )
}

