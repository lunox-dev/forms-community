"use client"

import { useState, useEffect } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Switch } from "@/components/ui/switch"
import {
  Link,
  Copy,
  Check,
  Users,
  UserPlus,
  BarChart3,
  ExternalLink,
  CheckCircle2,
  Clock,
  Archive,
  Lock,
  AlertTriangle,
  Calendar,
  Hash,
} from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Calendar as CalendarComponent } from "@/components/ui/calendar"
import { format, isBefore } from "date-fns"
import type { FormStructure } from "@/lib/block-types"
import { cn } from "@/lib/utils"
import { TimePickerDemo } from "@/components/ui/time-picker"

interface GeneralSettingsProps {
  form: FormStructure
  onUpdate: (updates: Partial<FormStructure>) => void
}

export default function GeneralSettings({ form, onUpdate }: GeneralSettingsProps) {
  const [copied, setCopied] = useState(false)
  const [responseCount] = useState(0) // Keep responses at 0 as requested
  const [hasDeadline, setHasDeadline] = useState(!!form.submissionDeadline)
  const [deadline, setDeadline] = useState<Date | undefined>(
    form.submissionDeadline ? new Date(form.submissionDeadline) : undefined,
  )
  const [hasMaxResponses, setHasMaxResponses] = useState(!!form.maxResponses)
  const [maxResponses, setMaxResponses] = useState<number>(form.maxResponses || 100)
  const [userTimeZone, setUserTimeZone] = useState<string>("")

  // Get the user's timezone on component mount
  useEffect(() => {
    setUserTimeZone(Intl.DateTimeFormat().resolvedOptions().timeZone)
  }, [])

  const copyToClipboard = () => {
    if (form.url) {
      navigator.clipboard.writeText(form.url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  // Add this helper function after the copyToClipboard function
  const hasPermission = (permission: string) => {
    if (!form.currentUser?.permissions) return false

    // Check for wildcard permissions
    if (form.currentUser.permissions.includes("*")) return true

    // Check for exact permission match
    if (form.currentUser.permissions.includes(permission)) return true

    // Check for wildcard permission match (e.g., form.setting.*)
    const permissionBase = permission.split(".").slice(0, 2).join(".") + ".*"
    return form.currentUser.permissions.includes(permissionBase)
  }

  // Add these permission checks
  const canViewUrl = hasPermission("form.setting.url")
  const canViewStatus = hasPermission("form.setting.status")
  const canManageStatus = hasPermission("form.setting.manage") || hasPermission("form.setting.*") || hasPermission("*")
  const canViewResponses = hasPermission("form.response.count")
  const canViewSharedUsers = hasPermission("form.setting.*") && form.sharedUsers && form.sharedUsers.length > 0

  // Function to handle status change
  const handleStatusChange = (newStatus: string) => {
    // Update the form status in the local state
    onUpdate({ status: newStatus as "draft" | "published" | "archived" | "closed" })

    // Send a direct request to update the status
    fetch("/api/form/build", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        formId: form.id,
        status: newStatus,
        // Include minimal data to avoid overwriting other form data
        data: {
          title: form.title,
          description: form.description,
        },
      }),
    }).catch((error) => {
      console.error("Error updating form status:", error)
    })
  }

  // Function to toggle deadline
  const toggleDeadline = (enabled: boolean) => {
    setHasDeadline(enabled)
    if (!enabled) {
      // Send null to backend when disabling
      onUpdate({ submissionDeadline: null })
      setDeadline(undefined)
    } else if (deadline) {
      onUpdate({ submissionDeadline: deadline.toISOString() })
    } else {
      // Set a default deadline (tomorrow)
      const tomorrow = new Date()
      tomorrow.setDate(tomorrow.getDate() + 1)
      tomorrow.setHours(23, 59, 0, 0)
      setDeadline(tomorrow)
      onUpdate({ submissionDeadline: tomorrow.toISOString() })
    }

    // Send direct request to update the deadline
    fetch("/api/form/build", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        formId: form.id,
        submissionDeadline: enabled ? (deadline ? deadline.toISOString() : null) : null,
        // Include minimal data to avoid overwriting other form data
        data: {
          title: form.title,
          description: form.description,
        },
      }),
    }).catch((error) => {
      console.error("Error updating submission deadline:", error)
    })
  }

  // Function to toggle max responses
  const toggleMaxResponses = (enabled: boolean) => {
    setHasMaxResponses(enabled)
    if (!enabled) {
      // Send null to backend when disabling
      onUpdate({ maxResponses: null })
      setMaxResponses(100)
    } else {
      onUpdate({ maxResponses })
    }

    // Send direct request to update max responses
    fetch("/api/form/build", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        formId: form.id,
        maxResponses: enabled ? maxResponses : null,
        // Include minimal data to avoid overwriting other form data
        data: {
          title: form.title,
          description: form.description,
        },
      }),
    }).catch((error) => {
      console.error("Error updating max responses:", error)
    })
  }

  // Function to update deadline with date and time
  const updateDeadline = (date?: Date) => {
    if (!date) {
      setDeadline(undefined)
      onUpdate({ submissionDeadline: null })
      return
    }

    // If the selected date is in the past, show an error
    if (isBefore(date, new Date())) {
      setDeadlineError("Deadline cannot be in the past")
      return
    }

    setDeadlineError(null)
    setDeadline(date)
    onUpdate({ submissionDeadline: date.toISOString() })

    // Send direct request to update the deadline
    fetch("/api/form/build", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        formId: form.id,
        submissionDeadline: date.toISOString(),
        // Include minimal data to avoid overwriting other form data
        data: {
          title: form.title,
          description: form.description,
        },
      }),
    }).catch((error) => {
      console.error("Error updating submission deadline:", error)
    })
  }

  // Function to update max responses
  const updateMaxResponses = (value: number) => {
    setMaxResponses(value)
    onUpdate({ maxResponses: value })

    // Send direct request to update max responses
    fetch("/api/form/build", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        formId: form.id,
        maxResponses: value,
        // Include minimal data to avoid overwriting other form data
        data: {
          title: form.title,
          description: form.description,
        },
      }),
    }).catch((error) => {
      console.error("Error updating max responses:", error)
    })
  }

  // Add this state for deadline error
  const [deadlineError, setDeadlineError] = useState<string | null>(null)

  // Add this state for time
  const [selectedTime, setSelectedTime] = useState<
    | {
        hours: number
        minutes: number
      }
    | undefined
  >(deadline ? { hours: deadline.getHours(), minutes: deadline.getMinutes() } : undefined)

  // Add this effect to update the time when the date changes
  useEffect(() => {
    if (deadline && selectedTime) {
      const newDate = new Date(deadline)
      newDate.setHours(selectedTime.hours, selectedTime.minutes)

      // Only update if the new date is not in the past
      if (!isBefore(newDate, new Date())) {
        setDeadline(newDate)
        onUpdate({ submissionDeadline: newDate.toISOString() })
      }
    }
  }, [selectedTime])

  // Add this function to handle time changes
  const handleTimeChange = (hours: number, minutes: number) => {
    if (!deadline) return

    const newDate = new Date(deadline)
    newDate.setHours(hours, minutes)

    // Check if the new date is in the past
    if (isBefore(newDate, new Date())) {
      setDeadlineError("Deadline cannot be in the past")
      return
    }

    setDeadlineError(null)
    setSelectedTime({ hours, minutes })
    setDeadline(newDate)
    onUpdate({ submissionDeadline: newDate.toISOString() })

    // Send direct request to update the deadline
    fetch("/api/form/build", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        formId: form.id,
        submissionDeadline: newDate.toISOString(),
        // Include minimal data to avoid overwriting other form data
        data: {
          title: form.title,
          description: form.description,
        },
      }),
    }).catch((error) => {
      console.error("Error updating submission deadline:", error)
    })
  }

  // Format the last saved date with timezone
  const formatLastSaved = (dateString: string) => {
    if (!dateString) return ""

    const date = new Date(dateString)
    const formattedDate = date.toLocaleString()
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone

    return `${formattedDate} (${timezone})`
  }

  // Check if form is archived
  const isArchived = form.status === "archived"
  const isClosed = form.status === "closed"
  const isPublished = form.status === "published"

  // Declare hasAnySettings variable
  const hasAnySettings = canViewUrl || canViewStatus || canViewResponses || canViewSharedUsers || canManageStatus

  if (!hasAnySettings) {
    return (
      <div className="text-center py-8 text-muted-foreground">No general settings are available for you to view.</div>
    )
  }

  return (
    <div className="space-y-6">
      {isArchived && (
        <Alert
          variant="destructive"
          className="bg-red-50 border-red-200 text-red-800 dark:bg-red-900/20 dark:border-red-800 dark:text-red-200"
        >
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Form is archived</AlertTitle>
          <AlertDescription>
            {canManageStatus
              ? "This form is archived and cannot be edited. Use the unarchive option below to make changes."
              : "This form is archived and cannot be edited. Contact a form administrator to unarchive it."}
          </AlertDescription>
        </Alert>
      )}

      <Card className="p-6">
        <h3 className="text-lg font-medium text-[#044507] mb-4">Form Information</h3>

        <div className="space-y-4">
          {canViewUrl && (
            <div>
              <Label htmlFor="form-url">Form URL</Label>
              <div className="flex mt-1">
                <div className="relative flex-grow">
                  <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                    <Link className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <Input
                    id="form-url"
                    value={form.url || "URL will be generated when published"}
                    readOnly
                    className="pl-10 pr-20 bg-muted"
                  />
                  <div className="absolute inset-y-0 right-0 flex items-center">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={copyToClipboard}
                      disabled={!form.url}
                      className="h-full px-3 text-muted-foreground hover:text-foreground"
                    >
                      {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    </Button>
                  </div>
                </div>
                {form.url && (
                  <Button variant="outline" className="ml-2" onClick={() => window.open(form.url, "_blank")}>
                    <ExternalLink className="h-4 w-4 mr-1" />
                    Open
                  </Button>
                )}
              </div>
            </div>
          )}

          {canViewStatus && (
            <div>
              <Label>Form Status</Label>
              <div className="flex items-center mt-1">
                <Badge
                  variant={
                    form.status === "published"
                      ? "default"
                      : form.status === "archived"
                        ? "destructive"
                        : form.status === "closed"
                          ? "secondary"
                          : "outline"
                  }
                  className={
                    form.status === "published"
                      ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-100 hover:bg-green-100 dark:hover:bg-green-900"
                      : form.status === "archived"
                        ? "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-100 hover:bg-red-100 dark:hover:bg-red-900"
                        : form.status === "closed"
                          ? "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-800"
                          : "bg-amber-50 text-amber-800 dark:bg-amber-900 dark:text-amber-100 border-amber-200 dark:border-amber-800"
                  }
                >
                  {form.status === "published" ? (
                    <div className="flex items-center">
                      <CheckCircle2 className="h-3 w-3 mr-1" />
                      Published
                    </div>
                  ) : form.status === "archived" ? (
                    <div className="flex items-center">
                      <Archive className="h-3 w-3 mr-1" />
                      Archived
                    </div>
                  ) : form.status === "closed" ? (
                    <div className="flex items-center">
                      <Lock className="h-3 w-3 mr-1" />
                      Closed
                    </div>
                  ) : (
                    <div className="flex items-center">
                      <Clock className="h-3 w-3 mr-1" />
                      Draft
                    </div>
                  )}
                </Badge>
                {form.lastSaved && (
                  <span className="text-xs text-muted-foreground ml-2">
                    Last saved: {formatLastSaved(form.lastSaved)}
                  </span>
                )}
              </div>
            </div>
          )}

          {canViewResponses && (
            <div>
              <div className="flex justify-between items-center">
                <Label>Responses</Label>
                <Button variant="outline" size="sm" className="flex items-center">
                  <BarChart3 className="h-4 w-4 mr-1" />
                  View All
                </Button>
              </div>
              <div className="mt-1 p-4 bg-muted rounded-md border border-border flex items-center justify-between">
                <div>
                  <span className="text-2xl font-bold text-foreground">{responseCount}</span>
                  <span className="text-sm text-muted-foreground ml-2">total responses</span>
                </div>
                <div className="text-sm text-muted-foreground">No responses yet</div>
              </div>
            </div>
          )}

          {/* Submission Deadline */}
          <div className="pt-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <Calendar className="h-4 w-4 mr-2 text-muted-foreground" />
                <Label htmlFor="deadline-toggle" className="cursor-pointer">
                  Submission Deadline
                </Label>
              </div>
              <Switch
                id="deadline-toggle"
                checked={hasDeadline}
                onCheckedChange={toggleDeadline}
                disabled={isArchived}
              />
            </div>

            {hasDeadline && (
              <div className="mt-2 pl-6 space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label htmlFor="deadline-date">Date</Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          id="deadline-date"
                          variant="outline"
                          className={cn(
                            "w-full justify-start text-left font-normal h-10",
                            !deadline && "text-muted-foreground",
                          )}
                          disabled={isArchived}
                        >
                          <Calendar className="mr-2 h-4 w-4" />
                          {deadline ? format(deadline, "PPP") : "Pick a date"}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <CalendarComponent
                          mode="single"
                          selected={deadline}
                          onSelect={updateDeadline}
                          disabled={(date) => isBefore(date, new Date())}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                  </div>

                  <div>
                    <Label htmlFor="deadline-time">Time</Label>
                    <div className="flex h-10">
                      <TimePickerDemo
                        setTime={handleTimeChange}
                        disabled={isArchived || !deadline}
                        value={selectedTime}
                      />
                    </div>
                  </div>
                </div>

                {deadlineError && (
                  <Alert variant="destructive" className="py-2">
                    <AlertDescription>{deadlineError}</AlertDescription>
                  </Alert>
                )}

                <p className="text-xs text-muted-foreground">
                  After this date and time, the form will automatically close and no longer accept responses.
                  {userTimeZone && (
                    <span className="block mt-1">All times shown in your local timezone ({userTimeZone}).</span>
                  )}
                </p>
              </div>
            )}
          </div>

          {/* Max Responses */}
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <Hash className="h-4 w-4 mr-2 text-muted-foreground" />
                <Label htmlFor="max-responses-toggle" className="cursor-pointer">
                  Maximum Responses
                </Label>
              </div>
              <Switch
                id="max-responses-toggle"
                checked={hasMaxResponses}
                onCheckedChange={toggleMaxResponses}
                disabled={isArchived}
              />
            </div>

            {hasMaxResponses && (
              <div className="mt-2 pl-6">
                <Input
                  type="number"
                  min="1"
                  value={maxResponses}
                  onChange={(e) => updateMaxResponses(Number.parseInt(e.target.value) || 100)}
                  className="w-full"
                  disabled={isArchived}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  After reaching this number of responses, the form will automatically close.
                </p>
              </div>
            )}
          </div>
        </div>
      </Card>

      {/* Form Status Management */}
      {canManageStatus && (
        <Card className="p-6">
          <h3 className="text-lg font-medium mb-4">Form Status Management</h3>

          {/* Status Management Sections */}
          {!isArchived && (
            <div className="space-y-6">
              {/* Publish/Unpublish Section */}
              {(form.status === "draft" || form.status === "published") && (
                <div className="flex items-start space-x-4">
                  <div
                    className={`p-2 rounded-md ${form.status === "draft" ? "bg-green-50 dark:bg-green-900/20" : "bg-amber-50 dark:bg-amber-900/20"}`}
                  >
                    {form.status === "draft" ? (
                      <CheckCircle2 className="h-5 w-5 text-green-600 dark:text-green-400" />
                    ) : (
                      <Clock className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                    )}
                  </div>
                  <div className="flex-1">
                    <h4 className="font-medium">{form.status === "draft" ? "Publish Form" : "Unpublish Form"}</h4>
                    <p className="text-sm text-muted-foreground mb-4">
                      {form.status === "draft"
                        ? "Publishing your form will make it available to respondents. You can continue to edit it after publishing."
                        : "Unpublishing your form will make it unavailable to respondents. You can republish it at any time."}
                    </p>
                    <Button
                      onClick={() => handleStatusChange(form.status === "draft" ? "published" : "draft")}
                      variant={form.status === "draft" ? "default" : "outline"}
                      className={form.status === "draft" ? "bg-green-600 hover:bg-green-700 text-white" : ""}
                    >
                      {form.status === "draft" ? (
                        <>
                          <CheckCircle2 className="h-4 w-4 mr-2" />
                          Publish Form
                        </>
                      ) : (
                        <>
                          <Clock className="h-4 w-4 mr-2" />
                          Unpublish Form
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              )}

              <Separator />

              {/* Close/Reopen Form Section */}
              <div className="flex items-start space-x-4">
                <div
                  className={`p-2 rounded-md ${!isClosed ? "bg-amber-50 dark:bg-amber-900/20" : "bg-green-50 dark:bg-green-900/20"}`}
                >
                  {!isClosed ? (
                    <Lock className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                  ) : (
                    <CheckCircle2 className="h-5 w-5 text-green-600 dark:text-green-400" />
                  )}
                </div>
                <div className="flex-1">
                  <h4 className="font-medium">{!isClosed ? "Close Form" : "Reopen Form"}</h4>
                  <p className="text-sm text-muted-foreground mb-4">
                    {!isClosed
                      ? "Closing your form will prevent new submissions, but you can still view existing responses and edit the form."
                      : "Your form is currently closed and not accepting new submissions. Reopening will allow new responses."}
                  </p>
                  <Button
                    onClick={() => handleStatusChange(isClosed ? (isPublished ? "published" : "draft") : "closed")}
                    variant="outline"
                    className={
                      !isClosed
                        ? "border-amber-300 bg-amber-100 hover:bg-amber-200 text-amber-800 dark:border-amber-700 dark:bg-amber-800/50 dark:text-amber-300 dark:hover:bg-amber-800"
                        : "border-green-300 bg-green-100 hover:bg-green-200 text-green-800 dark:border-green-700 dark:bg-green-800/50 dark:text-green-300 dark:hover:bg-green-800"
                    }
                  >
                    {!isClosed ? (
                      <>
                        <Lock className="h-4 w-4 mr-2" />
                        Close Form
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-4 w-4 mr-2" />
                        Reopen Form
                      </>
                    )}
                  </Button>
                </div>
              </div>

              <Separator />

              {/* Archive Form Section */}
              <div className="flex items-start space-x-4">
                <div className="p-2 bg-red-100 dark:bg-red-800/50 rounded-md">
                  <Archive className="h-5 w-5 text-red-600 dark:text-red-400" />
                </div>
                <div className="flex-1">
                  <h4 className="font-medium text-red-800 dark:text-red-300">Danger Zone</h4>
                  <p className="text-sm text-red-700 dark:text-red-400 mb-4">
                    Archiving your form will prevent any further edits or submissions. This is a significant action but
                    can be reversed.
                  </p>
                  <Button
                    onClick={() => handleStatusChange("archived")}
                    variant="destructive"
                    className="bg-red-600 hover:bg-red-700 text-white"
                  >
                    <Archive className="h-4 w-4 mr-2" />
                    Archive Form
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Unarchive Form Section - Only show if form is archived */}
          {isArchived && (
            <div className="flex items-start space-x-4">
              <div className="p-2 bg-green-100 dark:bg-green-800/50 rounded-md">
                <CheckCircle2 className="h-5 w-5 text-green-600 dark:text-green-400" />
              </div>
              <div className="flex-1">
                <h4 className="font-medium text-green-800 dark:text-green-300">Unarchive Form</h4>
                <p className="text-sm text-green-700 dark:text-green-400 mb-4">
                  Your form is currently archived. Unarchiving will restore it to draft status and allow you to edit it
                  again.
                </p>
                <Button
                  onClick={() => handleStatusChange("draft")}
                  variant="outline"
                  className="border-green-300 bg-green-100 hover:bg-green-200 text-green-800 dark:border-green-700 dark:bg-green-800/50 dark:text-green-300 dark:hover:bg-green-800"
                >
                  <CheckCircle2 className="h-4 w-4 mr-2" />
                  Unarchive Form
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}

      {canViewSharedUsers && (
        <Card className="p-6">
          <div className="flex justify-between items-center mb-4">
            <div className="flex items-center">
              <Users className="h-5 w-5 mr-2 text-[#044507]" />
              <h3 className="text-lg font-medium">Shared Users</h3>
            </div>
            <Button variant="outline" size="sm" className="flex items-center" disabled={isArchived}>
              <UserPlus className="h-4 w-4 mr-1" />
              Invite User
            </Button>
          </div>

          <div className="space-y-3">
            {form.sharedUsers?.map((user, index) => (
              <div key={index} className="flex items-center justify-between p-3 border border-border rounded-md">
                <div>
                  <div className="font-medium">{user.user.name}</div>
                  <div className="text-sm text-muted-foreground">{user.user.email}</div>
                </div>
                <div className="flex items-center space-x-2">
                  <Badge variant="outline" className="capitalize">
                    {user.permissions.includes("form.edit") ? "Editor" : "Viewer"}
                  </Badge>
                  <Button variant="ghost" size="sm" disabled={isArchived}>
                    Edit
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  )
}

