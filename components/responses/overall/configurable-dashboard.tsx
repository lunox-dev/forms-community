"use client"

import { useState } from "react"
import { DynamicDashboardRenderer } from "./dynamic-dashboard-renderer"
import { FormInput } from "./form-input"
import type { DashboardConfig } from "@/types/dashboard-config"
import { Button } from "@/components/ui/button"
import { RefreshCw } from "lucide-react"
import { Badge } from "@/components/ui/badge"

interface ConfigurableDashboardProps {
  initialConfig?: DashboardConfig
  initialData?: any
}

export default function ConfigurableDashboard({ initialConfig, initialData }: ConfigurableDashboardProps) {
  const [dashboardConfig, setDashboardConfig] = useState<DashboardConfig | null>(initialConfig || null)
  const [formData, setFormData] = useState<any>(initialData || null)

  const handleDashboardGenerated = (config: DashboardConfig, data: any) => {
    setDashboardConfig(config)
    setFormData(data)
  }

  const handleResetAndCreateNew = () => {
    setDashboardConfig(null)
    setFormData(null)
    // Potentially add a toast message here if desired
  }

  if (!dashboardConfig) {
    return <FormInput onDashboardGenerated={handleDashboardGenerated} />
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-center bg-card p-4 rounded-lg shadow-md border">
        <div className="flex items-center space-x-3 mb-3 sm:mb-0">
          <Badge variant="outline" className="border-green-500 text-green-600 bg-green-500/10 py-1 px-3">
            <div className="w-2.5 h-2.5 bg-green-500 rounded-full mr-2 animate-pulse"></div>
            Dashboard Active
          </Badge>
        </div>
        <Button variant="outline" onClick={handleResetAndCreateNew} className="group">
          <RefreshCw className="h-4 w-4 mr-2 transition-transform group-hover:rotate-180" />
          <span>Create New Dashboard</span>
        </Button>
      </div>
      <DynamicDashboardRenderer config={dashboardConfig} formData={formData} />
    </div>
  )
}
