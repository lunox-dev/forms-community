"use client"

import { useState, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { PlusCircle, Trash2 } from "lucide-react"
import type { Section, Block } from "@/lib/block-types"

interface RepeatableSectionProps {
  section: Section
  formTheme: any
  actualSectionInstances: Record<string, number>
  actualSetSectionInstances: (newInstances: Record<string, number> | ((prev: Record<string, number>) => Record<string, number>)) => void
  renderBlockPreview: (block: Block, instanceIndex?: number) => React.ReactNode
  debugCounter: number
  actualSetValidationErrors?: React.Dispatch<React.SetStateAction<Record<string, string | null>>>
}

export function RepeatableSectionRender({
  section,
  formTheme,
  actualSectionInstances,
  actualSetSectionInstances,
  renderBlockPreview,
  debugCounter,
  actualSetValidationErrors,
}: RepeatableSectionProps) {
  const instanceLabel = section.instanceLabel || "Item"
  const maxInstances = section.maxInstances || 0
  const minInstances = section.minInstances || 0
  const instanceCount = actualSectionInstances[section.id] || 1
  const maxReached = maxInstances !== 0 && instanceCount >= maxInstances

  const addSectionInstance = useCallback(() => {
    const currentCount = actualSectionInstances[section.id] || 1
    if (maxInstances === 0 || currentCount < maxInstances) {
      const newInstances = { ...actualSectionInstances, [section.id]: currentCount + 1 }
      actualSetSectionInstances(newInstances)
    }
  }, [actualSectionInstances, actualSetSectionInstances, maxInstances, section.id])

  const removeSectionInstance = useCallback((e: React.MouseEvent) => {
    e.preventDefault() // Prevent form submission
    const currentCount = actualSectionInstances[section.id] || 1
    if (currentCount > 1 && currentCount > minInstances) {
      const newInstances = { ...actualSectionInstances, [section.id]: currentCount - 1 }
      actualSetSectionInstances(newInstances)

      // Clear validation errors for the removed instance
      if (actualSetValidationErrors && section.blocks) {
        actualSetValidationErrors((prev) => {
          const newErrors = { ...prev }
          section.blocks?.forEach((block) => {
            const blockId = `${block.id}-${currentCount - 1}`
            delete newErrors[blockId]
          })
          return newErrors
        })
      }
    }
  }, [actualSectionInstances, actualSetSectionInstances, minInstances, section.id, section.blocks, actualSetValidationErrors])

  return (
    <div className="space-y-6">
      {Array.from({ length: instanceCount }).map((_, instanceIndex) => {
        const canRemove = instanceIndex > 0 && instanceIndex >= minInstances
        const isLastInstance = instanceIndex === instanceCount - 1
        return (
          <div
            key={`${section.id}-instance-${instanceIndex}-${debugCounter}`}
            className="border rounded-md p-4 shadow-sm hover:shadow-md transition-shadow relative"
            style={{
              borderColor: formTheme.accent + "40",
              backgroundColor: formTheme.card,
              color: formTheme.text,
            }}
          >
            <div
              className="flex justify-between items-center mb-4 pb-2 border-b"
              style={{ borderColor: formTheme.accent + "20" }}
            >
              <div className="flex items-center">
                <h4 className="font-medium" style={{ color: formTheme.text }}>
                  {instanceLabel}
                  {instanceCount > 1 && ` ${instanceIndex + 1}`}
                  {instanceCount > 1 && maxInstances !== 0 && ` of ${maxInstances}`}
                </h4>
              </div>
              <div className="flex items-center gap-2">
                {isLastInstance && !maxReached && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={addSectionInstance}
                    style={{
                      borderColor: formTheme.primary + "40",
                      color: formTheme.text,
                      backgroundColor: "transparent",
                    }}
                    className="hover:bg-primary/10 hover:text-primary hover:border-primary/30"
                  >
                    <PlusCircle className="h-4 w-4 mr-2" />
                    Add Another {instanceLabel}
                  </Button>
                )}
                {canRemove && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={removeSectionInstance}
                    style={{ borderColor: formTheme.border, color: formTheme.text }}
                    className="hover:bg-destructive/10 hover:text-destructive hover:border-destructive/30"
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Remove {instanceLabel}
                  </Button>
                )}
              </div>
            </div>
            <div className="space-y-6">
              {section.blocks &&
                section.blocks.map((block) => (
                  <div key={`${block.id}-instance-${instanceIndex}`}>{renderBlockPreview(block, instanceIndex)}</div>
                ))}
            </div>
          </div>
        )
      })}
    </div>
  )
} 