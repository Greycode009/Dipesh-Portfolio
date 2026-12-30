import { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { CloseIcon, MenuIcon } from './icons';
import Logo from './Logo';
import ThemeSwitcher from './ThemeSwitcher';

const items = [
  { to: '/', label: 'Home', end: true },
  { to: '/projects', label: 'Projects' },
  { to: '/about', label: 'About' },
  { to: '/blog', label: 'Blog' },
  { to: '/contact', label: 'Contact' },
];

export default function Nav() {
  const [isOpen, setIsOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => setIsOpen(false), [pathname]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen]);

  const iconButton =
    'flex h-11 w-11 items-center justify-center rounded-lg md:hidden';

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-border bg-background">
        <div className="shell flex h-16 items-center justify-between gap-4">
          <NavLink to="/" aria-label="Home">
            <Logo />
          </NavLink>

          <div className="-mr-3 flex items-center gap-1">
            <nav className="hidden items-center md:flex">
              {items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `px-3 py-2 font-medium decoration-accent decoration-2 underline-offset-8 transition-colors duration-150 ${
                      isActive ? 'underline' : 'text-muted hover:text-content'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
            <ThemeSwitcher />
            <button
              type="button"
              onClick={() => setIsOpen(true)}
              aria-label="Open menu"
              aria-expanded={isOpen}
              className={iconButton}
            >
              <MenuIcon />
            </button>
          </div>
        </div>
      </header>

      {isOpen && (
        <div className="fixed inset-0 z-[60] flex flex-col bg-background md:hidden">
          <div className="shell flex h-16 w-full items-center justify-between border-b border-border">
            <Logo />
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close menu"
              className={iconButton}
            >
              <CloseIcon />
            </button>
          </div>

          <nav className="shell flex w-full flex-col py-6">
            {items.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `border-b border-border py-4 font-display text-3xl font-semibold ${
                    isActive ? '' : 'text-muted'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>
      )}
    </>
  );
}
