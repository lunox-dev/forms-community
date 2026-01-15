"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { EditorContent, useEditor } from "@tiptap/react"
import StarterKit from "@tiptap/starter-kit"
import Underline from "@tiptap/extension-underline"
import Link from "@tiptap/extension-link"
import { Button } from "@/components/ui/button"
import { Bold, Italic, UnderlineIcon, List, ListOrdered, LinkIcon } from "lucide-react"

interface RichTextEditorProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  theme?: any
}

export default function RichTextEditor({ value, onChange, placeholder, theme }: RichTextEditorProps) {
  const [isMounted, setIsMounted] = useState(false)
  const [linkUrl, setLinkUrl] = useState("")
  const [linkText, setLinkText] = useState("")
  const [showLinkInput, setShowLinkInput] = useState(false)

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        bulletList: true,
        orderedList: true,
      }),
      Underline,
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          class: "cursor-pointer text-primary hover:underline",
        },
      }),
    ],
    content: value,
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML())
    },
    editorProps: {
      attributes: {
        class: "prose prose-sm focus:outline-none max-w-none min-h-[150px] p-4",
        style: `background-color: ${theme?.card || "white"}; color: ${theme?.text || "black"}; border-radius: 0.375rem;`,
      },
    },
  })

  // Set isMounted to true after the component mounts
  useEffect(() => {
    setIsMounted(true)
  }, [])

  // Update editor content when value prop changes
  useEffect(() => {
    if (editor && value !== editor.getHTML()) {
      editor.commands.setContent(value)
    }
  }, [editor, value])

  if (!isMounted) {
    return <div>Loading editor...</div>
  }

  const addLink = () => {
    if (linkUrl) {
      // If text is selected, use that for the link
      if (editor?.state.selection.empty && linkText) {
        // If no text is selected but linkText is provided, insert new text with link
        editor?.chain().focus().insertContent(`<a href="${linkUrl}">${linkText}</a>`).run()
      } else {
        // Otherwise, apply link to selected text or update existing link
        editor?.chain().focus().extendMarkRange("link").setLink({ href: linkUrl }).run()
      }

      setLinkUrl("")
      setLinkText("")
      setShowLinkInput(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      addLink()
    }
  }

  return (
    <div
      className="border rounded-md overflow-hidden"
      style={{
        borderColor: theme?.border || "#e2e8f0",
        backgroundColor: theme?.card || "white",
        color: theme?.text || "black",
        maxWidth: "100%",
        position: "relative",
      }}
    >
      <div
        className="flex flex-wrap gap-1 p-1 border-b"
        style={{ borderColor: theme?.border || "#e2e8f0", backgroundColor: theme?.card || "white" }}
      >
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className={`p-1 h-8 w-8 ${editor?.isActive("bold") ? "bg-muted" : ""}`}
          onClick={() => editor?.chain().focus().toggleBold().run()}
        >
          <Bold className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className={`p-1 h-8 w-8 ${editor?.isActive("italic") ? "bg-muted" : ""}`}
          onClick={() => editor?.chain().focus().toggleItalic().run()}
        >
          <Italic className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className={`p-1 h-8 w-8 ${editor?.isActive("underline") ? "bg-muted" : ""}`}
          onClick={() => editor?.chain().focus().toggleUnderline().run()}
        >
          <UnderlineIcon className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className={`p-1 h-8 w-8 ${editor?.isActive("bulletList") ? "bg-muted" : ""}`}
          onClick={() => editor?.chain().focus().toggleBulletList().run()}
        >
          <List className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className={`p-1 h-8 w-8 ${editor?.isActive("orderedList") ? "bg-muted" : ""}`}
          onClick={() => editor?.chain().focus().toggleOrderedList().run()}
        >
          <ListOrdered className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className={`p-1 h-8 w-8 ${editor?.isActive("link") ? "bg-muted" : ""}`}
          onClick={() => {
            // If text is selected, pre-fill the link text
            if (editor && !editor.state.selection.empty) {
              const selectedText = editor.state.doc.textBetween(editor.state.selection.from, editor.state.selection.to)
              setLinkText(selectedText)
            }
            setShowLinkInput(!showLinkInput)
          }}
        >
          <LinkIcon className="h-4 w-4" />
        </Button>
      </div>

      {showLinkInput && (
        <div className="flex flex-col p-2 border-b" style={{ borderColor: theme?.border || "#e2e8f0" }}>
          <div className="flex items-center mb-2">
            <input
              type="text"
              value={linkText}
              onChange={(e) => setLinkText(e.target.value)}
              placeholder="Link text (optional)"
              className="flex-1 p-1 text-sm border rounded"
              style={{ borderColor: theme?.border || "#e2e8f0", color: theme?.text || "black" }}
            />
          </div>
          <div className="flex items-center">
            <input
              type="text"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Enter URL (https://...)"
              className="flex-1 p-1 text-sm border rounded"
              style={{ borderColor: theme?.border || "#e2e8f0", color: theme?.text || "black" }}
            />
            <Button type="button" size="sm" className="ml-2" onClick={addLink}>
              Add
            </Button>
          </div>
        </div>
      )}

      <EditorContent editor={editor} className="max-h-[300px] overflow-auto" />
    </div>
  )
}

