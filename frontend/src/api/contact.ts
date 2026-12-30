import { ApiError, request } from './client';

/** A message from the contact form, as the admin sees it. */
export interface ContactMessage {
  id: number;
  name: string;
  email: string;
  subject: string;
  message: string;
  read: boolean;
  createdAt: string;
}

/** Saves the form's fields to the inbox in the admin. */
export async function sendContactMessage(form: HTMLFormElement): Promise<void> {
  try {
    await request('/api/messages', {
      method: 'POST',
      body: Object.fromEntries(new FormData(form)),
    });
  } catch (cause) {
    if (cause instanceof ApiError && cause.status === 0) {
      throw new Error('Could not send your message. Try again in a minute.');
    }
    // Say what to fix rather than only that something was wrong.
    if (cause instanceof ApiError && Array.isArray(cause.details)) {
      throw new Error(
        (cause.details as { message: string }[])
          .map((detail) => detail.message)
          .join('. '),
      );
    }
    throw cause;
  }
}

export const inbox = {
  list: () => request<ContactMessage[]>('/api/messages', { auth: true }),
  setRead: (id: number, read: boolean) =>
    request<ContactMessage>(`/api/messages/${id}`, {
      method: 'PATCH',
      body: { read },
      auth: true,
    }),
  remove: (id: number) =>
    request<void>(`/api/messages/${id}`, { method: 'DELETE', auth: true }),
};
