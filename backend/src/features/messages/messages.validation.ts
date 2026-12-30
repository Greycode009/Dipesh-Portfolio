import { z } from 'zod';

export const createMessageSchema = z.object({
  name: z.string().trim().min(1, 'Add your name').max(100, 'Keep the name under 100 characters'),
  email: z.string().trim().max(254).email('Check the email address'),
  subject: z.string().trim().min(1, 'Add a subject').max(200, 'Keep the subject under 200 characters'),
  message: z
    .string()
    .trim()
    .min(1, 'Write a message')
    .max(5000, 'Keep the message under 5,000 characters'),
  /** Hidden from people, so only a bot fills it in. */
  website: z.string().max(500).optional(),
});

export const updateMessageSchema = z.object({ read: z.boolean() });
