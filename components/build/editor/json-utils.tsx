"use client"

import { useState, useEffect } from "react"
import { ChevronRight, ChevronDown, Check, Tag, Key, Database } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"

interface JsonSelectorProps {
  data: any
  onSelectArrayPath: (path: string) => void
  onSelectLabelField: (field: string) => void
  onSelectValueField: (field: string) => void
  selectedArrayPath?: string
  selectedLabelField?: string
  selectedValueField?: string
}

export function JsonSelector({
  data,
  onSelectArrayPath,
  onSelectLabelField,
  onSelectValueField,
  selectedArrayPath,
  selectedLabelField,
  selectedValueField,
}: JsonSelectorProps) {
  const [activeTab, setActiveTab] = useState<string>(selectedArrayPath ? "fields" : "array")
  const [arrayData, setArrayData] = useState<any[]>([])
  const [expandedPaths, setExpandedPaths] = useState<Record<string, boolean>>({})

  useEffect(() => {
    if (selectedArrayPath) {
      const pathParts = selectedArrayPath.split(".")
      let currentData = data
      let currentPath = ""

      // Expand all parent paths
      for (const part of pathParts) {
        currentPath = currentPath ? `${currentPath}.${part}` : part
        setExpandedPaths((prev) => ({ ...prev, [currentPath]: true }))

        if (currentData && typeof currentData === "object") {
          currentData = currentData[part]
        }
      }

      // Set array data if we have a valid array
      if (Array.isArray(currentData)) {
        setArrayData(currentData)
        setActiveTab("fields")
      }
    }
  }, [data, selectedArrayPath])

  const togglePath = (path: string) => {
    setExpandedPaths((prev) => ({
      ...prev,
      [path]: !prev[path],
    }))
  }

  const handleSelectArrayPath = (path: string, value: any) => {
    if (Array.isArray(value) && value.length > 0) {
      onSelectArrayPath(path)
      setArrayData(value)
      // Automatically switch to the fields tab
      setActiveTab("fields")
    }
  }

  const renderJsonTree = (obj: any, path = "", level = 0) => {
    if (!obj || typeof obj !== "object") return null

    return Object.entries(obj).map(([key, value]) => {
      const currentPath = path ? `${path}.${key}` : key
      const isArray = Array.isArray(value)
      const isObject = value && typeof value === "object" && !isArray
      const hasChildren = isArray || isObject
      const isExpanded = expandedPaths[currentPath] || false
      const isSelected = currentPath === selectedArrayPath

      // Only show arrays or objects
      if (!hasChildren) return null

      return (
        <div key={currentPath} className="ml-4">
          <div
            className={`flex items-center py-1 px-2 rounded-md cursor-pointer hover:bg-muted/50 ${
              isSelected ? "bg-primary/10 text-primary font-medium" : ""
            }`}
            onClick={() => togglePath(currentPath)}
          >
            {hasChildren && (
              <span className="mr-1">
                {isExpanded ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
              </span>
            )}
            <span className="text-sm truncate">{key}</span>
            {isArray && (
              <Badge variant="outline" className="ml-2 text-xs">
                Array [{value.length}]
              </Badge>
            )}
            {isObject && !isArray && (
              <Badge variant="outline" className="ml-2 text-xs">
                Object
              </Badge>
            )}
            {isArray && value.length > 0 && (
              <Button
                variant="ghost"
                size="sm"
                className="ml-auto h-6 text-xs"
                onClick={(e) => {
                  e.stopPropagation()
                  handleSelectArrayPath(currentPath, value)
                }}
              >
                {isSelected ? <Check className="h-3.5 w-3.5 mr-1" /> : <Database className="h-3.5 w-3.5 mr-1" />}
                {isSelected ? "Selected" : "Use"}
              </Button>
            )}
          </div>
          {isExpanded && hasChildren && (
            <div className="border-l border-border pl-2 ml-1.5 mt-1">
              {isObject && renderJsonTree(value, currentPath, level + 1)}
            </div>
          )}
        </div>
      )
    })
  }

  const renderFieldSelector = () => {
    if (!arrayData.length) return null

    // Get the first item to extract fields
    const firstItem = arrayData[0]
    if (!firstItem || typeof firstItem !== "object") return null

    const fields = Object.keys(firstItem)

    return (
      <div className="space-y-4">
        <div className="text-sm font-medium mb-2">Select fields to use for options:</div>
        <ScrollArea className="h-[200px] pr-4">
          <div className="space-y-3">
            {fields.map((field) => {
              // Get example value from the first item
              const exampleValue = firstItem[field]
              const isLabelSelected = field === selectedLabelField
              const isValueSelected = field === selectedValueField

              return (
                <Card key={field} className="overflow-hidden border-border">
                  <CardContent className="p-3">
                    <div className="space-y-2">
                      <div className="flex flex-col space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium truncate max-w-[180px]">{field}</span>
                        </div>
                        <div className="text-xs text-muted-foreground truncate max-w-[220px]">
                          Example: {String(exampleValue || "")}
                        </div>
                      </div>

                      <div className="flex gap-2 mt-2">
                        <Button
                          size="sm"
                          variant={isLabelSelected ? "default" : "outline"}
                          className="flex-1 h-7 text-xs"
                          onClick={() => onSelectLabelField(field)}
                        >
                          {isLabelSelected && <Check className="h-3 w-3 mr-1" />}
                          <Tag className="h-3 w-3 mr-1" />
                          Label
                        </Button>
                        <Button
                          size="sm"
                          variant={isValueSelected ? "default" : "outline"}
                          className="flex-1 h-7 text-xs"
                          onClick={() => onSelectValueField(field)}
                        >
                          {isValueSelected && <Check className="h-3 w-3 mr-1" />}
                          <Key className="h-3 w-3 mr-1" />
                          Value
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </ScrollArea>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="array" disabled={!data}>
            1. Select Array
          </TabsTrigger>
          <TabsTrigger value="fields" disabled={!arrayData.length}>
            2. Select Fields
          </TabsTrigger>
        </TabsList>

        <TabsContent value="array" className="space-y-4 pt-2">
          <div className="text-sm text-muted-foreground">
            Select the array from the API response that contains your options:
          </div>
          <ScrollArea className="h-[250px] pr-4">
            <div className="space-y-1">{renderJsonTree(data)}</div>
          </ScrollArea>
        </TabsContent>

        <TabsContent value="fields" className="space-y-4 pt-2">
          {renderFieldSelector()}
        </TabsContent>
      </Tabs>
    </div>
  )
}

