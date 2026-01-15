"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { CalendarIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import type { PreviewComponentProps } from "../types"

export function DateRender({
  block,
  theme,
  isEndUserView = true,
  value = "",
  onChange = () => {},
  onBlur = () => {},
  error = null,
}: PreviewComponentProps) {
  const [date, setDate] = useState<Date | undefined>(value ? new Date(value) : undefined)

  const handleDateChange = (newDate: Date | undefined) => {
    setDate(newDate)
    if (newDate) {
      onChange(newDate.toISOString())
    } else {
      onChange("")
    }
    onBlur()
  }

  return (
    <div className="space-y-1 w-full">
      <Popover>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            className={cn("w-full justify-start text-left font-normal", error && "border-destructive")}
            style={{
              borderColor: error ? theme.destructive : theme.border,
              backgroundColor: theme.card,
              color: theme.text,
            }}
          >
            <CalendarIcon className="mr-2 h-4 w-4" />
            <span>{date ? date.toLocaleDateString() : "Pick a date"}</span>
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start" style={{ backgroundColor: theme.card, color: theme.text }}>
          <Calendar mode="single" selected={date} onSelect={handleDateChange} initialFocus />
        </PopoverContent>
      </Popover>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  )
} 