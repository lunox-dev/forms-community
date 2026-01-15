import type { NextApiRequest, NextApiResponse } from 'next'
import { PrismaClient } from '@prisma/client'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '../auth/[...nextauth]'
import { setDomainForForm } from '../domain/set'

const prisma = new PrismaClient()

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const session = await getServerSession(req, res, authOptions)
  if (!session) {
    return res.status(401).json({ error: 'Not authenticated' })
  }
  const userId = session.user?.id

  try {
    if (req.method === 'POST') {
      // Create a new form.
      const { data, status, maxResponses, submissionDeadline } = req.body

      const apiUrl = process.env.NEXT_PUBLIC_API_URL
      if (!apiUrl) {
        return res.status(500).json({ error: 'NEXT_PUBLIC_API_URL not set' })
      }
      const defaultDomainName = new URL(apiUrl).host

      // Create the form.
      const form = await prisma.form.create({
        data: {
          data,
          status: status || 'draft', // e.g., draft, published, archived
          maxResponses,
          createdById: userId,
          ownerId: userId,
          submissionDeadline: submissionDeadline ? new Date(submissionDeadline) : null,
          lastSaved: new Date(),
        },
      })

      // Automatically set the default domain for the form.
      const { slug, fullUrl } = await setDomainForForm(form.id, defaultDomainName, userId)

      // Create a FormUser record for the owner with default permissions and settings.
      await prisma.formUser.create({
        data: {
          formId: form.id,
          userId: userId,
          permissions: ["form.edit.*", "form.response.*", "form.setting.*", "form.module.*"],
          grantedById: userId,
          grantedAt: new Date(),
          settings: { preferences: { auto_save: true } }
        },
      })

      // Retrieve form users with only the required fields.
      const rawFormUsers = await prisma.formUser.findMany({
        where: { formId: form.id },
        select: {
          userId: true,
          permissions: true,
          settings: true,
          user: { select: { name: true } }
        }
      })
      const formUsers = rawFormUsers.map(fu => ({
        userId: fu.userId,
        name: fu.user.name,
        permissions: fu.permissions,
        settings: fu.settings,
      }))

      // Retrieve current user's permissions and settings.
      const currentUserRecord = await prisma.formUser.findFirst({
        where: { formId: form.id, userId },
        select: { permissions: true, settings: true }
      })

      return res.status(201).json({
        formId: form.id,
        url: fullUrl,
        status: form.status,
        lastSaved: form.lastSaved,
        formUsers,
        currentUser: {
          permissions: currentUserRecord?.permissions,
          settings: currentUserRecord?.settings,
        }
      })
    } else if (req.method === 'GET') {
      // Get form info.
      const { formId } = req.query
      if (!formId || Array.isArray(formId)) {
        return res.status(400).json({ error: 'formId is required in query' })
      }

      // Retrieve the form along with its FormUrl.
      const form = await prisma.form.findUnique({
        where: { id: formId },
        include: { formUrl: true }
      })
      if (!form) {
        return res.status(404).json({ error: 'Form not found' })
      }

      // Check if the user is the owner or has permission to edit/update.
      if (form.ownerId !== userId) {
        const permissionRecord = await prisma.formUser.findFirst({
          where: { formId, userId }
        })
        if (!permissionRecord) {
          return res.status(403).json({ error: 'Not authorized' })
        }
        const permissions = permissionRecord.permissions as string[]
        if (!permissions.includes('form.edit') && !permissions.includes('form.*')) {
          return res.status(403).json({ error: 'Not authorized' })
        }
      }

      const apiUrl = process.env.NEXT_PUBLIC_API_URL
      const slug = form.formUrl?.slug || ''
      const fullUrl = apiUrl && slug ? `${apiUrl}/f/${slug}` : null

      // Retrieve form users with only the required fields.
      const rawFormUsers = await prisma.formUser.findMany({
        where: { formId: form.id },
        select: {
          userId: true,
          permissions: true,
          settings: true,
          user: { select: { name: true } }
        }
      })
      const formUsers = rawFormUsers.map(fu => ({
        userId: fu.userId,
        name: fu.user.name,
        permissions: fu.permissions,
        settings: fu.settings,
      }))

      // Retrieve current user's permissions and settings.
      const currentUserRecord = await prisma.formUser.findFirst({
        where: { formId: form.id, userId },
        select: { permissions: true, settings: true }
      })

      return res.status(200).json({
        formId: form.id,
        data: form.data,
        status: form.status,
        maxResponses: form.maxResponses,
        submissionDeadline: form.submissionDeadline,
        lastSaved: form.lastSaved,
        url: fullUrl,
        formUsers,
        currentUser: {
          permissions: currentUserRecord?.permissions,
          settings: currentUserRecord?.settings,
        }
      })
    } else if (req.method === 'PUT') {
      // Update an existing form.
      const { formId, data, maxResponses, submissionDeadline, status, auto_save } = req.body
      if (!formId) {
        return res.status(400).json({ error: 'formId is required' })
      }
      const form = await prisma.form.findUnique({ where: { id: formId } })
      if (!form) {
        return res.status(404).json({ error: 'Form not found' })
      }
      // Authorization: user must be the owner or have proper permission.
      if (form.ownerId !== userId) {
        const permissionRecord = await prisma.formUser.findFirst({
          where: { formId, userId }
        })
        if (!permissionRecord) {
          return res.status(403).json({ error: 'Not authorized' })
        }
        const permissions = permissionRecord.permissions as string[]
        if (!permissions.includes('form.edit') && !permissions.includes('form.*')) {
          return res.status(403).json({ error: 'Not authorized' })
        }
      }

      // Build update data object conditionally.
      const updateData: any = {}

      if ('data' in req.body) {
        updateData.data = data
      }
      if ('maxResponses' in req.body) {
        updateData.maxResponses = maxResponses
      }
      if ('submissionDeadline' in req.body) {
        // If submissionDeadline is provided and is not null, convert it to a Date; otherwise, set it to null.
        updateData.submissionDeadline = submissionDeadline === null ? null : new Date(submissionDeadline)
      }
      if ('status' in req.body) {
        updateData.status = status
      }
      updateData.lastSaved = new Date()

      const updatedForm = await prisma.form.update({
        where: { id: formId },
        data: updateData,
      })

      // Optionally update the user's auto_save preference if provided.
      if ('auto_save' in req.body) {
        // Retrieve the current settings from the FormUser record using the composite key (formId, userId).
        const currentUserRecord = await prisma.formUser.findUnique({
          where: { 
            formId_userId: { formId: form.id, userId }
          },
          select: { settings: true }
        })

        let currentSettings = currentUserRecord?.settings || {}
        if (!currentSettings.preferences) {
          currentSettings.preferences = {}
        }
        currentSettings.preferences.auto_save = auto_save

        await prisma.formUser.update({
          where: { formId_userId: { formId: form.id, userId } },
          data: { settings: currentSettings }
        })
      }

      return res.status(200).json({ form: updatedForm })
    } else if (req.method === 'DELETE') {
      // Soft delete (archive) a form.
      const { formId } = req.body
      if (!formId) {
        return res.status(400).json({ error: 'formId is required' })
      }
      const form = await prisma.form.findUnique({ where: { id: formId } })
      if (!form) {
        return res.status(404).json({ error: 'Form not found' })
      }
      if (form.ownerId !== userId) {
        const permissionRecord = await prisma.formUser.findFirst({
          where: { formId, userId }
        })
        if (!permissionRecord) {
          return res.status(403).json({ error: 'Not authorized' })
        }
        const permissions = permissionRecord.permissions as string[]
        if (!permissions.includes('form.edit') && !permissions.includes('form.*')) {
          return res.status(403).json({ error: 'Not authorized' })
        }
      }
      const archivedForm = await prisma.form.update({
        where: { id: formId },
        data: { status: 'archived' }
      })
      return res.status(200).json({ form: archivedForm })
    } else {
      res.setHeader('Allow', ['POST', 'GET', 'PUT', 'DELETE'])
      return res.status(405).end(`Method ${req.method} Not Allowed`)
    }
  } catch (error: any) {
    console.error('Error in form build API:', error)
    return res.status(500).json({ error: error.message || 'Internal server error' })
  }
}
