(() => {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 1. Scroll-reveal observer for Sections 5, 6, and 7
  const sections = ['sectionFive', 'sectionSix', 'sectionSeven']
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

  // 2. Interactive Guest Guide carousel (arrows, dots & touch swipe)
  const carousel = document.getElementById('guideCarousel');
  const track = document.getElementById('guideTrack');
  const prevBtn = document.getElementById('guidePrev');
  const nextBtn = document.getElementById('guideNext');
  const dots = Array.from(document.querySelectorAll('.guide-dot'));

  if (!carousel || !track) return;

  const slides = Array.from(track.children);
  const total = slides.length;
  let index = 0;

  function render() {
    track.style.transform = `translate3d(-${index * 100}%, 0, 0)`;
    dots.forEach((dot, i) => {
      dot.classList.toggle('is-active', i === index);
      dot.setAttribute('aria-selected', i === index ? 'true' : 'false');
    });
    if (prevBtn) prevBtn.disabled = index === 0;
    if (nextBtn) nextBtn.disabled = index === total - 1;
  }

  function goTo(target) {
    index = Math.max(0, Math.min(total - 1, target));
    render();
  }

  if (prevBtn) prevBtn.addEventListener('click', () => goTo(index - 1));
  if (nextBtn) nextBtn.addEventListener('click', () => goTo(index + 1));
  dots.forEach((dot, i) => dot.addEventListener('click', () => goTo(i)));

  // Touch swipe support
  let startX = 0;
  let deltaX = 0;
  let touching = false;

  carousel.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches.length !== 1) return;
      startX = e.touches[0].clientX;
      deltaX = 0;
      touching = true;
    },
    { passive: true }
  );

  carousel.addEventListener(
    'touchmove',
    (e) => {
      if (!touching) return;
      deltaX = e.touches[0].clientX - startX;
    },
    { passive: true }
  );

  carousel.addEventListener('touchend', () => {
    if (!touching) return;
    touching = false;
    if (deltaX < -42 && index < total - 1) goTo(index + 1);
    else if (deltaX > 42 && index > 0) goTo(index - 1);
  });

  render();
})();
