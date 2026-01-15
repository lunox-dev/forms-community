"use client"

import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import type { PreviewComponentProps } from "../types"

export function TextRender({
  block,
  theme,
  isEndUserView = true,
  value = "",
  onChange = () => {},
  onBlur = () => {},
  error = null,
}: PreviewComponentProps) {
  return (
    <div className="space-y-1 w-full">
      <Input
        type="text"
        placeholder={block.placeholder || `Enter ${block.validationType || "text"}...`}
        disabled={false}
        className={cn("w-full", error && "border-destructive")}
        style={{
          borderColor: error ? theme.destructive : theme.border,
          backgroundColor: theme.card,
          color: theme.text,
        }}
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
      />
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  )
} 