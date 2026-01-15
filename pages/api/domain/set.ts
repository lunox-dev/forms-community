import type { NextApiRequest, NextApiResponse } from 'next'
import { PrismaClient } from '@prisma/client'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '../auth/[...nextauth]'

const prisma = new PrismaClient()

function generateRandomSlug(length: number = 10): string {
  const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
  let result = ''
  for (let i = 0; i < length; i++) {
    result += characters.charAt(Math.floor(Math.random() * characters.length))
  }
  return result
}

async function generateUniqueSlug(domainId: string): Promise<string> {
  let slug: string
  let exists = true
  while (exists) {
    slug = generateRandomSlug(10)
    const existingUrl = await prisma.formUrl.findFirst({
      where: { domainId, slug }
    })
    if (!existingUrl) {
      exists = false
    }
  }
  return slug
}

// Helper to remove protocol from a domain string.
function removeProtocol(domain: string): string {
  return domain.replace(/^https?:\/\//, '')
}

/**
 * Sets the domain for a form:
 *  - Checks or creates the domain record.
 *  - If a custom domain is requested but not available, falls back to using the default domain.
 *  - Generates a unique slug for that domain.
 *  - Creates or updates the FormUrl record.
 * Returns the generated slug and full URL.
 */
export async function setDomainForForm(formId: string, domainName: string, userId?: string): Promise<{ slug: string, fullUrl: string }> {
  // Verify the form exists and, if a userId is provided, that the user is the owner.
  const form = await prisma.form.findUnique({ where: { id: formId } })
  if (!form) {
    throw new Error('Form not found')
  }
  if (userId && form.ownerId !== userId) {
    throw new Error('Not authorized to change domain for this form')
  }

  // Use the default domain from the environment variable.
  const defaultDomain = process.env.NEXT_PUBLIC_API_URL
  if (!defaultDomain) {
    throw new Error('NEXT_PUBLIC_API_URL not set')
  }

  // Remove protocol from domains so that "http://localhost:3000" becomes "localhost:3000"
  const defaultDomainProcessed = removeProtocol(defaultDomain)
  const requestedDomainProcessed = removeProtocol(domainName)

  let domain = await prisma.domain.findUnique({ where: { name: requestedDomainProcessed } })
  const isRequestedDefault = requestedDomainProcessed === defaultDomainProcessed

  if (domain) {
    const isDefaultDomain = domain.name === defaultDomainProcessed
    // For non-default domains, enforce that only the owning user can use it.
    if (!isDefaultDomain && domain.userId && userId && domain.userId !== userId) {
      // Fallback to the default domain.
      domain = await prisma.domain.findUnique({ where: { name: defaultDomainProcessed } })
      if (!domain) {
        // Create the default domain if it doesn't exist.
        domain = await prisma.domain.create({
          data: {
            name: defaultDomainProcessed,
            userId: null, // Public domain available to any user.
          }
        })
      }
    }
  } else {
    // If the domain doesn't exist, create it.
    // For the default domain, set userId to null so it's public.
    domain = await prisma.domain.create({
      data: {
        name: requestedDomainProcessed,
        userId: isRequestedDefault ? null : userId || null,
      }
    })
  }

  // Generate a unique slug for this domain.
  const slug = await generateUniqueSlug(domain.id)

  // Create or update the FormUrl record.
  let formUrlRecord
  if (form.formUrlId) {
    formUrlRecord = await prisma.formUrl.update({
      where: { id: form.formUrlId },
      data: {
        domainId: domain.id,
        slug,
      },
    })
  } else {
    formUrlRecord = await prisma.formUrl.create({
      data: {
        domainId: domain.id,
        slug,
      },
    })
    await prisma.form.update({
      where: { id: formId },
      data: { formUrlId: formUrlRecord.id },
    })
  }

  const fullUrl = `${defaultDomainProcessed}/f/${slug}`

  return { slug, fullUrl }
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const session = await getServerSession(req, res, authOptions)
  if (!session) {
    return res.status(401).json({ error: 'Not authenticated' })
  }
  const userId = session.user?.id

  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST'])
    return res.status(405).end(`Method ${req.method} Not Allowed`)
  }

  try {
    const { formId, domain } = req.body
    if (!formId || !domain) {
      return res.status(400).json({ error: 'formId and domain are required' })
    }

    const result = await setDomainForForm(formId, domain, userId)
    return res.status(200).json({ formId, domain, slug: result.slug, fullUrl: result.fullUrl })
  } catch (error: any) {
    console.error('Error in domain set helper:', error)
    return res.status(500).json({ error: error.message || 'Internal server error' })
  }
}
