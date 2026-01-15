"use client"

import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import type { PreviewComponentProps } from "../types"
import RichTextEditor from "../rich-text-editor"

export function TextareaRender({
  block,
  theme,
  isEndUserView = true,
  value = "",
  onChange = () => {},
  onBlur = () => {},
  error = null,
}: PreviewComponentProps) {
  if (block.useRichText === true || block.richText === true) {
    return (
      <div className="space-y-1 w-full">
        <RichTextEditor
          value={value ?? ""}
          onChange={(newValue) => {
            onChange(newValue)
            onBlur()
          }}
          placeholder={block.placeholder || `Enter ${block.label}`}
          theme={theme}
        />
        {error && <p className="text-sm text-destructive">{error}</p>}
      </div>
    )
  }

  return (
    <div className="space-y-1 w-full">
      <Textarea
        placeholder={block.placeholder || `Enter ${block.label}`}
        disabled={false}
        className={cn("w-full min-h-[100px]", error && "border-destructive")}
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