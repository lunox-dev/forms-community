import type { NextApiRequest, NextApiResponse } from 'next';
import prisma from '../../../lib/prisma'; // adjust the path as necessary
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../auth/[...nextauth]';

type RequestPayload = {
  formId?: string;
  method?: 'individual' | 'field' | 'list' | 'overall';
  responseId?: string;
  fieldKey?: string; // accepted formats: "pageKey", "pageKey.sectionKey", or "pageKey.sectionKey.fieldKey"
  limit?: number;     // max number of responses to return for "overall"
};

/**
 * Given a page, section, and field key, return question details from the form definition.
 */
function getQuestionDetails(
  pageKey: string,
  sectionKey: string,
  fieldKey: string,
  formDefinition: any
): { question?: string; type?: string } {
  const page = formDefinition.pages?.find((p: any) => p.key === pageKey);
  if (!page || !page.sections) return {};
  const section = page.sections.find((s: any) => s.key === sectionKey);
  if (!section || !section.fields) return {};
  const field = section.fields.find((f: any) => f.key === fieldKey);
  if (!field) return {};
  return { question: field.question, type: field.type };
}

/**
 * Transform a single response’s stored data into a nested structure based on the form definition.
 */
function transformOverallResponse(responseData: any, formDefinition: any) {
  // Defensive: ensure pages is always an array
  const pagesDef = Array.isArray(formDefinition?.pages) ? formDefinition.pages : [];
  const result = { pages: [] as any[] };

  pagesDef.forEach((page: any) => {
    // Get stored page data: either from an array or from an object keyed by page key.
    let storedPageData: any = Array.isArray(responseData.pages)
      ? responseData.pages.find((p: any) => p.key === page.key)
      : responseData[page.key] || {};
    const pageResult: any = {
      key: page.key,
      title: page.name || page.title,
      sections: [] as any[],
    };

    page.sections.forEach((section: any) => {
      let storedSectionData: any = Array.isArray(storedPageData.sections)
        ? storedPageData.sections.find((s: any) => s.key === section.key)
        : storedPageData[section.key] || {};

      if (section.repeatable) {
        let instancesObj =
          storedSectionData.fields !== undefined
            ? storedSectionData.fields
            : storedSectionData;
        if (Object.keys(instancesObj).length === 0) {
          instancesObj = { "1": {} };
        }
        const instancesArray = Object.keys(instancesObj)
          .sort((a, b) => Number(a) - Number(b))
          .map((instanceKey) => {
            const instanceFields = instancesObj[instanceKey] || {};
            const instanceResult: any = {};
            section.fields.forEach((field: any) => {
              const details = getQuestionDetails(page.key, section.key, field.key, formDefinition);
              instanceResult[field.key] = {
                question: details.question,
                type: details.type,
                answer: instanceFields.hasOwnProperty(field.key) ? instanceFields[field.key] : null,
              };
            });
            return instanceResult;
          });
        pageResult.sections.push({
          key: section.key,
          title: section.name || section.title,
          instances: instancesArray,
        });
      } else {
        const fieldsObj = storedSectionData.fields || storedSectionData;
        const transformedFields: any = {};
        section.fields.forEach((field: any) => {
          const details = getQuestionDetails(page.key, section.key, field.key, formDefinition);
          transformedFields[field.key] = {
            question: details.question,
            type: details.type,
            answer: fieldsObj && fieldsObj.hasOwnProperty(field.key) ? fieldsObj[field.key] : null,
          };
        });
        pageResult.sections.push({
          key: section.key,
          title: section.name || section.title,
          fields: transformedFields,
        });
      }
    });

    result.pages.push(pageResult);
  });

  return result;
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  // Only allow POST requests.
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed, please use POST' });
  }

  // Authenticate the request.
  const session = await getServerSession(req, res, authOptions);
  if (!session) {
    return res.status(401).json({ error: 'Not authenticated' });
  }
  const userId = session.user?.id;
  if (!userId) {
    return res.status(401).json({ error: 'No user ID found in session' });
  }

  try {
    const rawPayload = req.body as RequestPayload;
    const method = rawPayload.method?.trim() as RequestPayload['method'];

    if (!method) {
      return res.status(400).json({ error: 'Missing required parameter: method' });
    }

    // ----------------- Individual Method -----------------
    if (method === 'individual') {
      const responseId = rawPayload.responseId?.trim();
      if (!responseId) {
        return res.status(400).json({ error: 'Missing responseId for individual method' });
      }

      // Fetch the response.
      const responseRecord = await prisma.formResponse.findUnique({
        where: { id: responseId },
      });
      if (!responseRecord) {
        return res.status(404).json({ error: 'Response not found' });
      }

      // Check permissions.
      const permissionRecord = await prisma.formUser.findFirst({
        where: { formId: responseRecord.formId, userId },
        select: { permissions: true },
      });
      if (
        !permissionRecord ||
        !((permissionRecord.permissions as string[]).includes('form.response.view') ||
          (permissionRecord.permissions as string[]).includes('form.response.*'))
      ) {
        return res.status(403).json({ error: 'Not authorized to view responses' });
      }

      // Fetch the form definition.
      const formRecord = await prisma.form.findUnique({
        where: { id: responseRecord.formId },
        select: { data: true },
      });
      if (!formRecord) {
        return res.status(404).json({ error: 'Form definition not found for the response' });
      }

      const transformedData = transformOverallResponse(responseRecord.data, formRecord.data);
      const { metadata, ...responseWithoutMetadata } = responseRecord;
      return res.status(200).json({
        response: { ...responseWithoutMetadata, data: transformedData },
      });
    }
    // ----------------- Field Method -----------------
    else if (method === 'field') {
      if (!rawPayload.formId) {
        return res.status(400).json({ error: 'Missing formId for field method' });
      }
      const formId = rawPayload.formId.trim();

      // Check permissions.
      const permissionRecord = await prisma.formUser.findFirst({
        where: { formId, userId },
        select: { permissions: true },
      });
      if (
        !permissionRecord ||
        !((permissionRecord.permissions as string[]).includes('form.response.view') ||
          (permissionRecord.permissions as string[]).includes('form.response.*'))
      ) {
        return res.status(403).json({ error: 'Not authorized to view responses' });
      }

      const fieldKey = rawPayload.fieldKey?.trim();
      if (!fieldKey) {
        return res.status(400).json({ error: 'Missing fieldKey for field method' });
      }
      const keys = fieldKey.split('.');

      // Page-level query
      if (keys.length === 1) {
        const [pageKey] = keys;
        const pageResponses: any[] = [];
        const responses = await prisma.formResponse.findMany({ where: { formId } });
        for (const resp of responses) {
          const data = resp.data;
          if (data) {
            if (Array.isArray(data.pages)) {
              const page = data.pages.find((p: any) => p.key === pageKey);
              if (page) pageResponses.push(page);
            } else if (data[pageKey]) {
              pageResponses.push(data[pageKey]);
            }
          }
        }
        const formRecord = await prisma.form.findUnique({ where: { id: formId }, select: { data: true } });
        if (!formRecord) {
          return res.status(404).json({ error: 'Form definition not found' });
        }
        const formDefinition = formRecord.data;
        const pageDefinition = formDefinition.pages?.find((p: any) => p.key === pageKey);
        return res.status(200).json({ pageKey, pageDefinition, pageResponses });
      }
      // Section-level query
      else if (keys.length === 2) {
        const [pageKey, sectionKey] = keys;
        const sectionResponses: any[] = [];
        const responses = await prisma.formResponse.findMany({ where: { formId } });
        for (const resp of responses) {
          const data = resp.data;
          if (data) {
            if (Array.isArray(data.pages)) {
              const page = data.pages.find((p: any) => p.key === pageKey);
              const section = page?.sections?.find((s: any) => s.key === sectionKey);
              if (section) sectionResponses.push(section);
            } else if (data[pageKey]?.[sectionKey]) {
              sectionResponses.push(data[pageKey][sectionKey]);
            }
          }
        }
        const formRecord = await prisma.form.findUnique({ where: { id: formId }, select: { data: true } });
        if (!formRecord) {
          return res.status(404).json({ error: 'Form definition not found' });
        }
        const formDefinition = formRecord.data;
        const pageDefinition = formDefinition.pages?.find((p: any) => p.key === pageKey);
        const sectionDefinition = pageDefinition?.sections?.find((s: any) => s.key === sectionKey);
        return res.status(200).json({ pageKey, sectionKey, sectionDefinition, sectionResponses });
      }
      // Field-level query
      else if (keys.length === 3) {
        const [pageKey, sectionKey, fKey] = keys;
        const fieldAnswers: any[] = [];
        const responses = await prisma.formResponse.findMany({ where: { formId } });
        for (const resp of responses) {
          const data = resp.data;
          if (data) {
            if (Array.isArray(data.pages)) {
              const page = data.pages.find((p: any) => p.key === pageKey);
              const section = page?.sections?.find((s: any) => s.key === sectionKey);
              if (section) {
                if (section.repeatable && typeof section.fields === 'object') {
                  for (const inst of Object.values(section.fields)) {
                    if (inst[fKey] !== undefined) fieldAnswers.push(inst[fKey]);
                  }
                } else if (section.fields?.[fKey] !== undefined) {
                  fieldAnswers.push(section.fields[fKey]);
                }
              }
            } else {
              const section = data[pageKey]?.[sectionKey];
              if (section) {
                if (section[fKey] !== undefined) {
                  fieldAnswers.push(section[fKey]);
                } else {
                  for (const inst of Object.values(section)) {
                    if (inst?.[fKey] !== undefined) fieldAnswers.push(inst[fKey]);
                  }
                }
              }
            }
          }
        }
        const formRecord = await prisma.form.findUnique({ where: { id: formId }, select: { data: true } });
        if (!formRecord) {
          return res.status(404).json({ error: 'Form definition not found' });
        }
        const formDefinition = formRecord.data;
        const details = getQuestionDetails(pageKey, sectionKey, fKey, formDefinition);
        return res.status(200).json({ fieldAnswers, ...details });
      } else {
        return res.status(400).json({
          error:
            "fieldKey must be in one of the following formats: 'pageKey', 'pageKey.sectionKey', or 'pageKey.sectionKey.fieldKey'",
        });
      }
    }
    // ----------------- List Method -----------------
    else if (method === 'list') {
      if (!rawPayload.formId) {
        return res.status(400).json({ error: 'Missing formId for list method' });
      }
      const formId = rawPayload.formId.trim();

      // Check permission.
      const permissionRecord = await prisma.formUser.findFirst({
        where: { formId, userId },
        select: { permissions: true },
      });
      if (
        !permissionRecord ||
        !((permissionRecord.permissions as string[]).includes('form.response.view') ||
          (permissionRecord.permissions as string[]).includes('form.response.*'))
      ) {
        return res.status(403).json({ error: 'Not authorized to view responses' });
      }

      const responses = await prisma.formResponse.findMany({
        where: { formId },
        select: { id: true, submittedAt: true },
      });
      return res.status(200).json({ responses });
    }
    // ----------------- Overall Method -----------------
    else if (method === 'overall') {
      if (!rawPayload.formId) {
        return res.status(400).json({ error: 'Missing formId for overall method' });
      }
      const formId = rawPayload.formId.trim();

      // Check permissions
      const permissionRecord = await prisma.formUser.findFirst({
        where: { formId, userId },
        select: { permissions: true },
      });
      if (
        !permissionRecord ||
        !((permissionRecord.permissions as string[]).includes('form.response.view') ||
          (permissionRecord.permissions as string[]).includes('form.response.*'))
      ) {
        return res.status(403).json({ error: 'Not authorized to view responses' });
      }

      // Fetch form definition
      const formRecord = await prisma.form.findUnique({
        where: { id: formId },
        select: { data: true },
      });
      if (!formRecord) {
        return res.status(404).json({ error: 'Form definition not found' });
      }
      const formDefinition = formRecord.data;
      const pagesDef = Array.isArray(formDefinition.pages) ? formDefinition.pages : [];

      // Fetch responses with optional limit
      const take = Number.isInteger(rawPayload.limit) ? rawPayload.limit : undefined;
      const responses = await prisma.formResponse.findMany({
        where: { formId },
        take,
        orderBy: { submittedAt: 'desc' },
      });

      // Build the aggregated "overall" structure
      const overallData: any = { pages: [] };
      for (const page of pagesDef) {
        const pageObj: any = {
          key: page.key,
          title: page.name || page.title,
          sections: [],
        };

        for (const section of page.sections) {
          const sectionObj: any = {
            key: section.key,
            title: section.name || section.title,
            repeatable: Boolean(section.repeatable),
            fields: {},
          };

          for (const field of section.fields) {
            const details = getQuestionDetails(
              page.key,
              section.key,
              field.key,
              formDefinition
            );

            const answers: any[] = [];
            for (const resp of responses) {
              const data = resp.data;
              // Locate stored page and section data
              const storedPageData = Array.isArray(data.pages)
                ? data.pages.find((p: any) => p.key === page.key)
                : data[page.key];
              const storedSectionData = Array.isArray(storedPageData?.sections)
                ? storedPageData.sections.find((s: any) => s.key === section.key)
                : storedPageData?.[section.key];

              if (section.repeatable) {
                let instancesObj =
                  storedSectionData?.fields !== undefined
                    ? storedSectionData.fields
                    : storedSectionData || {};
                if (Object.keys(instancesObj).length === 0) {
                  instancesObj = { '1': {} };
                }
                for (const [instanceKey, instanceFields] of Object.entries(instancesObj)) {
                  if (instanceFields?.[field.key] !== undefined) {
                    answers.push({
                      responseId: resp.id,
                      instance: instanceKey,
                      answer: instanceFields[field.key],
                    });
                  }
                }
              } else {
                const fieldsObj = storedSectionData?.fields || storedSectionData || {};
                if (fieldsObj.hasOwnProperty(field.key)) {
                  answers.push({
                    responseId: resp.id,
                    answer: fieldsObj[field.key],
                  });
                }
              }
            }

            sectionObj.fields[field.key] = {
              question: details.question,
              type: details.type,
              answers,
            };
          }

          pageObj.sections.push(sectionObj);
        }

        overallData.pages.push(pageObj);
      }

      return res.status(200).json({ overall: overallData });
    }
    // ----------------- Invalid Method -----------------
    else {
      return res.status(400).json({ error: 'Invalid method value' });
    }
  } catch (error: any) {
    console.error('Error processing form responses:', error);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
}
