"use client"

import { useState, useEffect } from "react"
import type { FormStructure } from "@/lib/block-types"

export function useForm() {
  const [form, setForm] = useState<FormStructure | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function fetchForm() {
      try {
        const response = await fetch("/api/form/build")
        if (!response.ok) {
          throw new Error("Failed to fetch form data")
        }
        const data = await response.json()
        setForm(data)
      } catch (err) {
        setError(err instanceof Error ? err.message : "An error occurred while fetching form data")
      } finally {
        setIsLoading(false)
      }
    }

    fetchForm()
  }, [])

  return { form, isLoading, error }
} 