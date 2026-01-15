"use client"

import { DragDropContext } from "@hello-pangea/dnd"
import { Button } from "@/components/ui/button"
import { PlusCircle, AlertCircle } from "lucide-react"
import SectionComponent from "@/components/build/editor/section-component"
import type { Page, Section, Block } from "@/lib/block-types"

interface PageContentProps {
  page: Page | undefined
  pageIndex: number
  editingBlockId: string | null
  onEditBlock?: (blockId: string, sectionIndex: number) => void
  onAddSection?: () => void
  onAddBlock?: (pageIndex: number, sectionIndex: number, blockType: any) => void
  onDeleteBlock?: (sectionIndex: number, blockId: string) => void
  onUpdateSection?: (sectionIndex: number, updates: Partial<Section>) => void
  onDeleteSection?: (sectionIndex: number) => void
  onMoveBlock?: (
    sourceSectionIndex: number,
    sourceBlockIndex: number,
    targetSectionIndex: number,
    targetBlockIndex: number,
  ) => void
  onUpdateBlock?: (updatedBlock: Block) => void
  viewOnly?: boolean
}

export default function PageContent({
  page,
  pageIndex,
  editingBlockId,
  onEditBlock,
  onAddSection,
  onAddBlock,
  onDeleteBlock,
  onUpdateSection,
  onDeleteSection,
  onMoveBlock,
  onUpdateBlock,
  viewOnly,
}: PageContentProps) {
  // Handle case where page is undefined
  if (!page) {
    return (
      <div className="flex flex-col items-center justify-center p-12 border rounded-md bg-gray-50">
        <AlertCircle className="h-12 w-12 text-amber-500 mb-4" />
        <h3 className="text-lg font-medium mb-2">Page Not Found</h3>
        <p className="text-gray-500 text-center mb-4">
          The requested page could not be found. This might be due to an invalid page index.
        </p>
        <Button onClick={onAddSection} className="bg-[#8cc739] hover:bg-[#7ab32d] text-white">
          <PlusCircle className="mr-2 h-4 w-4" />
          Create New Section
        </Button>
      </div>
    )
  }

  const handleDragEnd = (result: any) => {
    if (!result.destination || !onMoveBlock) return

    const { source, destination } = result

    // Extract the section indices from the droppableId
    if (result.type === "BLOCK") {
      const sourceSectionIndex = Number(source.droppableId.split("-")[1])
      const targetSectionIndex = Number(destination.droppableId.split("-")[1])
      const sourceBlockIndex = source.index
      const targetBlockIndex = destination.index

      onMoveBlock(sourceSectionIndex, sourceBlockIndex, targetSectionIndex, targetBlockIndex)
    }
  }

  const isOnlyOneSection = page.sections.length === 1

  return (
    <div className="space-y-6">
      <DragDropContext onDragEnd={handleDragEnd}>
        {page.sections.map((section, sectionIndex) => (
          <SectionComponent
            key={section.id}
            section={section}
            sectionIndex={sectionIndex}
            pageIndex={pageIndex}
            isOnlySection={isOnlyOneSection}
            editingBlockId={editingBlockId}
            onEditBlock={(blockId) => onEditBlock?.(blockId, sectionIndex)}
            onAddBlock={(blockType) => onAddBlock?.(pageIndex, sectionIndex, blockType)}
            onDeleteBlock={(blockId) => onDeleteBlock?.(sectionIndex, blockId)}
            onUpdateSection={(updates) => onUpdateSection?.(sectionIndex, updates)}
            onDeleteSection={() => onDeleteSection?.(sectionIndex)}
            onUpdateBlock={onUpdateBlock}
            viewOnly={viewOnly}
          />
        ))}
      </DragDropContext>

      {/* Only show Add Section button if not in view-only mode */}
      {!viewOnly && (
        <div className="flex justify-center mt-4">
          <Button variant="outline" onClick={onAddSection} className="text-gray-600">
            <PlusCircle className="mr-2 h-4 w-4" />
            <span>Add Section</span>
          </Button>
        </div>
      )}
    </div>
  )
}

