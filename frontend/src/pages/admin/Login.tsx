import { useState, type FormEvent } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Notice, describeError } from '@/components/admin/ui';
import { useAuth } from '@/hooks/useAuth';

export default function Login() {
  const { signIn, isAuthenticated, isLoading, hasExpired } = useAuth();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (isLoading) return <p className="p-8 text-muted">Loading...</p>;
  if (isAuthenticated) {
    // Back to whichever page asked for the sign-in.
    const from = (location.state as { from?: { pathname: string } } | null)
      ?.from?.pathname;
    return <Navigate to={from ?? '/admin'} replace />;
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setIsSubmitting(true);
    setError('');
    try {
      await signIn(email, password);
    } catch (cause) {
      setError(describeError(cause));
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <form onSubmit={handleSubmit} className="nb-card w-full max-w-sm p-7">
        <h1 className="font-display text-2xl uppercase">Portfolio CMS</h1>
        <p className="mb-6 mt-1 text-sm text-muted">
          Sign in to edit your content.
        </p>

        {hasExpired && !error && (
          <div className="mb-4">
            <Notice tone="error">
              Your session expired. Sign in to carry on.
            </Notice>
          </div>
        )}

        <label htmlFor="email" className="mb-1.5 block text-sm font-bold">
          Email
        </label>
        <input
          id="email"
          type="email"
          autoComplete="username"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="nb-input mb-4"
        />

        <label htmlFor="password" className="mb-1.5 block text-sm font-bold">
          Password
        </label>
        <input
          id="password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className="nb-input mb-5"
        />

        {error && (
          <div className="mb-4">
            <Notice tone="error">{error}</Notice>
          </div>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="nb-btn-primary w-full disabled:opacity-60"
        >
          {isSubmitting ? 'Signing in...' : 'Sign in'}
        </button>
      </form>
    </div>
  );
}
