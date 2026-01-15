"use client"

import React, { useState, useMemo } from "react"
import type { DashboardComponent, DashboardConfig } from "@/types/dashboard-config"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import * as LucideIcons from "lucide-react"
import { cn } from "@/lib/utils"
import { Skeleton } from "@/components/ui/skeleton"
import { Alert, AlertDescription } from "@/components/ui/alert"

// Helper to get icon component by name
const getIconByName = (name: string, defaultIcon: React.ElementType = LucideIcons.BarChart3) => {
  const IconComponent = (LucideIcons as any)[name] || defaultIcon
  return <IconComponent className="h-5 w-5" />
}

interface FormResponse {
  id: string
  [key: string]: any
}

// Enhanced data processing with comprehensive calculations
const processFormData = (formData: any) => {
  try {
    if (!formData?.pages?.[0]?.sections) {
      return {
        responses: [],
        fieldStats: [],
        totalResponses: 0,
        totalFields: 0,
        uniqueFields: 0,
        avgFieldsPerResponse: 0,
        mostActiveParticipantId: "",
        mostPopularFieldValue: "",
        emailDomainCount: 0,
        fieldAnalysis: new Map(),
        responsePatterns: [],
        rawResponses: [], // Add raw response data for tables
      }
    }

    const responsesMap = new Map<string, any>()
    const fieldAnswerCounts = new Map<string, Map<string, number>>()
    const fieldUniqueValues = new Map<string, Set<string>>()
    const fieldAnalysis = new Map<string, any>()
    const rawResponses: any[] = []

    // Process all responses and build comprehensive data structure
    formData.pages.forEach((page: any) => {
      page.sections?.forEach((section: any) => {
        if (!section.fields) return

        Object.entries(section.fields).forEach(([fieldKey, fieldData]: [string, any]) => {
          const answers = fieldData.answers || []
          const question = fieldData.question || fieldKey
          const fieldType = fieldData.type || "text"

          if (!fieldAnswerCounts.has(fieldKey)) {
            fieldAnswerCounts.set(fieldKey, new Map())
          }
          if (!fieldUniqueValues.has(fieldKey)) {
            fieldUniqueValues.set(fieldKey, new Set())
          }

          const currentFieldAnswerCounts = fieldAnswerCounts.get(fieldKey)!
          const currentFieldUniqueValues = fieldUniqueValues.get(fieldKey)!

          // Store field metadata
          fieldAnalysis.set(fieldKey, {
            question,
            type: fieldType,
            pageKey: page.key,
            sectionKey: section.key,
            totalAnswers: answers.length,
          })

          answers.forEach((answerEntry: any) => {
            const responseId = answerEntry.responseId
            const answerValue = String(answerEntry.answer || "")
            const instanceKey = answerEntry.instance || "1"

            // Build response map
            if (!responsesMap.has(responseId)) {
              responsesMap.set(responseId, {
                id: responseId,
                submittedAt: new Date().toISOString(), // You might want to get this from actual data
              })
            }
            const response = responsesMap.get(responseId)!

            // Store field data
            if (!response[fieldKey]) response[fieldKey] = []
            response[fieldKey].push({
              value: answerValue,
              instance: instanceKey,
              question: question,
              type: fieldType,
            })

            // Count answers
            if (answerValue) {
              currentFieldAnswerCounts.set(answerValue, (currentFieldAnswerCounts.get(answerValue) || 0) + 1)
              currentFieldUniqueValues.add(answerValue)
            }
          })
        })
      })
    })

    // Convert to arrays and calculate stats
    const responseArray = Array.from(responsesMap.values())

    // Create raw responses for table display
    responseArray.forEach((response) => {
      const rawResponse: any = {
        id: response.id,
        submittedAt: response.submittedAt,
      }

      // Flatten field data for table display
      Object.entries(response).forEach(([key, value]) => {
        if (key !== "id" && key !== "submittedAt" && Array.isArray(value)) {
          // Get the first value for simple display, or join multiple values
          const fieldValues = value.map((v: any) => v.value).filter(Boolean)
          rawResponse[key] = fieldValues.length > 0 ? fieldValues.join(", ") : ""
          rawResponse[`${key}_question`] = value[0]?.question || key
          rawResponse[`${key}_type`] = value[0]?.type || "text"
        }
      })

      rawResponses.push(rawResponse)
    })

    const fieldStats = Array.from(fieldAnswerCounts.entries()).map(([fieldKey, answerCounts]) => {
      const stats = Array.from(answerCounts.entries())
        .map(([value, count]) => ({ value, count }))
        .sort((a, b) => b.count - a.count)

      const fieldInfo = fieldAnalysis.get(fieldKey)
      return {
        field: fieldKey,
        stats,
        question: fieldInfo?.question || fieldKey,
        type: fieldInfo?.type || "text",
        totalAnswers: fieldInfo?.totalAnswers || 0,
      }
    })

    const totalResponses = responseArray.length
    let totalAnswerEntries = 0
    responseArray.forEach((resp) => {
      Object.values(resp).forEach((val) => {
        if (Array.isArray(val)) totalAnswerEntries += val.length
      })
    })

    const uniqueFieldsWithOptions = fieldStats.length
    const avgFieldsPerResponse = totalResponses > 0 ? totalAnswerEntries / totalResponses : 0

    const mostActiveParticipantId =
      responseArray.length > 0
        ? responseArray.reduce((max, r) => {
            const countFields = (obj: any) =>
              Object.values(obj).reduce((sum, val) => (Array.isArray(val) ? sum + val.length : sum), 0)
            return countFields(r) > countFields(max) ? r : max
          }).id
        : ""

    const mostPopularFieldValue =
      fieldStats.length > 0 && fieldStats[0].stats.length > 0 ? fieldStats[0].stats[0].value : ""

    // Enhanced email domain analysis
    const emailDomainSet = new Set<string>()
    const emailFields = Array.from(fieldAnalysis.entries())
      .filter(([_, info]) => info.question.toLowerCase().includes("email") || info.type === "email")
      .map(([key, _]) => key)

    responseArray.forEach((r) => {
      emailFields.forEach((emailFieldKey) => {
        if (r[emailFieldKey]) {
          r[emailFieldKey].forEach((emailData: any) => {
            const email = emailData.value
            if (email && email.includes("@")) {
              const domain = email.split("@")[1]
              if (domain) emailDomainSet.add(domain.toLowerCase())
            }
          })
        }
      })
    })

    return {
      responses: responseArray,
      rawResponses, // Add this for table display
      fieldStats,
      totalResponses,
      totalFields: totalAnswerEntries,
      uniqueFields: uniqueFieldsWithOptions,
      avgFieldsPerResponse,
      mostActiveParticipantId,
      mostPopularFieldValue,
      emailDomainCount: emailDomainSet.size,
      fieldAnalysis,
      responsePatterns: [],
    }
  } catch (error) {
    console.error("Error processing form data:", error)
    return {
      responses: [],
      rawResponses: [],
      fieldStats: [],
      totalResponses: 0,
      totalFields: 0,
      uniqueFields: 0,
      avgFieldsPerResponse: 0,
      mostActiveParticipantId: "",
      mostPopularFieldValue: "",
      emailDomainCount: 0,
      fieldAnalysis: new Map(),
      responsePatterns: [],
    }
  }
}

