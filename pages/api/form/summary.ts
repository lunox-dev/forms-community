import type { NextApiRequest, NextApiResponse } from 'next';
import { PrismaClient } from '@prisma/client';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../auth/[...nextauth]';

const prisma = new PrismaClient();

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  // Ensure the requester is authenticated
  const session = await getServerSession(req, res, authOptions);
  if (!session) {
    return res.status(401).json({ error: 'Not authenticated' });
  }

  if (req.method !== 'GET') {
    res.setHeader('Allow', ['GET']);
    return res.status(405).end(`Method ${req.method} Not Allowed`);
  }

  const userId = session.user?.id?.toString();

  try {
    // Fetch all forms where the user is the owner or has a permission record
    const forms = await prisma.form.findMany({
      where: {
        OR: [
          { ownerId: userId },
          { permissions: { some: { userId } } }
        ]
      },
      select: { id: true }
    });

    const formIds = forms.map(f => f.id);
    const totalForms = formIds.length;

    // Count all responses for these forms
    const totalResponses = await prisma.formResponse.count({
      where: { formId: { in: formIds } }
    });

    // Calculate response growth over the last 3 days vs the previous 3-day span
    const now = new Date();
    const threeDaysAgo = new Date(now);
    threeDaysAgo.setDate(now.getDate() - 3);
    const sixDaysAgo = new Date(now);
    sixDaysAgo.setDate(now.getDate() - 6);

    // Responses in the most recent 3-day window
    const recentResponses = await prisma.formResponse.count({
      where: {
        formId: { in: formIds },
        submittedAt: { gte: threeDaysAgo }
      }
    });

    // Responses in the previous 3-day window
    const previousResponses = await prisma.formResponse.count({
      where: {
        formId: { in: formIds },
        submittedAt: { gte: sixDaysAgo, lt: threeDaysAgo }
      }
    });

    // Compute percentage growth
    let responseRate: number;
    if (previousResponses === 0) {
      responseRate = recentResponses > 0 ? 100 : 0;
    } else {
      responseRate = ((recentResponses - previousResponses) / previousResponses) * 100;
    }
    // Round to two decimal places
    responseRate = Math.round(responseRate * 100) / 100;

    return res.status(200).json({ totalForms, totalResponses, responseRate });
  } catch (error: any) {
    console.error('Error in form summary API:', error);
    return res.status(500).json({ error: error.message || 'Internal server error' });
  }
}
