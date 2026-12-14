import { z } from "zod";

const nonBlank = (value: string) => value.trim().length > 0;

const boundedText = (max: number) => z.string().min(1).max(max);

const clientGeneratedIdSchema = z
  .string()
  .min(1)
  .max(1024)
  .refine(nonBlank, "Identifier must not be blank")
  .refine(
    (value) => !/[\u0000-\u001f\u007f\\]/.test(value),
    "Invalid identifier",
  );

export const sessionIdParamSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
});

const sessionDocumentParams = z.object({
  id: z.string().uuid(),
  docId: clientGeneratedIdSchema,
});

export const sessionDocumentParamsSchema = z.object({
  params: sessionDocumentParams,
});

export const seedSessionDocumentsDocIdSchema = z.object({
  params: sessionDocumentParams,
  body: z.object({
    name: boundedText(512),
    mimeType: boundedText(128),
    size: z.number().int().nonnegative().max(2 * 1024 * 1024),
    wordCount: z.number().int().nonnegative().max(1_000_000),
    charCount: z.number().int().nonnegative().max(2 * 1024 * 1024),
    content: z.string().max(2 * 1024 * 1024).nullable(),
    isText: z.boolean(),
  }),
});

export const sessionNotesSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
  body: z.object({
    content: z.string().max(2 * 1024 * 1024),
  }),
});

export const inventoryItemSchema = z.object({
  params: z.object({
    id: clientGeneratedIdSchema,
  }),
  body: z.object({
    type: boundedText(64),
    frameworkId: z.string().max(256).nullable().optional(),
    title: boundedText(512),
    content: z.record(z.unknown()).nullable().optional(),
    tags: z.array(z.string().max(128)).max(50).nullable().optional(),
    sessionId: z.string().uuid().nullable().optional(),
  }),
});

export const searchResourcesSchema = z
  .object({
    body: z.object({
      url: z.string().url().max(2048),
      terms: z.array(z.string().max(256)).max(8),
    }),
  })
  .refine((value) => value.body.terms.slice(0, 6).some(nonBlank), {
    path: ["body", "terms"],
    message: "At least one non-blank term is required",
  });

export const synthesizeSchema = z.object({
  body: z.object({
    content: boundedText(12_000),
    frameworks: z.array(boundedText(128)).max(6).optional(),
    framework: boundedText(128).optional(),
    context: z.string().max(400).optional(),
  }),
});
