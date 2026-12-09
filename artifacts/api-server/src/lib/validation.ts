import { z } from "zod";

const nonBlank = (value: string) => value.trim().length > 0;

const clientGeneratedIdSchema = z
  .string()
  .min(1)
  .max(1024)
  .refine(nonBlank, "Identifier must not be blank")
  .refine(
    (value) => !/[\u0000-\u001f\u007f\\]/.test(value),
    "Invalid identifier",
  );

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
    frameworkId: z.string().nullable().optional(),
    title: z.string(),
    content: z.record(z.unknown()).nullable().optional(),
    tags: z.array(z.string()).nullable().optional(),
    sessionId: z.string().uuid().nullable().optional(),
  }),
});

export const searchResourcesSchema = z
  .object({
    body: z.object({
      url: z.string().url(),
      terms: z.array(z.string()).max(8),
    }),
  })
  .refine((value) => value.body.terms.slice(0, 6).some(nonBlank), {
    path: ["body", "terms"],
    message: "At least one non-blank term is required",
  });

export const synthesizeSchema = z.object({
  body: z.object({
    content: z.string().min(1),
    frameworks: z.array(z.string().min(1)).max(6).optional(),
    framework: z.string().min(1).optional(),
    context: z.string().max(400).optional(),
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
      frameworks: z
        .array(
          z.object({
            id: z.string().refine(nonBlank, "Framework id must not be blank"),
            label: z.string(),
          }),
        )
        .min(2, "At least two frameworks are required")
        .refine(
          (frameworks) => new Set(frameworks.map((f) => f.id)).size === frameworks.length,
          "Framework ids must be unique",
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