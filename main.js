(() => {
  'use strict';

  const sceneFrame = document.getElementById('sceneFrame');
  const innerStage = document.getElementById('innerStage');
  const layerBg = document.getElementById('layerBg');
  const layerFg = document.getElementById('layerFg');
  const openBtn = document.getElementById('openInvitationBtn');
  const countdownEl = document.getElementById('weddingCountdown');
  const cdDays = document.getElementById('cdDays');
  const cdHours = document.getElementById('cdHours');
  const cdMinutes = document.getElementById('cdMinutes');
  const cdSeconds = document.getElementById('cdSeconds');

  if (!sceneFrame || !innerStage || !openBtn) return;

  // Live countdown target: Sunday, 24 January 2027, 11:00 AM IST
  const WEDDING_TIMESTAMP = new Date('2027-01-24T11:00:00+05:30').getTime();

  function updateCountdown() {
    if (!cdDays || !cdHours || !cdMinutes || !cdSeconds) return;
    const diff = Math.max(0, WEDDING_TIMESTAMP - Date.now());
    const days = Math.floor(diff / 86400000);
    const hours = Math.floor((diff % 86400000) / 3600000);
    const minutes = Math.floor((diff % 3600000) / 60000);
    const seconds = Math.floor((diff % 60000) / 1000);

    cdDays.textContent = String(days).padStart(2, '0');
    cdHours.textContent = String(hours).padStart(2, '0');
    cdMinutes.textContent = String(minutes).padStart(2, '0');
    cdSeconds.textContent = String(seconds).padStart(2, '0');
  }

  updateCountdown();
  window.setInterval(updateCountdown, 1000);

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  let started = false;
  let zoomTriggered = false;

  function preloadLayers() {
    const imgs = [
      layerBg ? layerBg.querySelector('img') : null,
      layerFg ? layerFg.querySelector('img') : null,
    ].filter(Boolean);

    return Promise.all(
      imgs.map((img) => {
        if (img.complete && img.naturalWidth > 0) {
          return typeof img.decode === 'function' ? img.decode().catch(() => {}) : Promise.resolve();
        }
        return new Promise((resolve) => {
          img.addEventListener('load', resolve, { once: true });
          img.addEventListener('error', resolve, { once: true });
        });
      })
    );
  }

  // Subtle counter-depth desktop pointer parallax after the zoom settles
  function initPointerParallax() {
    if (!hasFinePointer || prefersReducedMotion || !layerBg || !layerFg) return;

    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let ticking = false;

    const applyFrame = () => {
      currentX += (targetX - currentX) * 0.06;
      currentY += (targetY - currentY) * 0.06;

      const fgX = currentX * 10;
      const fgY = currentY * 7;
      const bgX = currentX * -4;
      const bgY = currentY * -3;

      const fgZoom = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--fg-zoom-end')) || 1.48;
      const bgZoom = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bg-zoom-end')) || 1.18;
      layerFg.style.transform = `translate3d(${fgX.toFixed(2)}px, ${fgY.toFixed(2)}px, 0) scale(${fgZoom})`;
      layerBg.style.transform = `translate3d(${bgX.toFixed(2)}px, ${bgY.toFixed(2)}px, 0) scale(${bgZoom})`;

      if (Math.abs(targetX - currentX) > 0.002 || Math.abs(targetY - currentY) > 0.002) {
        window.requestAnimationFrame(applyFrame);
      } else {
        ticking = false;
      }
    };

    const onPointerMove = (e) => {
      const rect = sceneFrame.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      targetX = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width - 0.5) * 2));
      targetY = Math.max(-1, Math.min(1, ((e.clientY - rect.top) / rect.height - 0.5) * 2));
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(applyFrame);
      }
    };

    const onPointerLeave = () => {
      targetX = 0;
      targetY = 0;
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(applyFrame);
      }
    };

    sceneFrame.classList.add('parallax-live');
    const fgZoom = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--fg-zoom-end')) || 1.48;
    const bgZoom = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bg-zoom-end')) || 1.18;
    layerFg.style.transform = `translate3d(0px, 0px, 0) scale(${fgZoom})`;
    layerBg.style.transform = `translate3d(0px, 0px, 0) scale(${bgZoom})`;

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('pointerleave', onPointerLeave, { passive: true });
  }

  function finishDoorOpening() {
    if (zoomTriggered) return;
    zoomTriggered = true;

    sceneFrame.setAttribute('data-state', 'zooming');

    window.setTimeout(() => {
      sceneFrame.setAttribute('data-state', 'revealed');
    }, 320);

    // Let bare countdown numbers linger briefly, then smoothly materialize
    // the rounded ivory cards & unit labels one by one (Days -> Hours -> Min -> Sec)
    if (countdownEl) {
      window.setTimeout(() => {
        countdownEl.classList.add('cards-visible');
      }, 280);
    }

    if (hasFinePointer) {
      window.setTimeout(initPointerParallax, 6800);
    }
  }

  const layerReadyPromise = preloadLayers();

  function handleOpenInvitation() {
    if (started) return;
    started = true;
    openBtn.disabled = true;

    // Start background wedding song synchronously in the same user gesture
    if (typeof window.startWeddingMusic === 'function') {
      window.startWeddingMusic();
    }

    if (prefersReducedMotion) {
      sceneFrame.setAttribute('data-state', 'revealed');
      if (countdownEl) countdownEl.classList.add('cards-visible');
      return;
    }

    // Wait briefly only if background/foreground aren't decoded yet (typically 0ms).
    // Doors part instantly via GPU transform revealing the live unclipped scene behind them.
    Promise.race([
      layerReadyPromise,
      new Promise((resolve) => window.setTimeout(resolve, 180)),
    ]).then(() => {
      sceneFrame.setAttribute('data-state', 'opening');
      window.setTimeout(finishDoorOpening, 1080);
    });
  }

  openBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    handleOpenInvitation();
  });

  // Scroll-down cue: smoothly scrolls into Section 2 and hides once scrolling starts
  const scrollDownCue = document.getElementById('scrollDownCue');
  if (scrollDownCue) {
    scrollDownCue.addEventListener('click', (e) => {
      e.stopPropagation();
      const target = document.getElementById('sectionTwo');
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
      }
    });

    const onScrollCueToggle = () => {
      sceneFrame.classList.toggle('has-scrolled', window.scrollY > 40);
    };
    window.addEventListener('scroll', onScrollCueToggle, { passive: true });
  }

  // Allow tapping or clicking anywhere on the closed-door opening screen
  const coverOverlay = document.getElementById('coverOverlay');
  if (coverOverlay) {
    coverOverlay.addEventListener('click', handleOpenInvitation);
  }
  sceneFrame.addEventListener('click', () => {
    if (sceneFrame.getAttribute('data-state') === 'closed') {
      handleOpenInvitation();
    }
  });
})();
