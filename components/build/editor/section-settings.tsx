"use client"

import { useState } from "react"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { Repeat, Info } from "lucide-react"
import { Checkbox } from "@/components/ui/checkbox"
import type { Section } from "@/lib/block-types"

interface SectionSettingsProps {
  section: Section
  onUpdate: (updates: Partial<Section>) => void
}

export default function SectionSettings({ section, onUpdate }: SectionSettingsProps) {
  const [unlimitedMax, setUnlimitedMax] = useState(section.maxInstances === 0 || section.maxInstances === undefined)

  const handleMaxInstancesChange = (value: string) => {
    const numValue = Number.parseInt(value) || 0
    onUpdate({ maxInstances: numValue })
    if (numValue === 0) {
      setUnlimitedMax(true)
    }
  }

  const toggleUnlimitedMax = (checked: boolean) => {
    setUnlimitedMax(checked)
    if (checked) {
      onUpdate({ maxInstances: 0 }) // 0 means unlimited
    } else {
      onUpdate({ maxInstances: 5 }) // Default to 5 when switching from unlimited
    }
  }

  return (
    <Card className="p-4 space-y-4">
      <div>
        <h3 className="text-lg font-medium mb-4 text-accent">Section Settings</h3>

        <div className="space-y-4">
          <div>
            <Label htmlFor="section-title">Section Title</Label>
            <Input
              id="section-title"
              value={section.title}
              onChange={(e) => onUpdate({ title: e.target.value })}
              className="mt-1"
            />
          </div>

          <div>
            <Label htmlFor="section-description">Section Description</Label>
            <Textarea
              id="section-description"
              value={section.description}
              onChange={(e) => onUpdate({ description: e.target.value })}
              className="mt-1"
              rows={3}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Repeat className="h-4 w-4 text-accent" />
              <Label htmlFor="repeatable-toggle" className="font-medium">
                Repeatable Section
              </Label>
            </div>
            <Switch
              id="repeatable-toggle"
              checked={section.repeatable || false}
              onCheckedChange={(checked) => onUpdate({ repeatable: checked })}
            />
          </div>

          {section.repeatable && (
            <div className="space-y-4 pl-4 border-l-2 border-gray-200">
              <div>
                <Label htmlFor="instance-label">Instance Label</Label>
                <Input
                  id="instance-label"
                  value={section.instanceLabel || ""}
                  onChange={(e) => onUpdate({ instanceLabel: e.target.value })}
                  placeholder="e.g., Service, Education, Experience"
                  className="mt-1"
                />
                <p className="text-xs text-gray-500 mt-1">Label for each instance (e.g., "Service 1", "Education 2")</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="min-instances">Minimum Instances</Label>
                  <Input
                    id="min-instances"
                    type="number"
                    min="0"
                    value={section.minInstances === undefined ? "1" : section.minInstances.toString()}
                    onChange={(e) => onUpdate({ minInstances: Number.parseInt(e.target.value) || 0 })}
                    className="mt-1"
                  />
                  <p className="text-xs text-gray-500 mt-1">0 means optional (no minimum)</p>
                </div>
                <div>
                  <div className="flex flex-col">
                    <Label htmlFor="max-instances">Maximum Instances</Label>
                    <div className="flex items-center mt-1 space-x-2">
                      <Input
                        id="max-instances"
                        type="number"
                        min="1"
                        disabled={unlimitedMax}
                        value={unlimitedMax ? "" : (section.maxInstances || 5).toString()}
                        onChange={(e) => handleMaxInstancesChange(e.target.value)}
                        className={unlimitedMax ? "bg-gray-100" : ""}
                      />
                      <div className="flex items-center space-x-1">
                        <Checkbox
                          id="unlimited-max"
                          checked={unlimitedMax}
                          onCheckedChange={(checked) => toggleUnlimitedMax(checked === true)}
                        />
                        <Label htmlFor="unlimited-max" className="text-xs cursor-pointer">
                          Unlimited
                        </Label>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-md p-3">
                <div className="flex">
                  <Info className="h-5 w-5 text-blue-500 mr-2 flex-shrink-0" />
                  <div className="text-sm text-blue-700">
                    <p className="font-medium mb-1">Repeatable Section</p>
                    <p>
                      This section will allow users to add multiple instances of the same fields. Perfect for collecting
                      multiple services, education entries, work experiences, etc.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </Card>
  )
}

