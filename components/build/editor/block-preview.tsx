"use client"

import { Edit2, Trash2, GripVertical, Database, Tag } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import type { Block } from "@/lib/block-types"
import {
  TextPreview,
  TextareaPreview,
  CheckboxPreview,
  DatePreview,
  FilePreview,
  MultipleChoicePreview,
} from "@/components/build/editor"
import { useState } from "react"

interface BlockPreviewProps {
  block: Block
  isEditing: boolean
  onEdit: (updatedBlock?: Block) => void
  onDelete: () => void
  dragHandleProps?: any
  onUpdateBlock?: (updatedBlock: Block) => void
  viewOnly?: boolean
}

export default function BlockPreview({
  block,
  isEditing,
  onEdit,
  onDelete,
  dragHandleProps,
  onUpdateBlock,
  viewOnly,
}: BlockPreviewProps) {
  // Add state for editing the label
  const [isEditingLabel, setIsEditingLabel] = useState(false)
  const [editedLabel, setEditedLabel] = useState(block.label)

  // Add a function to handle label updates
  const handleLabelUpdate = () => {
    if (editedLabel.trim() !== "") {
      const updatedBlock = { ...block, label: editedLabel }
      if (onUpdateBlock) {
        onUpdateBlock(updatedBlock)
      } else {
        onEdit(updatedBlock)
      }
    }
    setIsEditingLabel(false)
  }

  const renderPreview = () => {
    switch (block.type) {
      case "text":
        return <TextPreview block={block} isEndUserView={false} />
      case "textarea":
        return <TextareaPreview block={block} isEndUserView={false} />
      case "multipleChoice":
        return <MultipleChoicePreview block={block} isEndUserView={false} />
      case "checkbox":
        return <CheckboxPreview block={block} isEndUserView={false} />
      case "date":
        return <DatePreview block={block} isEndUserView={false} />
      case "file":
        return <FilePreview block={block} isEndUserView={false} />
      default:
        return null
    }
  }

  return (
    <div className="relative">
      <div className="absolute left-0 top-0 bottom-0 flex items-center px-2">
        {/* Always render the drag handle, but hide it visually when in view-only mode */}
        <div {...dragHandleProps} className={viewOnly ? "invisible" : ""}>
          <GripVertical className="h-5 w-5 text-gray-400 cursor-move" />
        </div>
      </div>

      <div className="ml-8">
        <div className="flex justify-between items-start mb-2">
          <div className="flex-1">
            <div className="flex items-center gap-2">
              {isEditingLabel && !viewOnly ? (
                <input
                  type="text"
                  value={editedLabel}
                  onChange={(e) => setEditedLabel(e.target.value)}
                  onBlur={handleLabelUpdate}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleLabelUpdate()
                    if (e.key === "Escape") {
                      setEditedLabel(block.label)
                      setIsEditingLabel(false)
                    }
                  }}
                  className="font-medium text-foreground w-full border-b border-input bg-transparent focus:outline-none"
                  autoFocus
                />
              ) : (
                <h3
                  className={`font-medium text-foreground ${!viewOnly ? "cursor-pointer hover:text-foreground/80" : ""}`}
                  onClick={() => !viewOnly && setIsEditingLabel(true)}
                >
                  {block.label}
                  {block.required && <span className="text-destructive ml-1">*</span>}
                </h3>
              )}

              {block.apiFetch?.enabled && (
                <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20 text-xs px-2 py-0 h-5">
                  <Database className="h-3 w-3 mr-1" />
                  API
                </Badge>
              )}
            </div>
            {block.helpText && <p className="text-sm text-muted-foreground">{block.helpText}</p>}

            {/* Add label and value path badges */}
            {block.apiFetch?.enabled && (
              <div className="flex flex-wrap gap-2 mt-1">
                {block.apiFetch.labelPath && (
                  <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 text-xs">
                    <Tag className="h-3 w-3 mr-1" />
                    Label: {block.apiFetch.labelPath}
                  </Badge>
                )}
                {block.apiFetch.valuePath && (
                  <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 text-xs">
                    <Tag className="h-3 w-3 mr-1" />
                    Value: {block.apiFetch.valuePath}
                  </Badge>
                )}
              </div>
            )}
          </div>
          <div className="flex space-x-1">
            {!viewOnly && (
              <>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={(e) => {
                    e.stopPropagation()
                    onEdit(block)
                  }}
                >
                  <Edit2 className="h-4 w-4 text-secondary" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={(e) => {
                    e.stopPropagation()
                    onDelete()
                  }}
                >
                  <Trash2 className="h-4 w-4 text-red-500" />
                </Button>
              </>
            )}
          </div>
        </div>

        {renderPreview()}
      </div>
    </div>
  )
}