// Enhanced StatCard component
const StatCard = ({ component, data }: { component: DashboardComponent; data: any }) => {
  const value = data[component.dataSource || ""] ?? 0
  const format = component.props?.format || "number"

  let formattedValue: string
  switch (format) {
    case "decimal":
      formattedValue = Number(value).toFixed(1)
      break
    case "percentage":
      formattedValue = `${Number(value).toFixed(1)}%`
      break
    default:
      formattedValue = value.toLocaleString()
  }

  const Icon = component.icon ? (
    getIconByName(component.icon, LucideIcons.TrendingUp)
  ) : (
    <LucideIcons.TrendingUp className="h-5 w-5" />
  )

  return (
    <Card className="shadow-lg border-0 transition-all duration-300 hover:shadow-xl hover:-translate-y-1 bg-card">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{component.title}</CardTitle>
        <div className="p-2 bg-primary/10 rounded-lg text-primary">{Icon}</div>
      </CardHeader>
      <CardContent>
        <div className="text-3xl font-bold text-foreground mb-1">{formattedValue}</div>
        {component.props?.subtitle && <p className="text-xs text-muted-foreground">{component.props.subtitle}</p>}
      </CardContent>
      {component.props?.change && (
        <CardFooter className="text-xs pt-2 pb-4">
          <span
            className={cn(
              "font-medium",
              component.props.change.startsWith("+")
                ? "text-green-600 dark:text-green-400"
                : "text-red-600 dark:text-red-400",
            )}
          >
            {component.props.change}
          </span>
          <span className="text-muted-foreground ml-1">trend</span>
        </CardFooter>
      )}
    </Card>
  )
}

