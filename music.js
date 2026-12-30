(() => {
  'use strict';

  const audio = document.getElementById('bgMusic');
  const toggleBtn = document.getElementById('musicToggle');
  const sceneFrame = document.getElementById('sceneFrame');
  if (!audio || !toggleBtn) return;

  const TARGET_VOLUME = 0.72;
  const FADE_DURATION_MS = 1600;

  let userMuted = false;
  let hasStarted = false;
  let fadeRaf = null;

  function setPlayingUI(isPlaying) {
    toggleBtn.classList.toggle('is-playing', isPlaying);
    toggleBtn.setAttribute('aria-pressed', isPlaying ? 'true' : 'false');
    toggleBtn.setAttribute(
      'aria-label',
      isPlaying ? 'Mute background music' : 'Play background music'
    );
  }

  function fadeInVolume() {
    if (fadeRaf !== null) {
      window.cancelAnimationFrame(fadeRaf);
      fadeRaf = null;
    }
    audio.volume = 0;
    const start = performance.now();

    const step = (now) => {
      const progress = Math.min(1, (now - start) / FADE_DURATION_MS);
      audio.volume = TARGET_VOLUME * (1 - Math.pow(1 - progress, 2));
      if (progress < 1 && !audio.paused) {
        fadeRaf = window.requestAnimationFrame(step);
      } else {
        fadeRaf = null;
      }
    };

    fadeRaf = window.requestAnimationFrame(step);
  }

  function startMusic() {
    if (userMuted || !audio.paused) return;
    audio.loop = true;

    const p = audio.play();
    if (p && typeof p.then === 'function') {
      p.then(() => {
        hasStarted = true;
        setPlayingUI(true);
        fadeInVolume();
      }).catch(() => {
        // Autoplay blocked until direct user interaction
        setPlayingUI(false);
      });
    } else {
      hasStarted = true;
      setPlayingUI(true);
      fadeInVolume();
    }
  }

  // Expose direct trigger so opening-video handler starts audio synchronously
  window.startWeddingMusic = startMusic;

  // Toggle play / pause on floating equalizer button click
  toggleBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (audio.paused) {
      userMuted = false;
      startMusic();
    } else {
      userMuted = true;
      if (fadeRaf !== null) {
        window.cancelAnimationFrame(fadeRaf);
        fadeRaf = null;
      }
      audio.pause();
      setPlayingUI(false);
    }
  });

  // Capture-phase click/touchend fires even when inner buttons call stopPropagation()
  const onFirstGesture = (e) => {
    if (e && e.target && e.target.closest && e.target.closest('#musicToggle')) return;
    if (!hasStarted && !userMuted) {
      startMusic();
    }
    if (hasStarted) {
      document.removeEventListener('click', onFirstGesture, true);
      document.removeEventListener('touchend', onFirstGesture, true);
    }
  };

  document.addEventListener('click', onFirstGesture, true);
  document.addEventListener('touchend', onFirstGesture, true);

  // Pause gracefully while tab is hidden and resume when visible (unless muted by user)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (!audio.paused) {
        audio.pause();
      }
    } else if (hasStarted && !userMuted) {
      startMusic();
    }
  });
})();
