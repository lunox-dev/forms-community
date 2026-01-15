"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardFooter } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { toast } from "@/components/ui/use-toast"
import {
  MoreHorizontal,
  FileEdit,
  Eye,
  Copy,
  Trash2,
  CheckCircle2,
  Clock,
  BarChart3,
  ExternalLink,
  Share2,
  LinkIcon,
  ArchiveIcon,
  LockIcon,
  ArchiveRestoreIcon,
} from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { FormItem } from "@/app/forms/page"
import { formatDistanceToNow } from "date-fns"

interface FormCardProps {
  form: FormItem
  onFormUpdate?: () => void
}

export default function FormCard({ form, onFormUpdate }: FormCardProps) {
  const router = useRouter()
  const [isProcessing, setIsProcessing] = useState(false)
  const isArchived = form.status === "archived"
  const isClosed = form.status === "closed"
  const isAccessible = !isArchived && form.url

  const handleEdit = () => {
    router.push(`/build/${form.id}`)
  }

  const handleView = () => {
    if (isAccessible) {
      window.open(form.url, "_blank")
    }
  }

  const handleResponses = () => {
    router.push(`/responses/${form.id}`)
  }

  const handleDuplicate = async () => {
    try {
      setIsProcessing(true)

      // First navigate to the new form page
      router.push(`/forms/new?duplicate=${form.id}`)

      // Then refresh the forms list to show the new form
      if (onFormUpdate) {
        onFormUpdate()
      }
    } catch (error) {
      console.error("Error duplicating form:", error)
      toast({
        title: "Error",
        description: "There was an error duplicating the form.",
        variant: "destructive",
      })
    } finally {
      setIsProcessing(false)
    }
  }

  const handleArchiveToggle = async () => {
    try {
      setIsProcessing(true)

      if (isArchived) {
        // Unarchive: PUT request to change status to draft
        const response = await fetch("/api/form/build", {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            formId: form.id,
            status: "draft",
          }),
        })

        if (!response.ok) {
          throw new Error("Failed to unarchive form")
        }

        toast({
          title: "Form unarchived",
          description: "The form has been restored to draft status.",
        })
      } else {
        // Archive: DELETE request to archive the form
        const response = await fetch("/api/form/build", {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ formId: form.id }),
        })

        if (!response.ok) {
          throw new Error("Failed to archive form")
        }

        toast({
          title: "Form archived",
          description: "The form has been archived successfully.",
        })
      }

      // Refresh the forms list to show the updated status
      if (onFormUpdate) {
        onFormUpdate()
      }
    } catch (error) {
      console.error(`Error ${isArchived ? "unarchiving" : "archiving"} form:`, error)
      toast({
        title: "Error",
        description: `There was an error ${isArchived ? "unarchiving" : "archiving"} the form.`,
        variant: "destructive",
      })
    } finally {
      setIsProcessing(false)
    }
  }

  const handleShare = () => {
    router.push(`/forms/${form.id}/share`)
  }

  const handleCopyUrl = (url: string | null) => {
    if (!isAccessible) {
      toast({
        title: "Form not accessible",
        description: isArchived
          ? "This form is archived and cannot be accessed."
          : "This form doesn't have a URL yet. Publish it first to get a shareable URL.",
        variant: "destructive",
      })
      return
    }

    navigator.clipboard.writeText(url!)
    toast({
      title: "URL copied to clipboard",
      description: "The form URL has been copied to your clipboard.",
    })
  }

  // Check permissions.
  const canEdit = form.permissions.some((p) => p === "form.edit.*" || p === "*")
  const canViewResponses = form.permissions.some(
    (p) => p === "form.response.*" || p === "form.response.view" || p === "*",
  )

  const formattedDate = form.lastSaved ? formatDistanceToNow(new Date(form.lastSaved), { addSuffix: true }) : "Never"

  return (
    <Card className="overflow-hidden hover:shadow-md transition-shadow">
      <CardContent className="p-0">
        <div className="p-6 cursor-pointer" onClick={handleEdit}>
          <div className="flex justify-between items-start mb-2">
            <h3 className="font-semibold text-lg line-clamp-1">{form.title}</h3>
            <Badge
              variant={
                form.status === "published"
                  ? "default"
                  : form.status === "closed"
                    ? "destructive"
                    : form.status === "archived"
                      ? "secondary"
                      : "outline"
              }
              className={
                form.status === "published"
                  ? "bg-green-100 text-green-800 hover:bg-green-100 dark:bg-green-900 dark:text-green-100 dark:hover:bg-green-900"
                  : form.status === "closed"
                    ? "bg-red-100 text-red-800 hover:bg-red-100 dark:bg-red-900 dark:text-red-100 dark:hover:bg-red-900"
                    : form.status === "archived"
                      ? "bg-gray-100 text-gray-800 hover:bg-gray-100 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-800"
                      : "bg-amber-50 text-amber-800 dark:bg-amber-900 dark:text-amber-100 border-amber-200 dark:border-amber-800"
              }
            >
              {form.status === "published" ? (
                <div className="flex items-center">
                  <CheckCircle2 className="h-3 w-3 mr-1" />
                  Published
                </div>
              ) : form.status === "closed" ? (
                <div className="flex items-center">
                  <LockIcon className="h-3 w-3 mr-1" />
                  Closed
                </div>
              ) : form.status === "archived" ? (
                <div className="flex items-center">
                  <ArchiveIcon className="h-3 w-3 mr-1" />
                  Archived
                </div>
              ) : (
                <div className="flex items-center">
                  <Clock className="h-3 w-3 mr-1" />
                  Draft
                </div>
              )}
            </Badge>
          </div>

          <p className="text-muted-foreground text-sm line-clamp-2 mb-4 min-h-[40px]">
            {form.description || "No description"}
          </p>

          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <div className="flex items-center">
              <BarChart3 className="h-3.5 w-3.5 mr-1" />
              <span>
                {form.responseCount} {form.responseCount === 1 ? "response" : "responses"}
              </span>
            </div>
            <div>Updated {formattedDate}</div>
          </div>
        </div>
      </CardContent>

      <CardFooter className="p-3 bg-muted/50 border-t flex justify-between overflow-x-auto">
        <div className="flex space-x-2">
          <Button variant="ghost" size="icon" onClick={handleEdit} disabled={!canEdit} title="Edit Form">
            <FileEdit className="h-4 w-4" />
          </Button>

          {form.url && !isArchived && (
            <Button variant="ghost" size="icon" onClick={handleView} title="View Form">
              <Eye className="h-4 w-4" />
            </Button>
          )}

          <Button
            variant="ghost"
            size="icon"
            onClick={() => handleCopyUrl(form.url)}
            disabled={isArchived || !form.url}
            title={isArchived ? "Archived forms cannot be shared" : "Copy Form URL"}
          >
            <LinkIcon className="h-4 w-4" />
          </Button>

          {canViewResponses && (
            <Button variant="ghost" size="icon" onClick={handleResponses} title="View Responses">
              <BarChart3 className="h-4 w-4" />
            </Button>
          )}
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-8 w-8">
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {form.url && !isArchived && (
              <DropdownMenuItem onClick={() => window.open(form.url!, "_blank")}>
                <ExternalLink className="h-4 w-4 mr-2" />
                Open Form
              </DropdownMenuItem>
            )}

            {!isArchived && (
              <DropdownMenuItem onClick={handleShare}>
                <Share2 className="h-4 w-4 mr-2" />
                Share
              </DropdownMenuItem>
            )}

            <DropdownMenuItem onClick={handleDuplicate}>
              <Copy className="h-4 w-4 mr-2" />
              Duplicate
            </DropdownMenuItem>

            <DropdownMenuSeparator />

            <DropdownMenuItem
              onClick={handleArchiveToggle}
              className={
                isArchived
                  ? "text-blue-600 focus:text-blue-600 dark:text-blue-400 dark:focus:text-blue-400"
                  : "text-red-600 focus:text-red-600 dark:text-red-400 dark:focus:text-red-400"
              }
              disabled={isProcessing}
            >
              {isProcessing ? (
                <>
                  <span className="h-4 w-4 mr-2 animate-spin">⏳</span>
                  {isArchived ? "Unarchiving..." : "Archiving..."}
                </>
              ) : (
                <>
                  {isArchived ? (
                    <>
                      <ArchiveRestoreIcon className="h-4 w-4 mr-2" />
                      Unarchive
                    </>
                  ) : (
                    <>
                      <Trash2 className="h-4 w-4 mr-2" />
                      Archive
                    </>
                  )}
                </>
              )}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </CardFooter>
    </Card>
  )
}

