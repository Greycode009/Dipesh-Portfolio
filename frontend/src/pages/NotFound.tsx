import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <section className="shell py-20 md:py-32">
      <h1 className="font-display text-5xl leading-none tracking-[-0.03em] md:text-7xl">
        Page not found
      </h1>
      <p className="mt-5 max-w-md text-lg text-muted">
        That page does not exist. It may have moved, or the link may be out of
        date.
      </p>
      <Link to="/" className="nb-btn-primary mt-8">
        Go to the home page
      </Link>
    </section>
  );
}
