"use client"

import { useEffect, useRef } from "react"
import { Card } from "@/components/ui/card"
import { Type, AlignLeft, CircleDot, CheckSquare, Calendar, FileText } from "lucide-react"
import type { BlockType } from "@/lib/block-types"

interface AddBlockMenuProps {
  onSelect: (type: BlockType) => void
  onClose: () => void
}

export default function AddBlockMenu({ onSelect, onClose }: AddBlockMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null)

  // Add click outside handler
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        onClose()
      }
    }

    // Add event listener
    document.addEventListener("mousedown", handleClickOutside)

    // Clean up
    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
    }
  }, [onClose])

  const blockTypes = [
    { type: "text" as BlockType, icon: <Type />, label: "Short Text" },
    { type: "textarea" as BlockType, icon: <AlignLeft />, label: "Long Text" },
    { type: "multipleChoice" as BlockType, icon: <CircleDot />, label: "Multiple Choice" },
    { type: "checkbox" as BlockType, icon: <CheckSquare />, label: "Checkbox" },
    { type: "date" as BlockType, icon: <Calendar />, label: "Date" },
    { type: "file" as BlockType, icon: <FileText />, label: "File Upload" },
  ]

  return (
    <Card ref={menuRef} className="absolute z-10 mt-2 p-2 w-64 grid grid-cols-1 gap-1 bg-card shadow-lg">
      {blockTypes.map((item) => (
        <button
          key={item.type}
          className="flex items-center p-2 hover:bg-muted rounded text-left"
          onClick={() => onSelect(item.type)}
        >
          <div className="mr-3 text-secondary">{item.icon}</div>
          <span>{item.label}</span>
        </button>
      ))}
    </Card>
  )
}

