(() => {
  'use strict';

  const sceneFrame = document.getElementById('sceneFrame');
  const videoLayer = document.getElementById('videoLayer');
  const doorVideo = document.getElementById('doorVideo');
  const innerStage = document.getElementById('innerStage');
  const layerBg = document.getElementById('layerBg');
  const layerFg = document.getElementById('layerFg');
  const openBtn = document.getElementById('openInvitationBtn');
  const countdownEl = document.getElementById('weddingCountdown');
  const cdDays = document.getElementById('cdDays');
  const cdHours = document.getElementById('cdHours');
  const cdMinutes = document.getElementById('cdMinutes');
  const cdSeconds = document.getElementById('cdSeconds');

  if (!sceneFrame || !videoLayer || !doorVideo || !innerStage || !openBtn) return;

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

  // Measured black horizontal-split slit edges [timeSec, leftEdgePct, rightEdgePct]
  // extracted directly from assets/opening-doors.mp4 (trimmed from Horizontal_split_slide_animation).
  // Slight 0.4% outward bleed prevents any 1px black seam along the parting door edges.
  const SLIT_KEYFRAMES = [
    [0.0, 50.0, 50.0],
    [0.167, 50.0, 50.0],
    [0.208, 49.6, 50.8],
    [0.25, 49.2, 50.8],
    [0.292, 49.2, 51.5],
    [0.333, 48.5, 51.5],
    [0.375, 48.5, 52.3],
    [0.417, 48.1, 52.3],
    [0.458, 47.7, 53.0],
    [0.5, 47.0, 53.7],
    [0.542, 46.3, 54.1],
    [0.583, 45.5, 55.2],
    [0.625, 45.1, 56.0],
    [0.667, 44.0, 56.7],
    [0.708, 43.3, 57.5],
    [0.75, 42.5, 58.9],
    [0.792, 41.1, 59.7],
    [0.833, 40.3, 61.1],
    [0.875, 38.8, 62.6],
    [0.917, 37.7, 63.7],
    [0.958, 36.6, 64.9],
    [1.0, 35.1, 66.3],
    [1.042, 33.7, 68.5],
    [1.083, 32.2, 70.0],
    [1.125, 30.3, 71.5],
    [1.167, 28.5, 73.0],
    [1.208, 27.0, 74.5],
    [1.25, 25.5, 76.7],
    [1.292, 23.7, 78.2],
    [1.333, 21.8, 80.4],
    [1.375, 20.3, 81.9],
    [1.417, 18.1, 83.7],
    [1.458, 16.6, 85.6],
    [1.5, 14.8, 87.1],
    [1.542, 12.9, 88.9],
    [1.583, 11.4, 90.8],
    [1.625, 9.6, 92.3],
    [1.667, 7.7, 93.7],
    [1.708, 6.2, 95.2],
    [1.75, 4.8, 97.1],
    [1.792, 3.3, 98.2],
    [1.833, 1.8, 99.7],
    [1.875, 0.4, 100.0],
    [1.917, 0.0, 100.0],
  ];

  // Faster, snappier door-opening playback & immediate start past static lead-in
  const VIDEO_PLAYBACK_RATE = 1.48;
  const VIDEO_START_OFFSET = 0.16;
  // Transition smoothly once doors have cleared off-screen; zoom is already gliding!
  const ZOOM_START_TIME = 1.86;
  const SLIT_TOP_PCT = 0.0;
  const SLIT_BOTTOM_PCT = 0.0;

  let started = false;
  let zoomTriggered = false;
  let rafId = null;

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

  // Linearly interpolate exact left/right slit bounds for any video timestamp
  function getSlitBounds(t) {
    if (t <= SLIT_KEYFRAMES[0][0]) {
      return [SLIT_KEYFRAMES[0][1], SLIT_KEYFRAMES[0][2]];
    }
    const last = SLIT_KEYFRAMES[SLIT_KEYFRAMES.length - 1];
    if (t >= last[0]) {
      return [last[1], last[2]];
    }
    for (let i = 0; i < SLIT_KEYFRAMES.length - 1; i++) {
      const a = SLIT_KEYFRAMES[i];
      const b = SLIT_KEYFRAMES[i + 1];
      if (t >= a[0] && t <= b[0]) {
        const ratio = (t - a[0]) / (b[0] - a[0]);
        return [
          a[1] + (b[1] - a[1]) * ratio,
          a[2] + (b[2] - a[2]) * ratio,
        ];
      }
    }
    return [last[1], last[2]];
  }

  // Remap video-space x% into rendered container-space x% when object-fit: cover
  // crops horizontally on tall portrait screens (e.g. 390x844).
  const VIDEO_ASPECT = 941 / 1671;
  function mapVideoXToFrame(pct) {
    const rect = sceneFrame.getBoundingClientRect();
    if (!rect.width || !rect.height) return pct;
    const frameAspect = rect.width / rect.height;
    if (frameAspect >= VIDEO_ASPECT) return pct;
    const scaleX = VIDEO_ASPECT / frameAspect;
    return Math.max(0, Math.min(100, 50 + (pct - 50) * scaleX));
  }

  function applySlitMask(leftPct, rightPct) {
    const isOpen = rightPct - leftPct > 0.6;
    const bleed = isOpen ? 1.25 : 0;
    const mappedLeft = mapVideoXToFrame(leftPct - bleed);
    const mappedRight = mapVideoXToFrame(rightPct + bleed);
    const rightInset = Math.max(0, 100 - mappedRight);
    const leftInset = Math.max(0, mappedLeft);
    innerStage.style.clipPath = `inset(${SLIT_TOP_PCT}% ${rightInset.toFixed(2)}% ${SLIT_BOTTOM_PCT}% ${leftInset.toFixed(2)}%)`;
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

  // Trigger rapid foreground zoom & complete scene handoff (matches ref #3)
  function startZoomSequence() {
    if (zoomTriggered) return;
    zoomTriggered = true;

    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }

    // Remove inline clip so CSS transitions cleanly to full unclipped viewport
    innerStage.style.clipPath = 'inset(0% 0% 0% 0%)';
    sceneFrame.setAttribute('data-state', 'zooming');

    window.setTimeout(() => {
      doorVideo.pause();
      sceneFrame.setAttribute('data-state', 'revealed');
    }, 520);

    // Let bare countdown numbers linger briefly, then smoothly materialize
    // the rounded ivory cards & unit labels one by one (Days -> Hours -> Min -> Sec)
    if (countdownEl) {
      window.setTimeout(() => {
        countdownEl.classList.add('cards-visible');
      }, 280);
    }

    if (hasFinePointer) {
      window.setTimeout(initPointerParallax, 7400);
    }
  }

  function syncSlitToVideo() {
    if (zoomTriggered) return;

    const t = doorVideo.currentTime || 0;
    const [leftPct, rightPct] = getSlitBounds(t);
    applySlitMask(leftPct, rightPct);

    if (t >= ZOOM_START_TIME || doorVideo.ended) {
      startZoomSequence();
      return;
    }

    rafId = window.requestAnimationFrame(syncSlitToVideo);
  }

  const layerReadyPromise = preloadLayers();

  // Keep video strictly paused at closed frame 0 until user clicks "Open Invitation"
  doorVideo.muted = true;
  doorVideo.defaultMuted = true;
  doorVideo.playsInline = true;
  doorVideo.loop = false;
  doorVideo.pause();

  doorVideo.addEventListener('loadeddata', () => {
    videoLayer.classList.add('is-video-ready');
  }, { once: true });

  doorVideo.addEventListener('ended', () => {
    layerReadyPromise.finally(startZoomSequence);
  }, { once: true });

  doorVideo.addEventListener('error', () => {
    if (started) {
      layerReadyPromise.finally(startZoomSequence);
    }
  }, { once: true });

  function handleOpenInvitation() {
    if (started) return;
    started = true;
    openBtn.disabled = true;

    // Start background wedding song synchronously in the same user gesture as the video
    if (typeof window.startWeddingMusic === 'function') {
      window.startWeddingMusic();
    }

    if (prefersReducedMotion) {
      innerStage.style.clipPath = 'inset(0% 0% 0% 0%)';
      sceneFrame.setAttribute('data-state', 'revealed');
      if (countdownEl) countdownEl.classList.add('cards-visible');
      return;
    }

    // Fade out the closed-door cover text & button and begin opening state.
    // Smooth zoom animations begin immediately behind the parting doors so the
    // camera already feels in fluid motion once the doors finish clearing.
    sceneFrame.setAttribute('data-state', 'opening');
    applySlitMask(50.0, 50.0);

    const startPlayback = () => {
      videoLayer.classList.add('is-video-ready');
      doorVideo.playbackRate = VIDEO_PLAYBACK_RATE;
      try {
        doorVideo.currentTime = VIDEO_START_OFFSET;
      } catch {
        // Ignore seek errors on unbuffered streams
      }

      const playPromise = doorVideo.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            // Re-apply playbackRate after play() for Safari compatibility
            doorVideo.playbackRate = VIDEO_PLAYBACK_RATE;
            if (rafId === null && !zoomTriggered) {
              rafId = window.requestAnimationFrame(syncSlitToVideo);
            }
          })
          .catch(() => {
            startZoomSequence();
          });
      } else if (rafId === null && !zoomTriggered) {
        rafId = window.requestAnimationFrame(syncSlitToVideo);
      }

      // Safety fallback in case tab is backgrounded during playback
      window.setTimeout(() => {
        if (!zoomTriggered) {
          startZoomSequence();
        }
      }, 3200);
    };

    // Start almost instantaneously once click registers
    Promise.all([
      layerReadyPromise,
      new Promise((resolve) => window.setTimeout(resolve, 40)),
    ]).then(startPlayback);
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
