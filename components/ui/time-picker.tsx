"use client"

import * as React from "react"
import { Clock } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"

interface TimePickerProps {
  setTime: (hours: number, minutes: number) => void
  disabled?: boolean
  value?: { hours: number; minutes: number }
}

export function TimePickerDemo({ setTime, disabled = false, value }: TimePickerProps) {
  // Format the current time value for display
  const formattedTime = React.useMemo(() => {
    if (!value) return ""
    return `${value.hours.toString().padStart(2, "0")}:${value.minutes.toString().padStart(2, "0")}`
  }, [value])

  // State for direct input
  const [inputValue, setInputValue] = React.useState(formattedTime)
  const inputRef = React.useRef<HTMLInputElement>(null)

  // Update input value when formattedTime changes
  React.useEffect(() => {
    setInputValue(formattedTime)
  }, [formattedTime])

  // Handle direct time input with automatic formatting
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value

    // Remove any non-digit characters except colon
    value = value.replace(/[^\d:]/g, "")

    // Handle automatic colon insertion
    if (value.length === 2 && !value.includes(":") && inputValue.length < 2) {
      value = `${value}:`
    }

    // Prevent more than 5 characters (HH:MM format)
    if (value.length > 5) {
      value = value.slice(0, 5)
    }

    // Ensure only one colon
    const colonCount = (value.match(/:/g) || []).length
    if (colonCount > 1) {
      const parts = value.split(":")
      value = `${parts[0]}:${parts.slice(1).join("")}`
    }

    setInputValue(value)
  }

  // Parse and apply time from input
  const handleInputBlur = () => {
    let hours = 0
    let minutes = 0

    // Handle different input formats
    if (inputValue.includes(":")) {
      const [hoursStr, minutesStr] = inputValue.split(":")
      hours = Number.parseInt(hoursStr, 10) || 0
      minutes = Number.parseInt(minutesStr, 10) || 0
    } else if (inputValue.length <= 2) {
      hours = Number.parseInt(inputValue, 10) || 0
    } else {
      // Handle inputs like "1230" as 12:30
      hours = Number.parseInt(inputValue.slice(0, 2), 10) || 0
      minutes = Number.parseInt(inputValue.slice(2), 10) || 0
    }

    // Validate hours and minutes
    hours = Math.min(Math.max(hours, 0), 23)
    minutes = Math.min(Math.max(minutes, 0), 59)

    // Format and set the time
    const formattedValue = `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}`
    setInputValue(formattedValue)

    // Check if setTime is a function before calling it
    if (typeof setTime === "function") {
      setTime(hours, minutes)
    } else {
      console.error("setTime is not a function. Please check the component props.")
    }
  }

  // Handle key press in input
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      handleInputBlur()
    }
  }

  // Common time presets - with 00:00 first as requested
  const timePresets = [
    { label: "00:00", hours: 0, minutes: 0, description: "Start of day" },
    { label: "9:00", hours: 9, minutes: 0 },
    { label: "12:00", hours: 12, minutes: 0 },
    { label: "15:00", hours: 15, minutes: 0 },
    { label: "18:00", hours: 18, minutes: 0 },
    { label: "23:59", hours: 23, minutes: 59, description: "End of day" },
  ]

  // Safe version of setTime
  const safeSetTime = (hours: number, minutes: number) => {
    if (typeof setTime === "function") {
      setTime(hours, minutes)
    } else {
      console.error("setTime is not a function. Please check the component props.")
    }
  }

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className={cn(
            "w-[140px] justify-start text-left font-normal pr-4",
            !formattedTime && "text-muted-foreground",
            disabled && "opacity-50 cursor-not-allowed",
          )}
          disabled={disabled}
        >
          <Clock className="mr-2 h-4 w-4" />
          {formattedTime || "Select time"}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[280px] p-0" align="start">
        <div className="p-4 border-b">
          <div className="flex items-center justify-center">
            <input
              ref={inputRef}
              type="text"
              value={inputValue}
              onChange={handleInputChange}
              onBlur={handleInputBlur}
              onKeyDown={handleKeyDown}
              placeholder="HH:MM"
              className="w-[140px] bg-transparent border-0 text-center text-3xl font-medium focus:outline-none focus:ring-0"
              maxLength={5}
              onClick={() => inputRef.current?.select()}
            />
          </div>
          <div className="text-xs text-center text-muted-foreground mt-2">Enter time in 24h format</div>
        </div>

        <div className="p-3">
          <div className="grid grid-cols-3 gap-2">
            {timePresets.map((preset) => (
              <Button
                key={`${preset.hours}:${preset.minutes}`}
                variant="ghost"
                size="sm"
                className="rounded-md h-9"
                onClick={() => {
                  safeSetTime(preset.hours, preset.minutes)
                  setInputValue(
                    `${preset.hours.toString().padStart(2, "0")}:${preset.minutes.toString().padStart(2, "0")}`,
                  )
                }}
                title={preset.description}
              >
                {preset.label}
              </Button>
            ))}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  )
}

