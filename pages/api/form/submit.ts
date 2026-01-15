import type { NextApiRequest, NextApiResponse } from 'next'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

// Helper validation functions
const isValidEmail = (email: string): boolean =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)

const isValidUrl = (url: string): boolean => {
  try {
    new URL(url)
    return true
  } catch {
    return false
  }
}

const isValidPhone = (phone: string): boolean =>
  /^[+]?[(]?[0-9]{3}[)]?[-\s.]?[0-9]{3}[-\s.]?[0-9]{4,6}$/.test(phone)

const isValidNumber = (num: string): boolean => !isNaN(Number(num))

const isValidDate = (dateStr: string): boolean => {
  const d = new Date(dateStr)
  return !isNaN(d.getTime())
}

// Validate a single field’s answer against its definition
const validateField = (field: any, answer: any): string | null => {
  if (field.required && (answer === undefined || answer === null || answer === '')) {
    return `${field.question} is required`
  }
  if (answer === undefined || answer === null || answer === '') return null

  if (field.validation) {
    const vType = field.validation.type
    if (vType === 'email' && !isValidEmail(answer)) {
      return field.validation.message || `${field.question}'s answer must be a valid email address`
    }
    if (vType === 'number' && !isValidNumber(answer)) {
      return field.validation.message || `${field.question}'s answer must be a number`
    }
    if (vType === 'phone' && !isValidPhone(answer)) {
      return field.validation.message || `${field.question}'s answer must be a valid phone number`
    }
    if (vType === 'url' && !isValidUrl(answer)) {
      return field.validation.message || `${field.question}'s answer must be a valid URL`
    }
    if (vType === 'date' && !isValidDate(answer)) {
      return field.validation.message || `${field.question}'s answer must be a valid date`
    }
    if (vType === 'regex' && field.validation.pattern) {
      try {
        const regex = new RegExp(field.validation.pattern)
        if (!regex.test(answer)) {
          return field.validation.message || `${field.question}'s answer is invalid`
        }
      } catch (e) {
        console.error("Invalid regex pattern:", field.validation.pattern)
      }
    }
    if (field.validation.min && typeof answer === 'string' && answer.length < field.validation.min) {
      return `${field.question}'s answer must be at least ${field.validation.min} characters`
    }
    if (field.validation.max && typeof answer === 'string' && answer.length > field.validation.max) {
      return `${field.question}'s answer must be no more than ${field.validation.max} characters`
    }
  }
  return null
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST'])
    return res.status(405).end(`Method ${req.method} Not Allowed`)
  }

  try {
    const { url, data } = req.body
    if (!url || !data) {
      return res.status(400).json({ error: "Both 'url' and 'data' are required in payload" })
    }

    // Transform the incoming "data" payload.
    // This creates an "answers" object keyed by page keys and section keys.
    let answers: any = {}
    if (data.pages && Array.isArray(data.pages)) {
      data.pages.forEach((page: any) => {
        // Use page.key if provided; otherwise, derive one from the title.
        const pageKey = page.key || page.title.toLowerCase().replace(/\s+/g, '_')
        const pageObj: Record<string, any> = {}
        if (page.sections && Array.isArray(page.sections)) {
          page.sections.forEach((section: any) => {
            // Use section.key if provided; otherwise, derive one from the title.
            const sectionKey = section.key || section.title.toLowerCase().replace(/\s+/g, '_')
            // For repeatable sections, section.fields should be an object keyed by instance number.
            // For non-repeatable sections, it's an object.
            pageObj[sectionKey] = section.fields || {}
          })
        }
        answers[pageKey] = pageObj
      })
    } else {
      answers = data
    }

    // Parse the provided URL.
    const parsedUrl = new URL(url)
    const domainName = parsedUrl.host

    const segments = parsedUrl.pathname.split('/').filter(Boolean)
    if (segments.length === 0) {
      return res.status(400).json({ error: 'Invalid URL: no slug found in pathname' })
    }
    const slug = segments[segments.length - 1]

    // Look up the domain record.
    const domain = await prisma.domain.findUnique({
      where: { name: domainName }
    })
    if (!domain) {
      return res.status(404).json({ error: 'Domain not found' })
    }

    // Retrieve the FormUrl record and the associated form.
    const formUrlRecord = await prisma.formUrl.findUnique({
      where: {
        domainId_slug: { domainId: domain.id, slug }
      },
      include: { form: { include: { responses: true } } }
    })
    if (!formUrlRecord || !formUrlRecord.form) {
      return res.status(404).json({ error: 'Form not found for the given URL' })
    }
    const form = formUrlRecord.form

    // Check submission conditions.
    if (form.status !== 'published') {
      return res.status(400).json({ error: 'Form is not published' })
    }
    if (form.submissionDeadline && new Date() > new Date(form.submissionDeadline)) {
      return res.status(400).json({ error: 'Submission deadline has passed' })
    }
    if (form.maxResponses !== null && form.maxResponses !== undefined) {
      const responsesCount = form.responses ? form.responses.length : 0
      if (responsesCount >= form.maxResponses) {
        return res.status(400).json({ error: 'Maximum responses reached' })
      }
    }

    // Get the form definition.
    const formDefinition = form.data
    if (!formDefinition || !formDefinition.pages) {
      return res.status(500).json({ error: 'Form definition is invalid' })
    }

    // Validate submission by cross-checking with the form definition.
    const validationErrors: string[] = []

    for (const page of formDefinition.pages) {
      const pageKey = page.key
      const submittedPage = answers[pageKey]
      if (!submittedPage) {
        for (const section of page.sections) {
          for (const field of section.fields) {
            if (field.required) {
              validationErrors.push(`${field.question} is required (missing in page ${pageKey})`)
            }
          }
        }
        continue
      }

      for (const section of page.sections) {
        const sectionKey = section.key
        const submittedSection = submittedPage[sectionKey]
        if (section.repeatable) {
          // For repeatable sections, expect an object keyed by instance number.
          if (typeof submittedSection !== 'object' || Array.isArray(submittedSection) || submittedSection === null) {
            validationErrors.push(`Section ${sectionKey} should be an object keyed by instance number`)
            continue
          }
          // Iterate over each instance key.
          for (const instanceKey of Object.keys(submittedSection)) {
            const instanceData = submittedSection[instanceKey]
            // Use the instance key directly.
            for (const field of section.fields) {
              const answerValue = instanceData[field.key]
              const errorMsg = validateField(field, answerValue)
              if (errorMsg) {
                validationErrors.push(
                  `${field.question}'s answer in ${sectionKey}[instance ${instanceKey}] is invalid: ${errorMsg}`
                )
              }
            }
          }
        } else {
          if (typeof submittedSection !== 'object' || submittedSection === null) {
            validationErrors.push(`Section ${sectionKey} should be an object`)
            continue
          }
          for (const field of section.fields) {
            const answerValue = submittedSection[field.key]
            const errorMsg = validateField(field, answerValue)
            if (errorMsg) {
              validationErrors.push(`${field.question}'s answer is invalid: ${errorMsg}`)
            }
          }
        }
      }
    }

    if (validationErrors.length > 0) {
      return res.status(400).json({ error: 'Validation errors', details: validationErrors })
    }

    // Build metadata from server-side information.
    const metadata = {
      userAgent: req.headers['user-agent'] || '',
      referrer: req.headers['referer'] || '',
      ip: (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '',
      submittedAt: new Date().toISOString(),
      headers: req.headers
    }

    // Save the submission. The metadata is stored as a JSON string.
    await prisma.formResponse.create({
      data: {
        formId: form.id,
        data: answers,
        metadata: JSON.stringify(metadata)
      }
    })

    return res.status(201).json({ message: 'Submission successful' })
  } catch (error: any) {
    console.error('Error in form submission API:', error)
    return res.status(500).json({ error: error.message || 'Internal server error' })
  }
}
