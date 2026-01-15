// pages/api/ai/new-form.ts

import type { NextApiRequest, NextApiResponse } from 'next';
import { PrismaClient } from '@prisma/client';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../auth/[...nextauth]';
import { generateObject } from 'ai';
import { openai } from '@ai-sdk/openai';
import { z } from 'zod';

const prisma = new PrismaClient();

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  // Only allow POST
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).json({ error: { reason: 'Method not allowed' } });
  }

  // Authenticate user
  const session = await getServerSession(req, res, authOptions);
  if (!session) {
    return res.status(401).json({ error: { reason: 'Not authenticated' } });
  }
  const userId = session.user?.id as string;

  // Fetch user record to check AI balance
  const userRecord = await prisma.user.findUnique({
    where: { id: userId },
    select: { ai_balance: true },
  });

  if (!userRecord) {
    return res.status(404).json({ error: { reason: 'User not found' } });
  }

  // If ai_balance is null or less than 1, reject the request
  const currentBalance = userRecord.ai_balance ?? 0;
  if (currentBalance < 1) {
    return res.status(403).json({ error: { reason: 'Insufficient AI balance' } });
  }

  // Extract 'context' from request body
  const { context } = req.body as { context?: string };
  if (!context) {
    return res.status(400).json({ error: { reason: 'Missing context in request' } });
  }

  try {
    // Call the AI to generate a JSON form spec
    const { object } = await generateObject({
      model: openai('gpt-4o'),
      prompt: `
You are LunoxForms AI, an AI whose only job is to produce exactly one JSON form spec or one error JSON—nothing else.

Rules:
• Always output valid JSON matching the schema (or {"error":{"reason":"…"}} on failure).
• Do not emit Markdown, comments, or extra keys.
• Generate page & section keys as random 5-char alphanumerics; field keys as snake_case of the question.
• Enforce schema strictly; any violation must return an error JSON.
• When Generating a form, ensure that the form is not too short or too long. If user specifies a max number of fields, ensure that the form does not exceed that number.
• If the user doesn’t mention what the fields are, come up with questions that are relevant to the context of the form.
• If user has an idea in which there can be multiple inputs of the same set of answers, utilize the repeatable fields feature.
• Description should be a short description of the form, not more than 100 characters, and it will be displayed to the user. It shouldn't look like it’s for the system or for the creator.
Form request:
${context}
      `,
      schema: z.object({
        title:        z.string(),
        description:  z.string(),
        theme:        z.object({
          name:           z.string(),
          useSystemTheme: z.boolean(),
          light: z.object({
            primary:       z.string(),
            secondary:     z.string(),
            accent:        z.string(),
            background:    z.string(),
            card:          z.string(),
            border:        z.string(),
            text:          z.string(),
            textSecondary: z.string(),
            buttonText:    z.string(),
            success:       z.string(),
            warning:       z.string(),
            destructive:   z.string(),
          }),
          dark: z.object({
            primary:       z.string(),
            secondary:     z.string(),
            accent:        z.string(),
            background:    z.string(),
            card:          z.string(),
            border:        z.string(),
            text:          z.string(),
            textSecondary: z.string(),
            buttonText:    z.string(),
            success:       z.string(),
            warning:       z.string(),
            destructive:   z.string(),
          }),
          primary:    z.string(),
          secondary:  z.string(),
          accent:     z.string(),
          background: z.string(),
          text:       z.string(),
        }),
        pages: z.array(
          z.object({
            name:     z.string(),
            key:      z.string().length(5),
            sections: z.array(
              z.object({
                name:        z.string(),
                key:         z.string().length(5),
                description: z.string(),
                fields:      z.array(
                  z.object({
                    key:         z.string(),
                    type:        z.enum(['text','textarea','date','radio','checkbox','file','url','number','email','phone']),
                    question:    z.string(),
                    required:    z.boolean(),
                    placeholder: z.string(),
                    validation:  z.object({
                      type:    z.enum(['string','number','date','email','phone','file','url']),
                      message: z.string(),
                    }).partial({
                      min: true,
                      max: true,
                      fileTypes: true,
                      maxSizeMB: true,
                    }),
                    help:          z.string().optional(),
                    richText:      z.boolean().optional(),
                    options:       z.object({ values: z.array(z.string()) }).optional(),
                    displayMethod: z.enum(['radio','checkbox']).optional(),
                    otherOption:   z
                      .object({
                        include:    z.boolean(),
                        validation: z
                          .object({
                            type:    z.enum(['string','number','date','email','phone','file','url']),
                            message: z.string(),
                          })
                          .partial({
                            min: true,
                            max: true,
                            fileTypes: true,
                            maxSizeMB: true,
                          })
                          .optional(),
                      })
                      .optional(),
                  })
                ),
                repeatable:    z.boolean().optional(),
                minInstances:  z.number().int().optional(),
                maxInstances:  z.number().int().optional(),
                instanceLabel: z.string().optional(),
              })
            ),
          })
        ),
      }),
    });

    // If generation succeeds, decrement the user's AI balance by 1
    await prisma.user.update({
      where: { id: userId },
      data: { ai_balance: currentBalance - 1 },
    });

    // Return the generated JSON object
    return res.status(200).json(object);
  } catch (err: any) {
    // On any error during generation, return a 400 with error reason
    return res.status(400).json({ error: { reason: err.message } });
  }
}
