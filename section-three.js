(() => {
  'use strict';

  const sectionThree = document.getElementById('sectionThree');
  if (!sectionThree) return;

  const revealItems = Array.from(sectionThree.querySelectorAll('.b-reveal'));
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
    { threshold: 0.14 }
  );

  observer.observe(sectionThree);
})();
