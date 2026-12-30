import { z } from 'zod';

const LINK =
  /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|org|ru|xyz|top|io|co|shop|click)\b)/i;

export const createBannedWordSchema = z.object({
  word: z
    .string()
    .trim()
    .max(40, 'Keep it under 40 characters')
    .transform((value) => value.toLowerCase().replace(/\s+/g, ' '))
    .refine(
      (value) => /^[^*]*[\p{L}\p{N}][^*]*\*?$/u.test(value) && value.length > 1,
      'Type a word of at least two letters. A * can only go at the end',
    ),
});

export const postMessageSchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, 'Say something')
    .max(240, 'Keep it under 240 characters')
    .refine((value) => !LINK.test(value), 'Links are not allowed in chat'),
});
