(() => {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Scroll-reveal observer for The Reception and Thank You sections
  const sections = ['sectionFive', 'sectionSeven']
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  sections.forEach((sec) => {
    const items = Array.from(sec.querySelectorAll('.r-reveal'));
    if (!items.length) return;

    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      items.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            items.forEach((el) => el.classList.add('is-visible'));
            observer.disconnect();
          }
        });
      },
      { threshold: 0.1 }
    );
    observer.observe(sec);
  });
})();
