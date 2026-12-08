import { z } from "zod";

const clientGeneratedIdSchema = z
  .string()
  .trim()
  .min(1)
  .max(1024)
  .regex(/^[^\u0000-\u001f\u007f/\\]+$/, "Invalid identifier");

export const seedSessionDocumentsDocIdSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
    docId: clientGeneratedIdSchema,
  }),
  body: z.object({
    name: z.string(),
    mimeType: z.string(),
    size: z.number().int().nonnegative(),
    wordCount: z.number().int().nonnegative(),
    charCount: z.number().int().nonnegative(),
    content: z.string().nullable(),
    isText: z.boolean(),
  }),
});

export const sessionNotesSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
  body: z.object({
    content: z.string(),
  }),
});

export const inventoryItemSchema = z.object({
  params: z.object({
    id: clientGeneratedIdSchema,
  }),
  body: z.object({
    type: z.string(),
    frameworkId: z.string().uuid().optional(),
    title: z.string(),
    content: z.record(z.unknown()),
    tags: z.array(z.string()).optional(),
    sessionId: z.string().uuid().optional(),
  }),
});

export const searchResourcesSchema = z.object({
  body: z.object({
    url: z.string().url(),
    terms: z.array(z.string()).min(1),
  }),
});

export const synthesizeSchema = z.object({
  body: z.object({
    content: z.string().min(1),
    frameworks: z.array(z.string()).optional(),
    framework: z.string().optional(),
    context: z.string().optional(),
  }),
});

export const intelligenceSchema = z.object({
  body: z.object({
    content: z.string().min(1),
    sourceType: z.string().nonempty(),
    sourceName: z.string().optional(),
  }),
});

export const categorizeSchema = z.object({
  body: z.object({
    content: z.string().min(1),
    region: z.object({
      id: z.string(),
      label: z.string(),
      frameworks: z.array(
        z.object({
          id: z.string(),
          label: z.string(),
        }),
      ),
    }),
  }),
});

export const designSchema = z.object({
  body: z.object({
    context: z.string().min(1),
    cardType: z.string().nonempty(),
  }),
});