import { Link } from 'react-router-dom';
import LocalTime from '@/components/LocalTime';
import ProjectLinks from '@/components/ProjectLinks';
import SplitWords from '@/components/SplitWords';
import { useContent } from '@/hooks/useContent';
import { gsap, infiniteMarquee } from '@/lib/animations';
import { usePageAnimations } from '@/hooks/usePageAnimations';

export default function Home() {
  const { bio, expertise, projects, skills } = useContent();
  const scope = usePageAnimations((root) => {
    const timeline = gsap.timeline({ defaults: { ease: 'power3.out' } });

    const lines = root.querySelectorAll('[data-hero-line]');
    const items = root.querySelectorAll('[data-hero-item]');
    const portrait = root.querySelector('[data-hero-portrait]');

    /*
     * fromTo, not from. `from` takes the element's *current* value as its
     * destination, so if a previous run left an inline style behind — a
     * killed timeline, React's double-mount in development —
     * the next run animates to that stale value and the hero stays hidden.
     * Spelling out both ends makes the result independent of what the DOM
     * happens to be holding.
     *
     * The headline lines sit in overflow-hidden blocks, so sliding them up
     * reads as the type being uncovered rather than fading in.
     */
    if (lines.length) {
      timeline.fromTo(
        lines,
        { yPercent: 115 },
        { yPercent: 0, duration: 0.85, stagger: 0.08 },
      );
    }
    if (items.length) {
      timeline.fromTo(
        items,
        { opacity: 0, y: 12 },
        { opacity: 1, y: 0, duration: 0.6, stagger: 0.07 },
        '-=0.5',
      );
    }
    if (portrait) {
      timeline.fromTo(
        portrait,
        { clipPath: 'inset(100% 0% 0% 0% round 16px)' },
        {
          clipPath: 'inset(0% 0% 0% 0% round 16px)',
          duration: 1.2,
          ease: 'expo.inOut',
        },
        0.1,
      );
    }

    // Leaving the hero: the name slides apart and the photo eases closer.
    const leaving = {
      trigger: root.querySelector('[data-hero]'),
      start: 'top top',
      end: 'bottom top',
      scrub: 0.6,
    };
    root.querySelectorAll('[data-hero-row]').forEach((row, index) => {
      gsap.to(row, {
        xPercent: 6 + index * 14,
        ease: 'none',
        scrollTrigger: { ...leaving },
      });
    });
    if (portrait) {
      gsap.fromTo(
        portrait.querySelector('img'),
        { scale: 1 },
        { scale: 1.15, ease: 'none', scrollTrigger: { ...leaving } },
      );
    }

    const track = root.querySelector<HTMLElement>('[data-marquee]');
    const stopMarquee = track ? infiniteMarquee(track) : undefined;

    // No timeline.kill() here: the gsap.context this runs inside reverts
    // everything it created, restoring the inline styles. Killing first would
    // freeze them instead, leaving them for the next run to inherit.
    return () => stopMarquee?.();
  });

  const featured = projects
    .filter((project) => project.status === 'published')
    .sort(
      (a, b) =>
        Number(b.featured) - Number(a.featured) || a.sortOrder - b.sortOrder,
    )
    .slice(0, 3);

  const ticker = skills.map((skill) => skill.name);
  const pictured = featured.filter((project) => project.image);
  const unpictured = featured.filter((project) => !project.image);

  const stats = [
    { value: String(projects.length), label: 'Projects shipped' },
    { value: String(skills.length), label: 'Tools in the box' },
    { value: bio.heroStatValue, label: bio.heroStatLabel },
  ];

  return (
    <div ref={scope}>
      <section
        data-hero
        className="shell grid gap-10 overflow-x-clip py-10 md:grid-cols-12 md:items-center md:gap-12 md:py-16"
      >
        <div className="md:col-span-7">
          <h1 className="font-display text-[clamp(3rem,8.5vw,6.75rem)] leading-[0.95] tracking-[-0.03em]">
            {bio.name.split(' ').map((part) => (
              <span
                key={part}
                className="block overflow-hidden pb-[0.12em]"
                data-hero-row
              >
                <span className="block" data-hero-line>
                  {part}
                </span>
              </span>
            ))}
          </h1>

          <p className="mt-6 text-xl font-medium" data-hero-item>
            {bio.headline} in {bio.location}
          </p>
          <p className="mt-2 max-w-xl text-lg text-muted" data-hero-item>
            {bio.homeIntro}
          </p>

          <div className="mt-8 flex flex-wrap gap-3" data-hero-item>
            <Link to="/projects" className="nb-btn-primary">
              See my projects
            </Link>
            <Link to="/contact" className="nb-btn-plain">
              Contact me
            </Link>
          </div>

          <dl
            className="mt-12 grid max-w-xl grid-cols-3 gap-4 border-t border-border pt-5"
            data-hero-item
          >
            {stats.map((stat) => (
              <div key={stat.label} className="flex flex-col-reverse justify-end">
                <dt className="mt-1 text-sm text-muted">{stat.label}</dt>
                <dd className="font-display text-3xl font-semibold leading-none tabular-nums">
                  {stat.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <figure className="md:col-span-5">
          {/* Lazy, so phones, where it is hidden, never download it. */}
          <div className="hidden overflow-hidden rounded-2xl md:block" data-hero-portrait>
            <img
              src={bio.avatarUrl}
              loading="lazy"
              alt={bio.name}
              className="aspect-[4/5] w-full object-cover"
            />
          </div>
          <figcaption data-hero-item className="flex flex-wrap justify-between gap-x-6 gap-y-1 text-sm md:mt-3">
            <span className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className={`h-2 w-2 rounded-full ${
                  bio.availableForWork ? 'bg-accent' : 'bg-muted'
                }`}
              />
              {bio.availableForWork ? 'Available for work' : 'Currently booked'}
            </span>
            <LocalTime />
          </figcaption>
        </figure>
      </section>

      <div className="overflow-hidden border-y border-border py-4">
        <div className="flex w-max gap-10" data-marquee>
          {[...ticker, ...ticker].map((name, index) => (
            <span
              key={`${name}-${index}`}
              aria-hidden={index >= ticker.length}
              className="whitespace-nowrap text-muted"
            >
              {name}
            </span>
          ))}
        </div>
      </div>

      <section className="shell py-16 md:py-24">
        <h2 className="font-display text-3xl leading-tight md:text-4xl">
          <SplitWords text="What I do" />
        </h2>
        <div className="mt-8 grid gap-x-10 gap-y-8 md:grid-cols-3">
          {expertise.map((item) => (
            <article key={item.id}>
              <div className="h-px bg-content" data-rule />
              <div className="pt-4" data-reveal>
                <h3 className="text-xl">{item.title}</h3>
                <p className="mt-2 text-muted">{item.description}</p>
                <p className="mt-4 text-sm">{item.technologies.join(', ')}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="shell pb-16 md:pb-24">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <h2 className="font-display text-3xl leading-tight md:text-4xl">
            <SplitWords text="Recent projects" />
          </h2>
          <Link to="/projects" className="link">
            See all {projects.length}
          </Link>
        </div>

        <div className="mt-8 grid gap-x-10 gap-y-12 md:grid-cols-12">
          {pictured.map((project, index) => (
            <article
              key={project.id}
              className={
                pictured.length === 2
                  ? index === 0
                    ? 'md:col-span-7'
                    : 'md:col-span-5'
                  : pictured.length === 1
                    ? 'md:col-span-12'
                    : 'md:col-span-4'
              }
            >
              <div
                className="overflow-hidden rounded-xl border border-border"
                data-media
              >
                <img
                  src={project.image ?? ''}
                  alt={`${project.title} screenshot`}
                  loading="lazy"
                  className="h-56 w-full object-cover object-left-top md:h-80"
                />
              </div>
              <div data-reveal>
                <h3 className="mt-5 font-display text-2xl">{project.title}</h3>
                <p className="mt-2 text-muted">{project.description}</p>
                <ProjectLinks project={project} className="mt-4" />
              </div>
            </article>
          ))}

          {unpictured.map((project) => (
            <article
              key={project.id}
              className="grid gap-x-10 gap-y-2 md:col-span-12 md:grid-cols-12"
            >
              <div className="mb-4 h-px bg-border md:col-span-12" data-rule />
              <h3 className="font-display text-2xl md:col-span-4" data-reveal>
                {project.title}
              </h3>
              <div className="md:col-span-8" data-reveal>
                <p className="text-muted">{project.description}</p>
                <ProjectLinks project={project} className="mt-4" />
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="bg-accent text-on-accent" data-band>
        <div className="shell px-10 py-20 sm:px-16 md:px-8 md:py-32">
          <h2 className="max-w-3xl font-display text-4xl leading-[1.05] tracking-[-0.02em] md:text-6xl">
            <SplitWords text="Got something that needs building?" />
          </h2>
          <Link
            to="/contact"
            className="nb-btn mt-8 bg-on-accent text-white hover:bg-on-accent/85"
          >
            Tell me about it
          </Link>
        </div>
      </section>
    </div>
  );
}
