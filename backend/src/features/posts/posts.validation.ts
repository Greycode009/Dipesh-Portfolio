import { z } from 'zod';

export const createPostSchema = z.object({
  slug: z
    .string()
    .min(1)
    .max(200)
    .regex(/^[a-z0-9-]+$/, 'Use lowercase letters, numbers and hyphens'),
  title: z.string().trim().min(1).max(200),
  summary: z.string().trim().min(1).max(300),
  body: z.string().trim().min(1).max(200_000),
  // An empty string from the admin form means "there isn't one".
  coverImage: z
    .union([z.string().url().max(1024), z.literal('')])
    .nullish()
    .transform((value) => value || null),
  tags: z.array(z.string().trim().min(1).max(40)).max(10).default([]),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected YYYY-MM-DD'),
  status: z.enum(['draft', 'published']).default('draft'),
});

export const updatePostSchema = createPostSchema.partial();
