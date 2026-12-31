import { useEffect, useRef, useState, type FormEvent } from 'react';
import { sendContactMessage } from '@/api/contact';
import BotTrap from '@/components/BotTrap';
import Guestbook from '@/components/Guestbook';
import LocalTime from '@/components/LocalTime';
import SplitWords from '@/components/SplitWords';
import { useContent } from '@/hooks/useContent';
import { usePageAnimations } from '@/hooks/usePageAnimations';

const fields = [
  { name: 'name', label: 'Your name', type: 'text', placeholder: 'Jane Doe' },
  {
    name: 'email',
    label: 'Your email',
    type: 'email',
    placeholder: 'jane@company.com',
  },
  {
    name: 'subject',
    label: 'Subject and budget',
    type: 'text',
    placeholder: 'Landing page, $2k',
  },
] as const;

export default function Contact() {
  const { bio } = useContent();
  const scope = usePageAnimations();

  const details = [
    { label: 'Location', value: bio.location, href: '' },
    { label: 'Email', value: bio.email, href: `mailto:${bio.email}` },
    { label: 'Phone', value: bio.phone, href: `tel:${bio.phone.replace(/\s/g, '')}` },
  ];
  const formRef = useRef<HTMLFormElement>(null);
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>(
    'idle',
  );
  const [error, setError] = useState('');
  const sentRef = useRef<HTMLDivElement>(null);

  // The note is shorter than the form it replaces, so it can land off screen.
  useEffect(() => {
    if (status === 'sent') sentRef.current?.scrollIntoView({ block: 'center' });
  }, [status]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!formRef.current) return;

    setStatus('sending');
    try {
      await sendContactMessage(formRef.current);
      formRef.current.reset();
      setStatus('sent');
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Could not send. Try again later.',
      );
      setStatus('error');
    }
  };

  return (
    <div ref={scope} className="shell py-12 md:py-20">
      <h1 className="font-display text-5xl leading-none tracking-[-0.03em] md:text-7xl">
        <SplitWords text="Say hello" />
      </h1>

      <section className="mt-12 grid gap-12 md:grid-cols-12">
        <div className="md:col-span-5" data-reveal>
          <p className="max-w-md text-lg text-muted">
            Tell me what you need built. A sentence or two is plenty to start,
            and I reply within 24 hours.
          </p>
          <dl className="mt-8 space-y-5">
            {details.map((detail) => (
              <div key={detail.label}>
                <dt className="eyebrow">{detail.label}</dt>
                <dd className="mt-0.5 break-words text-lg">
                  {detail.href ? (
                    <a href={detail.href} className="link">
                      {detail.value}
                    </a>
                  ) : (
                    detail.value
                  )}
                </dd>
              </div>
            ))}
            <div>
              <dt className="eyebrow">Time here</dt>
              <dd className="mt-0.5 text-lg">
                <LocalTime />
              </dd>
            </div>
          </dl>
        </div>

        {status === 'sent' ? (
          <div ref={sentRef} className="self-start rounded-2xl bg-accent p-8 text-on-accent md:col-span-7 md:p-12" role="status">
            <h2 className="font-display text-4xl">Message sent</h2>
            <p className="mt-4 max-w-xl text-lg">
              Thanks for reaching out. {bio.name.split(' ')[0]} will read it and
              get back to you within a day.
            </p>
          </div>
        ) : (
          <form
            ref={formRef}
            onSubmit={handleSubmit}
            className="space-y-5 md:col-span-7"
            data-reveal
          >
            {fields.map((field) => (
              <div key={field.name}>
                <label htmlFor={field.name} className="mb-1.5 block font-medium">
                  {field.label}
                </label>
                <input
                  id={field.name}
                  name={field.name}
                  type={field.type}
                  placeholder={field.placeholder}
                  required
                  className="nb-input"
                />
              </div>
            ))}

            <div>
              <label htmlFor="message" className="mb-1.5 block font-medium">
                Message
              </label>
              <textarea
                id="message"
                name="message"
                rows={5}
                placeholder="What are you building?"
                required
                className="nb-input resize-y"
              />
            </div>

            <BotTrap />

            {status === 'error' && (
              <p
                role="alert"
                className="rounded-lg border border-danger px-4 py-3 text-danger"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={status === 'sending'}
              className="nb-btn-primary"
            >
              {status === 'sending' ? 'Sending…' : 'Send message'}
            </button>
          </form>
        )}
      </section>

      <div className="mt-16 border-t border-border pt-12 md:mt-24 md:pt-16">
        <Guestbook />
      </div>
    </div>
  );
}
