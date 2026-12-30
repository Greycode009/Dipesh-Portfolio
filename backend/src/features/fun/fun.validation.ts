import { z } from 'zod';
import { optionalImageUrl } from '@/shared/validation/imageUrl';

/** Only web addresses: these end up as links people click. */
const optionalLink = z
  .union([
    z.literal(''),
    z
      .string()
      .trim()
      .max(1024)
      .refine(
        (value) => /^https?:\/\//i.test(value) && URL.canParse(value),
        'Paste a link starting with https://',
      ),
  ])
  .nullish()
  .transform((value) => value || null);

export const createFunProjectSchema = z.object({
  title: z.string().trim().min(1).max(100),
  description: z.string().trim().min(1).max(1000),
  image: optionalImageUrl,
  playUrl: optionalLink,
  sourceUrl: optionalLink,
  status: z.enum(['draft', 'published']).default('published'),
  sortOrder: z.number().int().default(0),
});

export const updateFunProjectSchema = createFunProjectSchema.partial();
