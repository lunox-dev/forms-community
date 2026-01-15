import type { NextApiRequest, NextApiResponse } from 'next'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST'])
    return res.status(405).end(`Method ${req.method} Not Allowed`)
  }

  try {
    const { url } = req.body
    if (!url) {
      return res.status(400).json({ error: 'URL is required in payload' })
    }

    // Parse the provided URL to extract the domain and slug.
    const parsedUrl = new URL(url)
    const segments = parsedUrl.pathname.split('/').filter(Boolean)
    // Expecting a URL format of /f/{slug}
    if (segments.length < 2 || segments[0] !== 'f') {
      return res.status(400).json({ error: 'Invalid URL format. Expected format: /f/{slug}' })
    }
    const slug = segments[1]
    const domainName = parsedUrl.host

    // Find the domain record by name.
    const domain = await prisma.domain.findUnique({
      where: { name: domainName }
    })
    if (!domain) {
      return res.status(404).json({ error: 'Domain not found' })
    }

    // Retrieve the FormUrl record using the compound unique index and include the associated form and its responses.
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

    // Condition: The form must be published.
    if (form.status !== 'published') {
      return res.status(404).json({ error: 'Form is not published' })
    }

    // Condition: The current time must be before the submission deadline.
    if (form.submissionDeadline && new Date() > new Date(form.submissionDeadline)) {
      return res.status(404).json({ error: 'Submission deadline has passed' })
    }

    // Condition: The number of responses must be less than maxResponses (if maxResponses is set).
    if (form.maxResponses !== null && form.maxResponses !== undefined) {
      const responsesCount = form.responses ? form.responses.length : 0
      if (responsesCount >= form.maxResponses) {
        return res.status(404).json({ error: 'Maximum responses reached' })
      }
    }

    // Return only the form data and the URL.
    return res.status(200).json({
      data: form.data,
      url
    })
  } catch (error: any) {
    console.error('Error in form fetch API:', error)
    return res.status(500).json({ error: error.message || 'Internal server error' })
  }
}
