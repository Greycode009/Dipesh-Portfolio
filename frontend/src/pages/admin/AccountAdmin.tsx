import { useState, type FormEvent } from 'react';
import { auth } from '@/api/cms';
import {
  Notice,
  PageHeader,
  SaveBar,
  describeError,
  fieldErrors,
} from '@/components/admin/ui';

const MIN_LENGTH = 12;
const EMPTY = { current: '', next: '', repeat: '' };

export default function AccountAdmin() {
  const [values, setValues] = useState(EMPTY);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [isDone, setIsDone] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setIsDone(false);
    if (values.next !== values.repeat) {
      setError('The two new passwords do not match.');
      return;
    }

    setIsSaving(true);
    try {
      await auth.changePassword(values.current, values.next);
      setValues(EMPTY);
      setIsDone(true);
    } catch (cause) {
      setError(fieldErrors(cause).newPassword ?? describeError(cause));
    } finally {
      setIsSaving(false);
    }
  };

  const password = (
    key: keyof typeof EMPTY,
    label: string,
    autoComplete: string,
    help?: string,
  ) => (
    <div>
      <label htmlFor={key} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      <input
        id={key}
        type="password"
        required
        minLength={key === 'current' ? undefined : MIN_LENGTH}
        autoComplete={autoComplete}
        aria-describedby={help && `${key}-help`}
        value={values[key]}
        onChange={(event) => {
          setValues({ ...values, [key]: event.target.value });
          setIsDone(false);
        }}
        className="nb-input"
      />
      {help && (
        <p id={`${key}-help`} className="mt-1 text-xs text-muted">
          {help}
        </p>
      )}
    </div>
  );

  return (
    <section>
      <PageHeader title="Password">
        Devices that are already signed in stay signed in until their session
        runs out.
      </PageHeader>

      <form onSubmit={handleSubmit} className="nb-box max-w-md space-y-4 bg-surface p-5">
        {password('current', 'Current password', 'current-password')}
        {password(
          'next',
          'New password',
          'new-password',
          `At least ${MIN_LENGTH} characters.`,
        )}
        {password('repeat', 'New password again', 'new-password')}

        {error && <Notice tone="error">{error}</Notice>}
        {isDone && <Notice tone="success">Password changed.</Notice>}

        <SaveBar
          isSaving={isSaving}
          isDirty={Object.values(values).some(Boolean)}
          submitLabel="Change password"
        />
      </form>
    </section>
  );
}
