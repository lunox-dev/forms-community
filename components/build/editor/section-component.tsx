"use client"

import { useState, useRef, useEffect } from "react"
import { Droppable, Draggable } from "@hello-pangea/dnd"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { ChevronDown, ChevronUp, PlusCircle, Trash2, SettingsIcon, Repeat } from "lucide-react"
import BlockPreview from "@/components/build/editor/block-preview"
import AddBlockMenu from "@/components/build/editor/add-block-menu"
import SectionSettings from "@/components/build/editor/section-settings"
import type { Section, BlockType } from "@/lib/block-types"
import type { Block } from "@/lib/block-types"

interface SectionComponentProps {
  section: Section
  sectionIndex: number
  pageIndex: number
  isOnlySection: boolean
  editingBlockId: string | null
  onEditBlock?: (blockId: string) => void
  onAddBlock?: (blockType: BlockType) => void
  onDeleteBlock?: (blockId: string) => void
  onUpdateSection?: (updates: Partial<Section>) => void
  onDeleteSection?: () => void
  onUpdateBlock?: (updatedBlock: Block) => void
  viewOnly?: boolean
}

export default function SectionComponent({
  section,
  sectionIndex,
  pageIndex,
  isOnlySection,
  editingBlockId,
  onEditBlock,
  onAddBlock,
  onDeleteBlock,
  onUpdateSection,
  onDeleteSection,
  onUpdateBlock,
  viewOnly,
}: SectionComponentProps) {
  const [showAddMenu, setShowAddMenu] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const addMenuRef = useRef<HTMLDivElement>(null)

  const toggleCollapsed = () => {
    onUpdateSection?.({ collapsed: !section.collapsed })
  }

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (addMenuRef.current && !addMenuRef.current.contains(event.target as Node)) {
        setShowAddMenu(false)
      }
    }

    document.addEventListener("mousedown", handleClickOutside)
    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
    }
  }, [])

  return (
    <Card className={`p-4 bg-card text-card-foreground ${isOnlySection ? "border-none shadow-none" : ""}`}>
      {/* Only show section header if it's not the only section */}
      {!isOnlySection && (
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center">
            <Button variant="ghost" size="icon" onClick={toggleCollapsed} className="mr-2">
              {section.collapsed ? <ChevronDown className="h-5 w-5" /> : <ChevronUp className="h-5 w-5" />}
            </Button>
            <div className="flex flex-col sm:flex-row sm:items-center">
              <Input
                value={section.title}
                onChange={(e) => onUpdateSection?.({ title: e.target.value })}
                className={`font-medium border-none outline-none bg-transparent text-accent ${viewOnly ? "cursor-not-allowed opacity-80" : ""}`}
                placeholder="Section Title"
                readOnly={viewOnly}
              />
              {section.repeatable && (
                <div className="flex items-center ml-2 bg-secondary/10 px-2 py-1 rounded-md border border-secondary/20 whitespace-nowrap">
                  <Repeat className="h-4 w-4 text-secondary flex-shrink-0" />
                  <span className="text-xs text-secondary ml-1 font-medium">Repeatable</span>
                  <span className="text-xs text-secondary ml-1">
                    (min: {section.minInstances || 0}, max:{" "}
                    {section.maxInstances === 0 ? "∞" : section.maxInstances || 5})
                  </span>
                </div>
              )}
            </div>
          </div>
          {!viewOnly && (
            <div className="flex items-center">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setShowSettings(!showSettings)}
                className="text-gray-500 mr-1"
              >
                <SettingsIcon className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="icon" onClick={onDeleteSection} className="text-red-500">
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          )}
        </div>
      )}

      {showSettings && (
        <div className="mb-4">
          <SectionSettings section={section} onUpdate={onUpdateSection} />
        </div>
      )}

      {(!section.collapsed || isOnlySection) && (
        <>
          {/* Only show section description if it's not the only section */}
          {!isOnlySection && (
            <Textarea
              value={section.description}
              onChange={(e) => onUpdateSection?.({ description: e.target.value })}
              className={`mb-4 resize-none ${viewOnly ? "cursor-not-allowed opacity-80" : ""}`}
              placeholder="Section Description"
              rows={2}
              readOnly={viewOnly}
            />
          )}

          <Droppable droppableId={`section-${sectionIndex}`} type="BLOCK">
            {(provided) => (
              <div {...provided.droppableProps} ref={provided.innerRef} className="space-y-4">
                {section.blocks.map((block, blockIndex) => (
                  <Draggable
                    key={block.id}
                    draggableId={`block-${sectionIndex}-${blockIndex}`}
                    index={blockIndex}
                    isDragDisabled={viewOnly}
                  >
                    {(provided) => (
                      <div ref={provided.innerRef} {...provided.draggableProps} className="relative">
                        <Card
                          className={`p-4 ${editingBlockId === block.id ? "ring-2 ring-[#8cc739]" : ""}`}
                          onClick={() => !viewOnly && onEditBlock?.(block.id)}
                        >
                          <BlockPreview
                            block={block}
                            isEditing={editingBlockId === block.id}
                            onEdit={() => onEditBlock?.(block.id)}
                            onDelete={() => onDeleteBlock?.(block.id)}
                            dragHandleProps={provided.dragHandleProps}
                            onUpdateBlock={onUpdateBlock}
                            viewOnly={viewOnly}
                          />
                        </Card>
                      </div>
                    )}
                  </Draggable>
                ))}
                {provided.placeholder}
              </div>
            )}
          </Droppable>

          {!viewOnly && (
            <div className="mt-4 relative" ref={addMenuRef}>
              <Button
                variant="outline"
                onClick={() => setShowAddMenu(!showAddMenu)}
                className="w-full border-dashed bg-background"
              >
                <PlusCircle className="mr-2 h-4 w-4" />
                Add Question
              </Button>

              {showAddMenu && (
                <AddBlockMenu
                  onSelect={(type) => {
                    onAddBlock?.(type)
                    setShowAddMenu(false)
                  }}
                  onClose={() => setShowAddMenu(false)}
                />
              )}
            </div>
          )}
        </>
      )}
    </Card>
  )
}

