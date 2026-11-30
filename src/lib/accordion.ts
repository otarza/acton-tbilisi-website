/**
 * Browser code for `.acc.acc--smooth` lists (styles in global.css): one question open at a time, with a smooth
 * open/close. Used by /faq and the homepage FAQ block. Each <details> needs an `.acc__body` around its answer.
 *
 * Without JS, a shared `name` on the <details> keeps one open natively. Here we drop the name, because the browser
 * would close the other question instantly and there would be nothing left to animate.
 */
const EDGE = 12; // same gap as scroll-margin-top in global.css

export function smoothAccordion(list: HTMLElement) {
  const items = [...list.querySelectorAll<HTMLDetailsElement>(':scope > details')];
  items.forEach((d) => d.removeAttribute('name'));
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const running = new Map<HTMLDetailsElement, Animation>();
  let current: HTMLDetailsElement | null = null;
  let pin: { el: HTMLDetailsElement; min: number } | null = null;

  // The page never scrolls on its own, with one exception: when a long answer above closes, the clicked
  // question stops at the top edge of the screen instead of sliding out of view.
  const holdPin = () => {
    if (!pin) return;
    const gap = pin.el.getBoundingClientRect().top - pin.min;
    if (gap < -0.5) window.scrollBy({ top: gap, behavior: 'instant' });
  };
  const tick = () => { holdPin(); if (running.size) requestAnimationFrame(tick); };
  // If the visitor scrolls during the animation, don't fight them.
  for (const type of ['wheel', 'touchmove']) window.addEventListener(type, () => { pin = null; }, { passive: true });

  const settle = (d: HTMLDetailsElement, isOpen: boolean) => {
    d.open = isOpen;
    delete d.dataset.closing;
    delete d.dataset.moving;
    running.get(d)?.cancel();
    running.delete(d);
    if (!running.size) { holdPin(); pin = null; document.documentElement.style.overflowAnchor = ''; }
  };
  const slide = (d: HTMLDetailsElement, toOpen: boolean) => {
    const body = d.querySelector<HTMLElement>('.acc__body');
    if (!body || calm.matches) { settle(d, toOpen); return; }
    const from = d.open ? body.getBoundingClientRect().height : 0; // mid-animation height if clicked again
    const fromOpacity = d.open ? getComputedStyle(body).opacity : '0';
    running.get(d)?.cancel();
    d.open = true;
    d.dataset.moving = '';
    if (toOpen) delete d.dataset.closing; else d.dataset.closing = '';
    const to = toOpen ? body.getBoundingClientRect().height : 0;
    // The browser's own scroll anchoring would also move the page.
    document.documentElement.style.overflowAnchor = 'none';
    const anim = body.animate(
      [{ height: `${from}px`, opacity: fromOpacity }, { height: `${to}px`, opacity: toOpen ? 1 : 0 }],
      { duration: 340, easing: 'cubic-bezier(.4, 0, .2, 1)', fill: 'both' },
    );
    anim.onfinish = () => settle(d, toOpen);
    if (!running.size) requestAnimationFrame(tick);
    running.set(d, anim);
  };

  items.forEach((d) => {
    d.querySelector('summary')?.addEventListener('click', (e) => {
      e.preventDefault();
      const toOpen = !d.open || 'closing' in d.dataset;
      pin = toOpen ? { el: d, min: Math.min(EDGE, d.getBoundingClientRect().top) } : null;
      current = toOpen ? d : null;
      if (toOpen) items.forEach((x) => { if (x !== d && x.open && !('closing' in x.dataset)) slide(x, false); });
      slide(d, toOpen);
    });
    // Opened by the browser itself (e.g. find in page): close the others.
    d.addEventListener('toggle', () => {
      if (!d.open || d === current || running.has(d)) return;
      current = d;
      items.forEach((x) => { if (x !== d && x.open) settle(x, false); });
    });
  });

  return {
    /** Open the question with this id right away (no animation), close the others and scroll to it. */
    show(id: string) {
      const el = items.find((d) => d.id === id);
      if (!el || (el.open && !('closing' in el.dataset))) return;
      pin = null;
      current = el;
      items.forEach((x) => { if (x.open || x === el) settle(x, x === el); });
      el.scrollIntoView({ behavior: 'instant' });
    },
  };
}
