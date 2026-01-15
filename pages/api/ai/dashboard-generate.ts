import type { NextApiRequest, NextApiResponse } from "next"
import { generateObject } from "ai"
import { openai } from "@ai-sdk/openai"
import { z } from "zod"
import fetch from "node-fetch"
import prisma from "../../../lib/prisma"
import { getServerSession } from "next-auth/next"
import { authOptions } from "../auth/[...nextauth]"

// Simplified, flexible component schema
const dashboardComponentSchema: z.ZodType<any> = z.object({
  type: z.string(),
  id: z.string(),
  title: z.string().optional(),
  description: z.string().optional(),
  className: z.string().optional(),
  icon: z.string().optional(),
  dataSource: z.string().optional(),
  props: z.record(z.any()).optional(),
  children: z.array(z.lazy(() => dashboardComponentSchema)).optional(),
})

const dashboardConfigSchema = z.object({
  title: z.string(),
  description: z.string().optional(),
  layout: z.array(dashboardComponentSchema),
})

type DashboardConfig = z.infer<typeof dashboardConfigSchema>

// Helper function to extract form structure (not data)
function extractFormStructure(formData: any) {
  const structure = {
    pages: [],
    fieldTypes: new Set<string>(),
    totalFields: 0,
    hasRepeatableSections: false,
  }

  if (!formData?.pages) return structure

  formData.pages.forEach((page: any) => {
    const pageStructure = {
      key: page.key,
      title: page.title,
      sections: [],
    }

    if (page.sections) {
      page.sections.forEach((section: any) => {
        if (section.repeatable) {
          structure.hasRepeatableSections = true
        }

        const sectionStructure = {
          key: section.key,
          title: section.title,
          repeatable: section.repeatable,
          fields: [],
        }

        if (section.fields) {
          Object.entries(section.fields).forEach(([fieldKey, fieldData]: [string, any]) => {
            structure.totalFields++
            const fieldType = fieldData.type || "text"
            structure.fieldTypes.add(fieldType)

            sectionStructure.fields.push({
              key: fieldKey,
              question: fieldData.question,
              type: fieldType,
            })
          })
        }

        pageStructure.sections.push(sectionStructure)
      })
    }

    structure.pages.push(pageStructure)
  })

  return structure
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", ["POST"])
    return res.status(405).json({ error: { reason: "Method not allowed" } })
  }

  // Authenticate user
  const session = await getServerSession(req, res, authOptions)
  if (!session || !session.user?.id) {
    return res.status(401).json({ error: { reason: "Not authenticated" } })
  }
  const userId = session.user.id

  // Check AI balance
  const userRecord = await prisma.user.findUnique({
    where: { id: userId },
    select: { ai_balance: true },
  })
  const balance = userRecord?.ai_balance ?? 0
  if (balance < 1) {
    return res.status(403).json({ error: { reason: "Insufficient AI balance" } })
  }

  const { formId, prompt: userPrompt } = req.body as { formId?: string; prompt?: string }
  if (!formId || typeof formId !== "string") {
    return res.status(400).json({ error: { reason: "Missing or invalid formId in request" } })
  }

  // Check permission to access this form
  const permission = await prisma.formUser.findFirst({
    where: { formId, userId },
    select: { permissions: true },
  })
  if (!permission) {
    return res.status(403).json({ error: { reason: "Not authorized for this form" } })
  }

  try {
    const baseUrl = process.env.NEXT_PUBLIC_API_URL ?? `http://${req.headers.host}`

    // Fetch overall form responses to understand structure
    const resp = await fetch(`${baseUrl}/api/form/response`, {
      method: "POST",
      headers: { "Content-Type": "application/json", cookie: req.headers.cookie || "" },
      body: JSON.stringify({ formId, method: "overall" }),
    })
    if (!resp.ok) {
      const errBody = await resp.json()
      return res.status(400).json({ error: { reason: `Response API error: ${errBody.error || errBody}` } })
    }
    const { overall: formData } = await resp.json()

    // Extract form structure (not actual data)
    const formStructure = extractFormStructure(formData)

    // Simplified AI prompt
    const prompt = `
Create a dashboard configuration template for a form with this structure:

FORM STRUCTURE:
${JSON.stringify(formStructure, null, 2)}

USER REQUEST: ${userPrompt || "Create a comprehensive dashboard overview"}

Generate a dashboard config that:
1. Creates meaningful visualizations for this form type
2. Uses appropriate component types (statCard, chart, table, insightCard, fieldAnalysis, etc.)
3. Provides calculation logic in props where needed
4. Works as a template for any future responses to this form
5. Focuses on insights relevant to the form's purpose

Available data sources in frontend:
- totalResponses, totalFields, uniqueFields, avgFieldsPerResponse
- fieldStats (array of field analysis with stats)
- responses (array of individual responses)
- mostActiveParticipantId, mostPopularFieldValue, emailDomainCount

Component types available:
- statCard: Key metrics with icons
- chart: Data visualizations (bar, pie, line)
- table/expandableTable: Response listings
- insightCard: AI-generated insights
- fieldAnalysis: Deep field analysis
- grid: Layout container
- tabs: Tabbed content
- card: Generic container

Create a thoughtful dashboard that tells the story of this form's data.
`

    // Generate config
    const result = await generateObject({
      model: openai("gpt-4"),
      prompt,
      schema: dashboardConfigSchema,
    })

    if (!result.object) {
      return res.status(400).json({ error: { reason: "Failed to generate dashboard configuration" } })
    }
    const configJson: DashboardConfig = result.object

    // Persist in DB within a transaction
    const count = await prisma.dashboardConfig.count({ where: { formId } })

    await prisma.$transaction([
      // deactivate any existing active config
      prisma.dashboardConfig.updateMany({ where: { formId, isActive: true }, data: { isActive: false } }),
      // create the new config
      prisma.dashboardConfig.create({
        data: {
          formId,
          config: configJson,
          generatedById: userId,
          generatedMeta: {
            prompt: userPrompt ?? null,
            formStructure,
          },
          isActive: true,
          version: count + 1,
        },
      }),
      // debit AI credit
      prisma.user.update({ where: { id: userId }, data: { ai_balance: { decrement: 1 } } }),
    ])

    return res.status(200).json(configJson)
  } catch (error: any) {
    console.error("[dashboard-generate] unexpected error:", error)
    return res.status(500).json({ error: { reason: error.message || "Failed to generate dashboard" } })
  }
}
