import type { NextApiRequest, NextApiResponse } from 'next'
import { PrismaClient } from '@prisma/client'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '../auth/[...nextauth]'

const prisma = new PrismaClient()

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const session = await getServerSession(req, res, authOptions)
  if (!session) {
    return res.status(401).json({ error: 'Not authenticated' })
  }
  // Convert userId to string to match the Prisma schema
  const userId = session.user?.id?.toString()

  try {
    if (req.method === 'GET') {
      // Fetch all forms where the user is the owner or has a permission record.
      const forms = await prisma.form.findMany({
        where: {
          OR: [
            { ownerId: userId },
            { permissions: { some: { userId } } }
          ]
        },
        include: {
          owner: { select: { id: true, name: true } },
          formUrl: true,
          _count: { select: { responses: true } },
          // Include current user's permission record for the form.
          permissions: {
            where: { userId },
            select: { permissions: true }
          }
        }
      })

      // Use the API URL from environment to build the form URL.
      const apiUrl = process.env.NEXT_PUBLIC_API_URL

      // Map and extract required fields from each form.
      const mappedForms = forms.map(form => {
        const slug = form.formUrl?.slug || ''
        const fullUrl = apiUrl && slug ? `${apiUrl}/f/${slug}` : null

        // Extract title and description from form data.
        const formData = typeof form.data === 'object' && form.data !== null ? form.data : {}
        const title = formData.title || null
        const description = formData.description || null

        // Retrieve current user's permissions from the filtered permission record.
        const currentUserPermissions = form.permissions?.[0]?.permissions ?? []

        return {
          id: form.id,
          title,
          description,
          url: fullUrl,
          createdAt: form.createdAt,
          ownedBy: form.owner, // contains id and name
          status: form.status,
          responseCount: form._count.responses,
          submissionDeadline: form.submissionDeadline,
          lastSaved: form.lastSaved,
          permissions: currentUserPermissions
        }
      })

      // Separate into forms owned by the current user and forms shared with the user.
      const ownedByMe = mappedForms.filter(form => form.ownedBy.id === userId)
      const sharedWithMe = mappedForms.filter(form => form.ownedBy.id !== userId)

      // Sort each group by lastSaved descending, but place archived forms at the end.
      const sortByLastSavedDesc = (a: any, b: any) => {
        // If one form is archived and the other is not, place the archived form last.
        if (a.status === "archived" && b.status !== "archived") {
          return 1
        }
        if (b.status === "archived" && a.status !== "archived") {
          return -1
        }
        // Otherwise, sort by lastSaved descending.
        const aTime = a.lastSaved ? new Date(a.lastSaved).getTime() : 0
        const bTime = b.lastSaved ? new Date(b.lastSaved).getTime() : 0
        return bTime - aTime
      }
      ownedByMe.sort(sortByLastSavedDesc)
      sharedWithMe.sort(sortByLastSavedDesc)

      return res.status(200).json({ ownedByMe, sharedWithMe })
    } else {
      res.setHeader('Allow', ['GET'])
      return res.status(405).end(`Method ${req.method} Not Allowed`)
    }
  } catch (error: any) {
    console.error('Error in form list API:', error)
    return res.status(500).json({ error: error.message || 'Internal server error' })
  }
}