// New InsightCard component
const InsightCard = ({ component, data }: { component: DashboardComponent; data: any }) => {
  const colorClasses = {
    blue: "border-blue-200 bg-blue-50 dark:bg-blue-950/20 dark:border-blue-800",
    green: "border-green-200 bg-green-50 dark:bg-green-950/20 dark:border-green-800",
    yellow: "border-yellow-200 bg-yellow-50 dark:bg-yellow-950/20 dark:border-yellow-800",
    red: "border-red-200 bg-red-50 dark:bg-red-950/20 dark:border-red-800",
    purple: "border-purple-200 bg-purple-50 dark:bg-purple-950/20 dark:border-purple-800",
  }

  const color = component.props?.color || "blue"
  const Icon = component.icon ? (
    getIconByName(component.icon, LucideIcons.Lightbulb)
  ) : (
    <LucideIcons.Lightbulb className="h-5 w-5" />
  )

  return (
    <Card className={cn("shadow-lg border-2", colorClasses[color])}>
      <CardHeader className="pb-3">
        <div className="flex items-center space-x-2">
          <div className={cn("p-2 rounded-lg", `text-${color}-600`)}>{Icon}</div>
          <CardTitle className="text-lg">{component.title}</CardTitle>
        </div>
        {component.description && <CardDescription>{component.description}</CardDescription>}
      </CardHeader>
      <CardContent>
        <ul className="space-y-2">
          {component.props?.insights?.map((insight: string, index: number) => (
            <li key={index} className="flex items-start space-x-2">
              <LucideIcons.ArrowRight className="h-4 w-4 mt-0.5 text-muted-foreground flex-shrink-0" />
              <span className="text-sm">{insight}</span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}

// New FieldAnalysis component
const FieldAnalysis = ({ component, data }: { component: DashboardComponent; data: any }) => {
  const { fieldKey, fieldName, fieldType, analysisType } = component.props || {}
  const fieldData = data.fieldStats?.find((f: any) => f.field === fieldKey)

  if (!fieldData) {
    return (
      <Card className="shadow-lg border-0 bg-card">
        <CardHeader>
          <CardTitle>{component.title}</CardTitle>
        </CardHeader>
        <CardContent>
          <Alert>
            <LucideIcons.AlertCircle className="h-4 w-4" />
            <AlertDescription>No data available for field: {fieldName}</AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="shadow-lg border-0 bg-card">
      <CardHeader>
        <CardTitle>{component.title}</CardTitle>
        {component.description && <CardDescription>{component.description}</CardDescription>}
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <span className="text-sm font-medium">Field Type:</span>
            <Badge variant="outline">{fieldType}</Badge>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-sm font-medium">Total Responses:</span>
            <span className="font-semibold">{fieldData.totalAnswers}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-sm font-medium">Unique Values:</span>
            <span className="font-semibold">{fieldData.stats.length}</span>
          </div>

          {analysisType === "distribution" && (
            <div className="space-y-2">
              <h4 className="text-sm font-medium">Top Responses:</h4>
              <div className="space-y-1">
                {fieldData.stats.slice(0, 5).map((stat: any, index: number) => (
                  <div key={index} className="flex justify-between items-center text-sm">
                    <span className="truncate flex-1 mr-2">{stat.value}</span>
                    <div className="flex items-center space-x-2">
                      <div className="w-16 bg-muted rounded-full h-2">
                        <div
                          className="bg-primary h-2 rounded-full"
                          style={{ width: `${(stat.count / fieldData.totalAnswers) * 100}%` }}
                        />
                      </div>
                      <span className="font-medium w-8 text-right">{stat.count}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

// Enhanced Chart component with better data handling
const Chart = ({ component, data }: { component: DashboardComponent; data: any }) => {
  const {
    type = "bar",
    xKey = "value",
    yKey = "count",
    field,
    title: chartTitle,
    description: chartDescription,
  } = component.props || {}

  const chartData = useMemo(() => {
    if (field) {
      const fieldData = data.fieldStats?.find((f: any) => f.field === field)
      return fieldData?.stats || []
    }
    return data[component.dataSource || ""] || []
  }, [data, field, component.dataSource])

  const isEmpty = !chartData || chartData.length === 0
  const maxValue = isEmpty ? 0 : Math.max(0, ...chartData.map((item: any) => item[yKey] || 0))

  return (
    <Card className="shadow-lg border-0 bg-card overflow-hidden">
      <CardHeader>
        <CardTitle>
          {chartTitle || component.title || `${type.charAt(0).toUpperCase() + type.slice(1)} Chart`}
        </CardTitle>
        {(chartDescription || component.description) && (
          <CardDescription>{chartDescription || component.description}</CardDescription>
        )}
      </CardHeader>
      <CardContent>
        <div className="h-[350px] relative">
          {isEmpty ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <LucideIcons.PieChart className="h-16 w-16 text-muted-foreground/30 mb-4" />
              <p className="text-muted-foreground font-medium">No data available for this chart.</p>
              <p className="text-sm text-muted-foreground">Try adjusting data sources or filters.</p>
            </div>
          ) : (
            <>
              <div className="absolute inset-0 bg-grid-pattern opacity-[0.03] dark:opacity-[0.02]"></div>
              <div className="w-full h-full flex flex-col relative z-10">
                <div className="flex-1 w-full flex items-end justify-around space-x-2 px-4">
                  {/* Y-axis labels */}
                  <div className="absolute left-0 top-0 bottom-[20px] w-8 flex flex-col justify-between text-xs text-muted-foreground pr-1">
                    <span>{maxValue.toLocaleString()}</span>
                    <span>{Math.round(maxValue / 2).toLocaleString()}</span>
                    <span>0</span>
                  </div>
                  {/* Chart bars */}
                  <div className="flex-1 ml-8 flex items-end justify-around h-full pb-[20px]">
                    {chartData.slice(0, 10).map((item: any, index: number) => {
                      const value = item[yKey] || 0
                      const barHeight = maxValue > 0 ? (value / maxValue) * 100 : 0
                      return (
                        <div key={index} className="flex flex-col items-center group w-full max-w-[60px]">
                          <div className="relative w-full flex justify-center">
                            <div
                              className="w-3/4 sm:w-1/2 bg-gradient-to-t from-primary to-primary/70 rounded-t-md transition-all duration-300 ease-out hover:from-primary/90 hover:to-primary/60 group-hover:scale-y-105 origin-bottom"
                              style={{ height: `${barHeight}%` }}
                              title={`${item[xKey]}: ${value.toLocaleString()}`}
                            ></div>
                            <div className="absolute -top-5 left-1/2 transform -translate-x-1/2 text-xs font-medium text-foreground opacity-0 group-hover:opacity-100 transition-opacity duration-200 bg-popover px-1.5 py-0.5 rounded-sm shadow-md border">
                              {value.toLocaleString()}
                            </div>
                          </div>
                          <span
                            className="text-xs text-muted-foreground mt-1.5 max-w-full truncate text-center"
                            title={item[xKey]}
                          >
                            {String(item[xKey]).length > 8 ? `${String(item[xKey]).slice(0, 8)}...` : item[xKey]}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                </div>
                {/* X-axis line */}
                <div className="h-[1px] bg-border ml-8 mt-1"></div>
              </div>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

// Enhanced ExpandableTable component that actually shows response data
const ExpandableTable = ({ component, data }: { component: DashboardComponent; data: any }) => {
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set())

  // Use rawResponses for better table display
  const items = data.rawResponses || data[component.dataSource || ""] || []
  const configColumns = component.props?.columns || []

  // Auto-generate columns if not specified
  let columns = configColumns
  if (columns.length === 0 && items.length > 0) {
    // Auto-generate columns from first response
    const firstItem = items[0]
    columns = Object.keys(firstItem)
      .filter((key) => !key.endsWith("_question") && !key.endsWith("_type") && key !== "id")
      .slice(0, 5) // Limit to first 5 fields
      .map((key) => ({
        key,
        header: firstItem[`${key}_question`] || key.charAt(0).toUpperCase() + key.slice(1),
        render: firstItem[`${key}_type`] === "email" ? "email" : "text",
      }))

    // Always include ID column
    columns.unshift({
      key: "id",
      header: "Response ID",
      render: "shortId",
    })
  }

  const expandedContentConfig = component.props?.expandedContent

  const toggleRowExpansion = (id: string) => {
    const newExpanded = new Set(expandedRows)
    newExpanded.has(id) ? newExpanded.delete(id) : newExpanded.add(id)
    setExpandedRows(newExpanded)
  }

  const renderCellValue = (item: any, column: any) => {
    const value = item[column.key]

    switch (column.render) {
      case "badge":
        const values = typeof value === "string" ? value.split(", ") : Array.isArray(value) ? value : [value]
        return (
          <div className="flex flex-wrap gap-1">
            {values.slice(0, 3).map((v: string, i: number) => (
              <Badge key={i} variant="secondary" className="text-xs">
                {v}
              </Badge>
            ))}
            {values.length > 3 && (
              <Badge variant="outline" className="text-xs">
                +{values.length - 3}
              </Badge>
            )}
          </div>
        )
      case "shortId":
        return (
          <span className="font-mono text-xs text-muted-foreground bg-muted px-2 py-1 rounded">
            {String(value)?.slice(-8)}
          </span>
        )
      case "email":
        return <span className="text-sm font-medium text-blue-600 dark:text-blue-400">{value}</span>
      case "date":
        return <span className="text-sm text-muted-foreground">{new Date(value).toLocaleDateString()}</span>
      default:
        return <span className="text-sm">{value || "N/A"}</span>
    }
  }

  if (items.length === 0) {
    return (
      <Card className="shadow-lg border-0 bg-card">
        <CardHeader>
          <CardTitle>{component.title || "Responses"}</CardTitle>
          {component.description && <CardDescription>{component.description}</CardDescription>}
        </CardHeader>
        <CardContent className="flex flex-col items-center justify-center h-48 text-center">
          <LucideIcons.Inbox className="h-12 w-12 text-muted-foreground/50 mb-4" />
          <p className="text-muted-foreground">No responses available.</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="shadow-lg border-0 overflow-hidden bg-card">
      {component.title && (
        <CardHeader>
          <CardTitle>{component.title}</CardTitle>
          {component.description && <CardDescription>{component.description}</CardDescription>}
        </CardHeader>
      )}
      <CardContent className={cn(!component.title && "pt-6")}>
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50 hover:bg-muted/50">
                <TableHead className="w-12"></TableHead>
                {columns.map((column: any) => (
                  <TableHead key={column.key} className="font-semibold text-foreground">
                    {column.header}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.slice(0, component.props?.maxRows || 10).map((item: any) => (
                <React.Fragment key={item.id}>
                  <TableRow className="transition-colors hover:bg-muted/30 data-[state=selected]:bg-muted">
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => toggleRowExpansion(item.id)}
                        className="h-8 w-8 data-[state=open]:bg-muted"
                        data-state={expandedRows.has(item.id) ? "open" : "closed"}
                      >
                        <LucideIcons.ChevronDown
                          className={cn("h-4 w-4 transition-transform", expandedRows.has(item.id) && "rotate-180")}
                        />
                      </Button>
                    </TableCell>
                    {columns.map((column: any) => (
                      <TableCell key={`${item.id}-${column.key}`} className="py-3">
                        {renderCellValue(item, column)}
                      </TableCell>
                    ))}
                  </TableRow>
                  {expandedRows.has(item.id) && (
                    <TableRow className="bg-muted/20 hover:bg-muted/20">
                      <TableCell colSpan={columns.length + 1}>
                        <div className="p-4 space-y-2">
                          <h4 className="font-semibold text-sm text-foreground">All Response Data</h4>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {Object.entries(item)
                              .filter(([key]) => !key.endsWith("_question") && !key.endsWith("_type"))
                              .map(([key, value]) => (
                                <div key={key} className="space-y-1">
                                  <span className="text-xs font-medium text-muted-foreground">
                                    {item[`${key}_question`] || key}:
                                  </span>
                                  <p className="text-sm">{String(value) || "N/A"}</p>
                                </div>
                              ))}
                          </div>
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                </React.Fragment>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  )
}

// Enhanced CardList component
const CardList = ({ component, data }: { component: DashboardComponent; data: any }) => {
  const items = Array.isArray(data[component.dataSource || ""]) ? data[component.dataSource || ""] : []
  const { titleKey, subtitleKey, fields, showEmptyState } = component.props || {}

  if (items.length === 0 && showEmptyState) {
    return (
      <Card className="shadow-lg border-0 bg-card">
        <CardHeader>
          <CardTitle>{component.title || "Items"}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col items-center justify-center h-48 text-center">
          <LucideIcons.Inbox className="h-12 w-12 text-muted-foreground/50 mb-4" />
          <p className="text-muted-foreground">No items to display.</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className={cn(component.className || "grid gap-6", "auto-rows-fr")}>
      {items.map((item: any, idx: number) => (
        <Card
          key={item.id || idx}
          className="shadow-lg border-0 transition-all duration-300 hover:shadow-xl hover:-translate-y-1 bg-card"
        >
          <CardHeader className="pb-3">
            <CardTitle className="text-lg font-semibold text-foreground">
              {item[titleKey] || `Item ${idx + 1}`}
            </CardTitle>
            {subtitleKey && item[subtitleKey] && (
              <CardDescription className="text-sm">{item[subtitleKey]}</CardDescription>
            )}
          </CardHeader>
          <CardContent className="space-y-3">
            {fields?.map((field: any, fieldIdx: number) => {
              const fieldValue = item[field.dataKey] || []
              return (
                <div key={`${item.id || idx}-field-${fieldIdx}`} className={field.className || ""}>
                  {field.label && (
                    <h4 className="text-xs font-medium text-muted-foreground mb-1.5 flex justify-between items-center">
                      <span>{field.label}</span>
                      {field.countLabel && (
                        <Badge variant="outline" className="text-xs">
                          {Array.isArray(fieldValue) ? fieldValue.length : 0} {field.countLabel}
                        </Badge>
                      )}
                    </h4>
                  )}
                  {field.render === "badgeList" && (
                    <div className="flex flex-wrap gap-1.5">
                      {Array.isArray(fieldValue) &&
                        fieldValue.map((value: string, i: number) => (
                          <Badge key={`${item.id || idx}-badge-${i}`} variant="secondary" className="text-xs">
                            {value}
                          </Badge>
                        ))}
                      {Array.isArray(fieldValue) && fieldValue.length === 0 && (
                        <p className="text-xs text-muted-foreground">N/A</p>
                      )}
                    </div>
                  )}
                  {field.render === "count" && (
                    <div className="text-2xl font-bold text-primary">
                      {Array.isArray(fieldValue) ? fieldValue.length : 0}
                    </div>
                  )}
                  {field.render === "text" && (
                    <p className="text-sm">{Array.isArray(fieldValue) ? fieldValue.join(", ") : fieldValue}</p>
                  )}
                </div>
              )
            })}
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

// Component renderer with new components
const ComponentRenderer = ({ component, data }: { component: DashboardComponent; data: any }) => {
  switch (component.type) {
    case "statCard":
      return <StatCard component={component} data={data} />
    case "insightCard":
      return <InsightCard component={component} data={data} />
    case "fieldAnalysis":
      return <FieldAnalysis component={component} data={data} />
    case "expandableTable":
      return <ExpandableTable component={component} data={data} />
    case "cardList":
      return <CardList component={component} data={data} />
    case "chart":
      return <Chart component={component} data={data} />
    case "card":
      return (
        <Card className="shadow-lg border-0 bg-card">
          <CardHeader>
            <CardTitle className="text-xl font-semibold">{component.title}</CardTitle>
            {component.description && <CardDescription>{component.description}</CardDescription>}
          </CardHeader>
          <CardContent className="space-y-6">
            {component.children?.map((child: DashboardComponent) => (
              <ComponentRenderer key={child.id} component={child} data={data} />
            ))}
          </CardContent>
        </Card>
      )
    case "tabs":
      return (
        <Tabs defaultValue={component.props?.defaultValue || component.children?.[0]?.props?.value} className="w-full">
          <TabsList className="grid w-full grid-cols-2 md:grid-cols-3 lg:w-auto lg:grid-cols-none bg-muted p-1 rounded-lg mb-6">
            {component.children?.map((child: DashboardComponent) => (
              <TabsTrigger
                key={child.id}
                value={child.props?.value}
                className="data-[state=active]:bg-background data-[state=active]:shadow-sm data-[state=active]:text-primary font-medium py-2"
              >
                {child.title}
              </TabsTrigger>
            ))}
          </TabsList>
          {component.children?.map((child: DashboardComponent) => (
            <TabsContent key={child.id} value={child.props?.value} className="mt-0">
              <div className="space-y-6">
                {child.children?.map((grandChild: DashboardComponent) => (
                  <ComponentRenderer key={grandChild.id} component={grandChild} data={data} />
                ))}
              </div>
            </TabsContent>
          ))}
        </Tabs>
      )
    case "grid":
      return (
        <div className={cn(component.className || "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3", "gap-6")}>
          {component.children?.map((child: DashboardComponent) => (
            <div key={child.id} className={cn(child.props?.gridSpan && `md:col-span-${child.props.gridSpan}`)}>
              <ComponentRenderer component={child} data={data} />
            </div>
          ))}
        </div>
      )
    default:
      console.warn(`Unknown component type: ${component.type}`)
      return (
        <Card className="shadow-lg border-destructive bg-destructive/10">
          <CardHeader>
            <CardTitle className="text-destructive">Unsupported Component</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-destructive-foreground">The component type "{component.type}" is not recognized.</p>
          </CardContent>
        </Card>
      )
  }
}

// Main dashboard renderer component
export function DynamicDashboardRenderer({
  config,
  formData,
}: {
  config: DashboardConfig
  formData: any
}) {
  const [processedData, setProcessedData] = useState<any>(null)
  const [isLoadingData, setIsLoadingData] = useState(true)

  React.useEffect(() => {
    setIsLoadingData(true)
    if (formData) {
      const data = processFormData(formData)
      setProcessedData(data)
    }
    setIsLoadingData(false)
  }, [formData])

  if (isLoadingData || !processedData) {
    return (
      <div className="space-y-8 p-4 md:p-6 lg:p-8 bg-background rounded-lg shadow-inner">
        {/* Header Skeleton */}
        <div className="mb-8">
          <Skeleton className="h-12 w-3/4 mb-3" />
          <Skeleton className="h-5 w-1/2" />
        </div>
        {/* Components Skeleton */}
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <Skeleton className="h-36 rounded-xl" />
            <Skeleton className="h-36 rounded-xl" />
            <Skeleton className="h-36 rounded-xl lg:col-span-1 md:col-span-2 col-span-1" />
          </div>
          <Skeleton className="h-72 rounded-xl" />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Skeleton className="h-96 rounded-xl" />
            <Skeleton className="h-96 rounded-xl" />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-8 p-4 md:p-6 lg:p-8 bg-background rounded-lg shadow-inner">
      {/* Dashboard Header */}
      <div className="mb-8 text-center md:text-left">
        <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-foreground">{config.title}</h1>
        {config.description && (
          <p className="text-base md:text-lg text-muted-foreground mt-2 max-w-3xl mx-auto md:mx-0">
            {config.description}
          </p>
        )}
      </div>

      {/* Dashboard Content */}
      <div className="space-y-8">
        {config.layout.map((component: DashboardComponent) => (
          <div key={component.id} className="animate-in fade-in-0 zoom-in-95 duration-300 ease-out">
            <ComponentRenderer component={component} data={processedData} />
          </div>
        ))}
      </div>
    </div>
  )
}
