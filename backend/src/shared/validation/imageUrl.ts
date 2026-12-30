import { z } from 'zod';

/** A link to a picture elsewhere, or the path of one uploaded here. */
export const imageUrl = z
  .string()
  .max(1024)
  .refine(
    (value) =>
      /^\/images\/[0-9a-f]{32}\.(webp|jpg|png|gif)$/.test(value) ||
      (/^https?:\/\//.test(value) && URL.canParse(value)),
    'Upload a picture or paste a link starting with https://',
  );

/** An empty string from the admin form means "there isn't one". */
export const optionalImageUrl = z
  .union([z.literal(''), imageUrl])
  .nullish()
  .transform((value) => value || null);
