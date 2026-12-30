import { useLayoutEffect, useRef } from 'react';
import { ScrollTrigger, gsap } from '@/lib/animations';

/**
 * Settles a list into place when its filter changes. Rows left over from the
 * page's own scroll effects may still be waiting to appear further down, so
 * everything the visitor just asked for is shown outright.
 */
export function useFilterMotion<T extends HTMLElement>(filter: string) {
  const ref = useRef<T>(null);
  const previous = useRef(filter);

  useLayoutEffect(() => {
    if (previous.current === filter) return;
    previous.current = filter;
    const list = ref.current;
    if (!list) return;

    const waiting = list.querySelectorAll<HTMLElement>(
      '[data-reveal], [data-rule], [data-media], [data-media] img',
    );
    const own = [list, ...Array.from(list.children)].filter((element) =>
      element.matches('[data-reveal]'),
    );
    for (const element of [...own, ...Array.from(waiting)] as HTMLElement[]) {
      element.dataset.revealed = 'true';
      gsap.killTweensOf(element);
      gsap.set(element, { clearProps: 'opacity,transform,clipPath' });
    }

    gsap.fromTo(
      Array.from(list.children),
      { opacity: 0, y: 16 },
      {
        opacity: 1,
        y: 0,
        duration: 0.5,
        ease: 'power3.out',
        stagger: 0.04,
        clearProps: 'opacity,transform',
      },
    );
    ScrollTrigger.refresh();
  }, [filter]);

  return ref;
}
