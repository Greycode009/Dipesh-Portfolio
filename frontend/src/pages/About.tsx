import { useState } from 'react';
import { skillCategoriesOf } from '@/api/content';
import SplitWords from '@/components/SplitWords';
import { useContent } from '@/hooks/useContent';
import { useFilterMotion } from '@/hooks/useFilterMotion';
import { usePageAnimations } from '@/hooks/usePageAnimations';

export default function About() {
  const { bio, skills } = useContent();
  const scope = usePageAnimations();
  const [category, setCategory] = useState('all');
  const listRef = useFilterMotion<HTMLUListElement>(category);
  const skillCategories = skillCategoriesOf(skills);

  const visible = skills.filter(
    (skill) => category === 'all' || skill.category === category,
  );

  return (
    <div ref={scope}>
      <section className="shell grid gap-10 py-12 md:grid-cols-12 md:gap-12 md:py-20">
        <div className="md:col-span-7">
          <h1 className="font-display text-5xl leading-none tracking-[-0.03em] md:text-7xl">
            <SplitWords text="About me" />
          </h1>
          <p className="mt-4 text-muted" data-reveal>
            {bio.roles.join(', ')}
          </p>
          <div className="mt-8 max-w-prose space-y-5 text-lg leading-relaxed" data-reveal>
            {bio.story.map((paragraph) => (
              <p key={paragraph.slice(0, 24)}>{paragraph}</p>
            ))}
          </div>
        </div>
        <div className="self-start overflow-hidden rounded-xl md:col-span-5" data-media>
          <img
            src={bio.portraitUrl}
            alt={`${bio.name}, portrait`}
            className="aspect-[4/5] w-full object-cover"
          />
        </div>
      </section>

      <section className="shell pb-16 md:pb-24">
        <h2 className="font-display text-3xl leading-tight md:text-4xl">
          <SplitWords text="Tools I use" />
        </h2>
        <div className="mt-6 flex flex-wrap gap-2" data-reveal>
          {skillCategories.map((option) => (
            <button
              key={option.key}
              type="button"
              onClick={() => setCategory(option.key)}
              aria-pressed={category === option.key}
              className={`nb-btn-sm min-h-11 ${
                category === option.key
                  ? 'border-content bg-content text-background'
                  : ''
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>

        <ul className="mt-8 border-b border-border" ref={listRef}>
          {visible.map((skill) => (
            <li
              key={skill.id}
              data-reveal
              className="grid grid-cols-[1fr_auto] gap-x-8 gap-y-1 border-t border-border py-4 md:grid-cols-12"
            >
              <h3 className="text-lg md:col-span-3">{skill.name}</h3>
              <p className="order-last col-span-2 text-muted md:order-none md:col-span-8">
                {skill.description}
              </p>
              <p
                className="text-sm tabular-nums text-muted md:text-right"
                aria-label={`Skill level ${skill.proficiency} out of 5`}
              >
                {skill.proficiency} / 5
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section className="shell pb-16 md:pb-24">
        <blockquote
          className="max-w-4xl border-l-4 border-accent pl-6 text-xl leading-relaxed md:pl-8 md:text-2xl"
          data-read
        >
          {bio.quote.split(/\s+/).map((word, index) => (
            <span key={index} data-read-word>
              {word}{' '}
            </span>
          ))}
        </blockquote>
      </section>
    </div>
  );
}
