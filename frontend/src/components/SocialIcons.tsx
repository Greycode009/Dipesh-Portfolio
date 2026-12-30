import { useContent } from '@/hooks/useContent';

export default function SocialIcons({ className = '' }: { className?: string }) {
  const { socials } = useContent();

  return (
    <ul className={`flex flex-wrap gap-x-6 gap-y-2 ${className}`}>
      {socials.map((social) => (
        <li key={social.id}>
          <a href={social.url} target="_blank" rel="noopener noreferrer" className="link">
            {social.label}
          </a>
        </li>
      ))}
    </ul>
  );
}
