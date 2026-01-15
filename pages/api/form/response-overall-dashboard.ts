import type { NextApiRequest, NextApiResponse } from 'next';
import prisma from '../../../lib/prisma';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../auth/[...nextauth]';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.setHeader('Allow', ['GET', 'POST']);
    return res.status(405).json({ error: { reason: 'Method not allowed' } });
  }

  // Extract formId
  const formId = req.method === 'GET'
    ? typeof req.query.formId === 'string' && req.query.formId.trim()
      ? req.query.formId.trim()
      : undefined
    : typeof req.body.formId === 'string' && req.body.formId.trim()
      ? req.body.formId.trim()
      : undefined;
  if (!formId) {
    return res.status(400).json({ error: { reason: 'Missing required parameter: formId' } });
  }

  // Authenticate user
  const session = await getServerSession(req, res, authOptions);
  if (!session || !session.user?.id) {
    return res.status(401).json({ error: { reason: 'Not authenticated' } });
  }
  const userId = session.user.id;

  // Check permission to view dashboard for this form
  const permission = await prisma.formUser.findFirst({
    where: { formId, userId },
    select: { permissions: true }
  });
  if (
    !permission ||
    !(
      (permission.permissions as string[]).includes('form.response.view') ||
      (permission.permissions as string[]).includes('form.response.*')
    )
  ) {
    return res.status(403).json({ error: { reason: 'Not authorized to view dashboard' } });
  }

  try {
    // Fetch the active dashboard config
    const dashboard = await prisma.dashboardConfig.findFirst({
      where: { formId, isActive: true },
      select: {
        id: true,
        config: true,
        generatedAt: true,
        generatedById: true,
        generatedMeta: true,
        version: true,
      }
    });

    return res.status(200).json({ dashboard });
  } catch (error: any) {
    console.error('[response-overall-dashboard] error:', error);
    return res.status(500).json({ error: { reason: 'Internal Server Error' } });
  }
}
