(() => {
  'use strict';

  const sectionFour = document.getElementById('sectionFour');
  if (!sectionFour) return;

  const revealItems = Array.from(sectionFour.querySelectorAll('.w-reveal'));
  if (!revealItems.length) return;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReducedMotion || !('IntersectionObserver' in window)) {
    revealItems.forEach((el) => el.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          revealItems.forEach((el) => el.classList.add('is-visible'));
          observer.disconnect();
        }
      });
    },
    { threshold: 0.1 }
  );

  observer.observe(sectionFour);
})();
