"use client"

import { useState } from "react"
import { cn } from "@/lib/utils"
import type { PreviewComponentProps } from "../types"

export function FileRender({
  block,
  theme,
  onChange = () => {},
  onBlur = () => {},
  error = null,
}: PreviewComponentProps) {
  const [fileName, setFileName] = useState<string>("")

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setFileName(e.target.files[0].name)
      onChange(e.target.files[0])
      onBlur()
    } else {
      setFileName("")
      onChange(null)
      onBlur()
    }
  }

  return (
    <div className="space-y-1 w-full">
      <div
        className={cn(
          "border-2 border-dashed rounded-md p-6 flex flex-col items-center justify-center bg-muted hover:bg-muted/80 transition-colors cursor-pointer",
          error ? "border-destructive" : "border-border",
        )}
      >
        <label className="w-full h-full flex flex-col items-center cursor-pointer">
          <div className="h-12 w-12 rounded-full bg-[#e5801020] flex items-center justify-center mb-2">
            <svg className="h-6 w-6 text-[#e58010]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
              />
            </svg>
          </div>
          <p className="text-sm font-medium text-foreground">
            {fileName ? fileName : "Click to upload or drag and drop"}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            {block.fileTypes ? `Allowed: ${block.fileTypes}` : ""}
            {block.maxFileSize ? ` (Max: ${block.maxFileSize})` : ""}
          </p>
          <input
            type="file"
            className="hidden"
            onChange={handleFileChange}
            accept={block.fileTypes}
            data-block-id={block.id}
          />
        </label>
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  )
} 