import { useTheme } from '@/hooks/useTheme';
import { MoonIcon, SunIcon } from './icons';

export default function ThemeSwitcher() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      role="switch"
      aria-checked={isDark}
      aria-label="Dark theme"
      className="flex h-11 w-11 items-center justify-center rounded-lg text-muted transition-colors duration-150 hover:text-content"
    >
      <SunIcon className="icon-sun" />
      <MoonIcon className="icon-moon" />
    </button>
  );
}
