import { useContent } from '@/hooks/useContent';

export default function Logo() {
  const { bio } = useContent();
  return (
    <span className="font-display text-xl font-semibold leading-none">
      {bio.name}
    </span>
  );
}
