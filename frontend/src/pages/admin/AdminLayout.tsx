import { useEffect } from 'react';
import { NavLink, Navigate, Outlet, useLocation } from 'react-router-dom';
import ThemeSwitcher from '@/components/ThemeSwitcher';
import { useAuth } from '@/hooks/useAuth';

const adminNav = [
  {
    heading: 'Content',
    items: [
      { to: '/admin', label: 'Overview', end: true },
      { to: '/admin/projects', label: 'Projects' },
      { to: '/admin/fun', label: 'Fun projects' },
      { to: '/admin/blog', label: 'Blog' },
      { to: '/admin/skills', label: 'Skills' },
      { to: '/admin/timeline', label: 'Timeline' },
      { to: '/admin/expertise', label: 'Expertise' },
    ],
  },
  {
    heading: 'About you',
    items: [
      { to: '/admin/bio', label: 'Bio' },
      { to: '/admin/pictures', label: 'Pictures' },
      { to: '/admin/socials', label: 'Socials' },
    ],
  },
  {
    heading: 'Visitors',
    items: [
      { to: '/admin/mail', label: 'Mail' },
      { to: '/admin/guestbook', label: 'Guestbook' },
      { to: '/admin/chat', label: 'Chat' },
    ],
  },
  {
    heading: 'Settings',
    items: [{ to: '/admin/account', label: 'Password' }],
  },
];

export default function AdminLayout() {
  const { isAuthenticated, isLoading, isUnreachable, retry, email, signOut } =
    useAuth();
  const location = useLocation();

  // The admin area must never be indexed.
  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);
    return () => {
      document.head.removeChild(meta);
    };
  }, []);

  if (isLoading) {
    return (
      <p className="p-8 text-muted" role="status">
        Checking your session... The server can take up to a minute to wake up.
      </p>
    );
  }

  if (isUnreachable) {
    return (
      <div className="mx-auto max-w-md px-4 py-20">
        <div className="nb-card p-6" role="alert">
          <h1 className="text-xl font-semibold">Could not reach the server</h1>
          <p className="mb-5 mt-2 text-muted">
            You are still signed in. It may be starting up, so give it a moment
            and try again.
          </p>
          <button type="button" onClick={retry} className="nb-btn-sm">
            Try again
          </button>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/admin/login" state={{ from: location }} replace />;
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-border pb-5">
        <div className="min-w-0">
          <p className="font-display text-lg">Portfolio CMS</p>
          <p className="truncate text-sm text-muted">{email}</p>
        </div>
        <div className="flex items-center gap-3">
          <a href="/" target="_blank" rel="noreferrer" className="nb-btn-sm">
            View site
          </a>
          <button
            type="button"
            data-leaves-page
            onClick={signOut}
            className="nb-btn-sm"
          >
            Sign out
          </button>
          <ThemeSwitcher />
        </div>
      </header>

      <div className="grid gap-8 lg:grid-cols-[11rem_minmax(0,1fr)]">
        <nav
          aria-label="Admin"
          className="flex flex-wrap gap-2 self-start lg:sticky lg:top-6 lg:flex-col lg:gap-5"
        >
          {adminNav.map((group) => (
            <div key={group.heading} className="contents lg:block">
              <p className="mb-1.5 hidden text-xs font-medium text-muted lg:block">
                {group.heading}
              </p>
              <div className="contents lg:flex lg:flex-col lg:gap-1">
                {group.items.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={'end' in item}
                    className={({ isActive }) =>
                      `rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors ${
                        isActive
                          ? 'border-border bg-primary text-on-primary'
                          : 'border-border hover:bg-primary/10 lg:border-transparent'
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>

        <main className="min-w-0">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
