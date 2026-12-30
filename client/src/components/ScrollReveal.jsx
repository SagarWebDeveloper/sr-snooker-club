import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

export default function ScrollReveal() {
  const { pathname } = useLocation();

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const tracked = new Set();

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          const siblings = Array.from(el.parentElement?.querySelectorAll(':scope > [data-reveal]') || []);
          const index = siblings.indexOf(el);
          if (index > 0 && !el.style.getPropertyValue('--reveal-delay')) {
            el.style.setProperty('--reveal-delay', `${Math.min(index, 6) * 0.08}s`);
          }
          el.setAttribute('data-revealed', '');
          window.setTimeout(() => el.style.removeProperty('--reveal-delay'), 1100);
          observer.unobserve(el);
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );

    const scan = () => {
      document.querySelectorAll('main [data-reveal]').forEach((el) => {
        if (reduced) {
          el.setAttribute('data-revealed', '');
          return;
        }
        if (!tracked.has(el)) {
          tracked.add(el);
          observer.observe(el);
        }
      });
    };

    scan();
    const main = document.querySelector('main');
    const mutations = main ? new MutationObserver(scan) : null;
    if (main && mutations) mutations.observe(main, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
      if (mutations) mutations.disconnect();
      tracked.clear();
    };
  }, [pathname]);

  return null;
}
