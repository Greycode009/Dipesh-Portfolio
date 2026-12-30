import { Link } from 'react-router-dom';
import { useContent } from '@/hooks/useContent';
import LocalTime from './LocalTime';
import SocialIcons from './SocialIcons';

export default function Footer() {
  const { bio } = useContent();

  return (
    <footer className="border-t border-border">
      <div className="shell grid gap-10 py-12 pb-24 sm:grid-cols-2 lg:grid-cols-4">
        <div className="lg:col-span-2">
          <p>{bio.location}</p>
          <p className="mt-1">
            <LocalTime />
          </p>
          <p className="mt-6 text-sm text-muted">
            © {new Date().getFullYear()} {bio.name}
          </p>
        </div>

        <div className="flex flex-col items-start gap-2">
          <Link to="/contact#guestbook-heading" className="link">
            Sign the guestbook
          </Link>
          <Link to="/room" className="link">
            Walk around the studio
          </Link>
        </div>

        <div className="flex flex-col items-start gap-2">
          <a href={`mailto:${bio.email}`} className="link">
            {bio.email}
          </a>
          <SocialIcons />
        </div>
      </div>
    </footer>
  );
}
