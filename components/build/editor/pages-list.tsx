"use client"

import { useState } from "react"
import { ChevronLeft, ChevronRight, Plus, Edit2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import type { Page } from "@/lib/block-types"

interface PagesListProps {
  pages: Page[]
  currentPageIndex: number
  onPageSelect: (index: number) => void
  onAddPage: () => void
  onUpdatePage: (index: number, updates: Partial<Page>) => void
  onDeletePage: (index: number) => void
}

export default function PagesList({
  pages,
  currentPageIndex,
  onPageSelect,
  onAddPage,
  onUpdatePage,
  onDeletePage,
}: PagesListProps) {
  const [editingPageIndex, setEditingPageIndex] = useState<number | null>(null)
  const [editingTitle, setEditingTitle] = useState("")

  const handleEditPage = (index: number) => {
    setEditingPageIndex(index)
    setEditingTitle(pages[index].title)
  }

  const handleSavePageTitle = () => {
    if (editingPageIndex !== null && editingTitle.trim()) {
      onUpdatePage(editingPageIndex, { title: editingTitle })
      setEditingPageIndex(null)
    }
  }

  return (
    <div className="flex items-center space-x-2 w-full overflow-x-auto pb-2">
      <Button
        variant="outline"
        size="icon"
        onClick={() => onPageSelect(Math.max(0, currentPageIndex - 1))}
        disabled={currentPageIndex === 0}
      >
        <ChevronLeft className="h-4 w-4" />
      </Button>

      <div className="flex space-x-2 overflow-x-auto">
        {pages.map((page, index) => (
          <div key={page.id} className="flex-shrink-0">
            {editingPageIndex === index ? (
              <div className="flex items-center space-x-1">
                <Input
                  value={editingTitle}
                  onChange={(e) => setEditingTitle(e.target.value)}
                  className="h-9 w-32"
                  autoFocus
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleSavePageTitle()
                    if (e.key === "Escape") setEditingPageIndex(null)
                  }}
                  onBlur={handleSavePageTitle}
                />
              </div>
            ) : (
              <Card
                className={`px-3 py-2 cursor-pointer flex items-center justify-between ${
                  currentPageIndex === index ? "bg-[#8cc739] text-white" : "hover:bg-gray-100"
                }`}
                onClick={() => onPageSelect(index)}
              >
                <span className="mr-2">{page.title}</span>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-6 w-6" onClick={(e) => e.stopPropagation()}>
                      <Edit2 className="h-3 w-3" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => handleEditPage(index)}>Rename</DropdownMenuItem>
                    <DropdownMenuItem
                      className="text-red-500"
                      onClick={() => onDeletePage(index)}
                      disabled={pages.length <= 1}
                    >
                      Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </Card>
            )}
          </div>
        ))}
      </div>

      <Button
        variant="outline"
        size="icon"
        onClick={() => onPageSelect(Math.min(pages.length - 1, currentPageIndex + 1))}
        disabled={currentPageIndex === pages.length - 1}
      >
        <ChevronRight className="h-4 w-4" />
      </Button>

      <Button variant="outline" size="icon" onClick={onAddPage} className="ml-2">
        <Plus className="h-4 w-4" />
      </Button>
    </div>
  )
}

