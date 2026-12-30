import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export { gsap, ScrollTrigger };

/** gsap.to on an empty array warns; this keeps the console honest. */
function animateIn(targets: HTMLElement[], stagger: number) {
  if (targets.length === 0) return;
  gsap.to(targets, {
    opacity: 1,
    y: 0,
    duration: 0.5,
    ease: 'power3.out',
    stagger,
    overwrite: 'auto',
  });
}

/**
 * Reveals every [data-reveal] descendant as it scrolls into view, batched so
 * one ScrollTrigger serves a whole group rather than one each.
 *
 * Anything already in or above the viewport is revealed immediately, and that
 * is re-checked on every ScrollTrigger refresh. This is what makes reloading
 * part-way down the page work: those elements are above the viewport and will
 * never be scrolled *into*, so waiting for an onEnter that cannot come would
 * leave them invisible for good.
 */
export function revealOnScroll(scope: HTMLElement) {
  const targets = gsap.utils.toArray<HTMLElement>('[data-reveal]', scope);
  if (targets.length === 0) return;

  gsap.set(targets, { opacity: 0, y: 12 });

  /** Takes ownership of elements not yet revealed, so nothing animates twice. */
  const claim = (elements: HTMLElement[]) =>
    elements.filter((element) => {
      if (element.dataset.revealed) return false;
      element.dataset.revealed = 'true';
      return true;
    });

  const revealAlreadyInView = () =>
    animateIn(
      claim(
        targets.filter(
          (element) =>
            element.getBoundingClientRect().top < window.innerHeight * 0.92,
        ),
      ),
      0.07,
    );

  ScrollTrigger.batch(targets, {
    start: 'top 88%',
    once: true,
    onEnter: (batch) => animateIn(claim(batch as HTMLElement[]), 0.09),
  });

  revealAlreadyInView();
  ScrollTrigger.addEventListener('refresh', revealAlreadyInView);

  return () => {
    ScrollTrigger.removeEventListener('refresh', revealAlreadyInView);
    for (const element of targets) delete element.dataset.revealed;
    // Switching motion off mid-visit must not leave anything at opacity 0.
    gsap.set(targets, { clearProps: 'opacity,transform' });
  };
}

/**
 * The scroll-driven effects, each switched on by a data attribute:
 *
 *   data-split   words rise out of a mask
 *   data-rule    a hairline draws itself from the left
 *   data-media   a picture opens up, then settles as it reaches mid-screen
 *   data-read    a passage lights up word by word at reading pace
 *   data-band    a full-width section grows out of an inset card
 *
 * Only transform, opacity and clip-path are animated, so nothing here makes
 * the browser lay the page out again. Call inside a gsap.context: reverting
 * it is what cleans all of this up.
 */
export function scrollEffects(scope: HTMLElement) {
  const each = (selector: string, run: (element: HTMLElement) => void) =>
    gsap.utils.toArray<HTMLElement>(selector, scope).forEach(run);

  each('[data-split]', (element) => {
    gsap.fromTo(
      element.querySelectorAll('[data-word]'),
      { yPercent: 120 },
      {
        yPercent: 0,
        duration: 0.9,
        ease: 'expo.out',
        stagger: 0.06,
        scrollTrigger: { trigger: element, start: 'top 90%', once: true },
      },
    );
  });

  each('[data-rule]', (element) => {
    gsap.fromTo(
      element,
      { scaleX: 0 },
      {
        scaleX: 1,
        transformOrigin: 'left center',
        duration: 1.1,
        ease: 'expo.out',
        scrollTrigger: { trigger: element, start: 'top 92%', once: true },
      },
    );
  });

  each('[data-media]', (element) => {
    gsap.fromTo(
      element,
      { clipPath: 'inset(0% 0% 100% 0% round 12px)' },
      {
        clipPath: 'inset(0% 0% 0% 0% round 12px)',
        duration: 1.1,
        ease: 'expo.inOut',
        scrollTrigger: { trigger: element, start: 'top 85%', once: true },
      },
    );
    gsap.fromTo(
      element.querySelector('img'),
      { scale: 1.2 },
      {
        scale: 1,
        ease: 'none',
        scrollTrigger: {
          trigger: element,
          start: 'top bottom',
          end: 'center center',
          scrub: 0.6,
        },
      },
    );
  });

  each('[data-read]', (element) => {
    gsap.fromTo(
      element.querySelectorAll('[data-read-word]'),
      { opacity: 0.2 },
      {
        opacity: 1,
        ease: 'none',
        stagger: 0.1,
        scrollTrigger: {
          trigger: element,
          start: 'top 85%',
          end: 'bottom 60%',
          scrub: 0.4,
        },
      },
    );
  });

  each('[data-band]', (element) => {
    gsap.fromTo(
      element,
      { clipPath: 'inset(8% 7% 8% 7% round 32px)' },
      {
        clipPath: 'inset(0% 0% 0% 0% round 0px)',
        ease: 'none',
        scrollTrigger: {
          trigger: element,
          start: 'top 95%',
          end: 'top 35%',
          scrub: 0.5,
        },
      },
    );
  });
}

/**
 * Infinite marquee. Driven by GSAP rather than a CSS keyframe so it can react
 * to scrolling: the page's scroll velocity speeds it up and flips its
 * direction, which is what stops a ticker feeling like wallpaper.
 *
 * The track must contain the same content twice; it wraps at -50%.
 */
export function infiniteMarquee(track: HTMLElement, baseSpeed = 0.6) {
  /**
   * Distance to travel before the second copy sits exactly where the first
   * started. Not scrollWidth/2: a flex `gap` sits between every item, so half
   * the total width is half a gap short and the wrap visibly jumps.
   *
   * Measured once and cached. Reading offsetLeft forces a synchronous layout,
   * and doing that inside the ticker meant one forced reflow per frame.
   */
  const measure = () => {
    const items = track.children;
    const perSet = Math.floor(items.length / 2);
    return perSet < 1
      ? track.scrollWidth / 2
      : (items[perSet] as HTMLElement).offsetLeft -
          (items[0] as HTMLElement).offsetLeft;
  };

  let width = measure();
  const remeasure = () => {
    width = measure();
  };

  const setX = gsap.quickSetter(track, 'x', 'px');
  let offset = 0;
  let direction = 1;
  let velocityBoost = 0;

  const tick = (_time: number, delta: number) => {
    if (width <= 0) return;

    // delta is milliseconds; normalise to a per-frame step at any refresh rate.
    const step = (baseSpeed + velocityBoost) * (delta / 16.6667);
    offset -= step * direction;

    // Wrap in both directions so a scroll-up flip never leaves a gap.
    if (offset <= -width) offset += width;
    if (offset > 0) offset -= width;

    setX(offset);
    velocityBoost *= 0.94; // ease back to the resting speed
  };

  gsap.ticker.add(tick);
  window.addEventListener('resize', remeasure);
  ScrollTrigger.addEventListener('refresh', remeasure);

  const trigger = ScrollTrigger.create({
    trigger: track,
    start: 'top bottom',
    end: 'bottom top',
    onUpdate: (self) => {
      direction = self.direction;
      velocityBoost = Math.min(Math.abs(self.getVelocity()) / 240, 14);
    },
  });

  return () => {
    gsap.ticker.remove(tick);
    window.removeEventListener('resize', remeasure);
    ScrollTrigger.removeEventListener('refresh', remeasure);
    trigger.kill();
    gsap.set(track, { x: 0 });
  };
}
