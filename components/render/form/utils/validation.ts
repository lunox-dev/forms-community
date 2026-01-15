import type { Block } from "@/lib/block-types"

// Helper validation functions
export const isValidEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
export const isValidUrl = (url: string) => {
  try {
    new URL(url)
    return true
  } catch {
    return false
  }
}
export const isValidPhone = (phone: string) => /^[+]?[(]?[0-9]{3}[)]?[-\s.]?[0-9]{3}[-\s.]?[0-9]{4,6}$/.test(phone)
export const isValidNumber = (num: string) => !isNaN(Number(num))

// Helper function to get file size in bytes
export const getFileSizeInBytes = (sizeString: string): number => {
  const sizes: Record<string, number> = {
    "1MB": 1 * 1024 * 1024,
    "5MB": 5 * 1024 * 1024,
    "10MB": 10 * 1024 * 1024,
    "15MB": 15 * 1024 * 1024,
    "20MB": 20 * 1024 * 1024,
    "50MB": 50 * 1024 * 1024,
    "100MB": 100 * 1024 * 1024,
  }
  return sizes[sizeString] || 5 * 1024 * 1024
}

export const validateField = (
  block: Block,
  value: any,
  instanceIndex?: number,
  ignoreValidations = false,
): string | null => {
  if (ignoreValidations) return null
  const blockId = block.id + (instanceIndex !== undefined ? `-${instanceIndex}` : "")

  // Handle required field validation first
  if (block.required) {
    if (value === undefined || value === null || value === "") {
      return "This field is required"
    }
    // For arrays (checkboxes), check if empty
    if (Array.isArray(value) && value.length === 0) {
      return "This field is required"
    }
  }

  // If not required and empty, no further validation needed
  if (
    !block.required &&
    (value === undefined || value === null || value === "" || (Array.isArray(value) && value.length === 0))
  ) {
    return null
  }

  switch (block.type) {
    case "text":
      // Ensure value is a string for text validation
      const textValue = String(value || "")
      if (block.validationType) {
        switch (block.validationType) {
          case "email":
            if (!isValidEmail(textValue)) {
              return block.invalidMessage || "Please enter a valid email address"
            }
            break
          case "number":
            if (!isValidNumber(textValue)) {
              return block.invalidMessage || "Please enter a valid number"
            }
            // Check min/max values if specified
            if (block.minValue !== undefined && Number(textValue) < block.minValue) {
              return block.invalidMessage || `Value must be at least ${block.minValue}`
            }
            if (block.maxValue !== undefined && Number(textValue) > block.maxValue) {
              return block.invalidMessage || `Value must be at most ${block.maxValue}`
            }
            break
          case "phone":
            if (!isValidPhone(textValue)) {
              return block.invalidMessage || "Please enter a valid phone number"
            }
            break
          case "url":
            if (!isValidUrl(textValue)) {
              return block.invalidMessage || "Please enter a valid URL"
            }
            break
          case "regex":
            if (block.regexPattern) {
              try {
                const regex = new RegExp(block.regexPattern)
                if (!regex.test(textValue)) {
                  return block.invalidMessage || "Please enter a valid value"
                }
              } catch (e) {
                console.error("Invalid regex pattern:", block.regexPattern)
              }
            }
            break
        }
      }
      if (block.minChars && textValue.length < block.minChars) {
        return `This field must be at least ${block.minChars} characters`
      }
      if (block.maxChars && textValue.length > block.maxChars) {
        return `This field must be no more than ${block.maxChars} characters`
      }
      break

    case "textarea":
      const textareaValue = String(value || "")
      if (block.minChars && textareaValue.length < block.minChars) {
        return `This field must be at least ${block.minChars} characters`
      }
      if (block.maxChars && textareaValue.length > block.maxChars) {
        return `This field must be no more than ${block.maxChars} characters`
      }
      break

    case "multipleChoice":
      const choiceValue = String(value || "")
      if (choiceValue === "other" || (typeof choiceValue === "string" && choiceValue.startsWith("other:"))) {
        const otherValue = choiceValue.startsWith("other:") ? choiceValue.substring(6) : ""
        if (otherValue.trim() === "") {
          return "Please specify a value for 'Other'"
        }
        if (block.otherOptionRegex && otherValue) {
          try {
            const regex = new RegExp(block.otherOptionRegex)
            if (!regex.test(otherValue)) {
              return block.otherOptionInvalidMessage || "Please enter a valid value for 'Other'"
            }
          } catch (e) {
            console.error("Invalid regex pattern for 'Other':", block.otherOptionRegex)
          }
        }
      }
      break

    case "checkbox":
      if (Array.isArray(value)) {
        // Check if "other" option is selected and validate it
        const hasOtherOption = value.some(
          (v) => typeof v === "string" && v !== "" && !(block.options || []).includes(v),
        )
        if (hasOtherOption && block.hasOtherOption) {
          const otherValue = value.find((v) => typeof v === "string" && v !== "" && !(block.options || []).includes(v))
          if (otherValue && block.otherOptionRegex) {
            try {
              const regex = new RegExp(block.otherOptionRegex)
              if (!regex.test(otherValue)) {
                return block.otherOptionInvalidMessage || "Please enter a valid value for 'Other'"
              }
            } catch (e) {
              console.error("Invalid regex pattern for 'Other':", block.otherOptionRegex)
            }
          }
        }
      }
      break

    case "file":
      const fileInput = document.querySelector(`input[type="file"][data-block-id="${blockId}"]`) as HTMLInputElement
      if (fileInput && fileInput.files && fileInput.files.length > 0) {
        const file = fileInput.files[0]
        if (block.fileTypes) {
          const allowedTypes = block.fileTypes.split(",").map((t) => t.trim().toLowerCase())
          const fileExt = file.name.split(".").pop()?.toLowerCase() || ""
          const fileTypeValid = allowedTypes.some((type) =>
            type.startsWith(".") ? fileExt === type.substring(1) : file.type.includes(type),
          )
          if (!fileTypeValid) {
            return `File type not allowed. Allowed types: ${block.fileTypes}`
          }
        }
        if (block.maxFileSize) {
          const maxSize = getFileSizeInBytes(block.maxFileSize)
          if (file.size > maxSize) {
            return `File size exceeds the maximum allowed (${block.maxFileSize})`
          }
        }
      }
      break

    case "date":
      if (block.datePickerType === "date" || block.datePickerType === "dateTime") {
        try {
          new Date(value)
        } catch (e) {
          return "Please enter a valid date"
        }
      }
      break
  }
  return null
}
