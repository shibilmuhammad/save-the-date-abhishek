(() => {
  'use strict';

  const sceneFrame = document.getElementById('sceneFrame');
  const sectionTwo = document.getElementById('sectionTwo');
  const openCard = document.getElementById('openMessageCard');
  const frontFace = openCard ? openCard.querySelector('.open-card__front') : null;
  const messageFace = document.getElementById('gratefulMessage');
  const canvas = document.getElementById('confettiCanvas');

  if (!sectionTwo || !openCard || !canvas) return;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ctx = canvas.getContext('2d');

  let unlocked = false;
  let opened = false;
  let animId = null;

  // 1. Unlock scrolling cleanly as soon as Section 1's door-slide animation finishes
  function unlockScroll() {
    if (unlocked) return;
    unlocked = true;
    document.documentElement.classList.add('section-two-ready');
    document.body.classList.add('section-two-ready');
  }

  function checkUnlock() {
    const state = sceneFrame ? sceneFrame.getAttribute('data-state') : 'revealed';
    if (state === 'zooming' || state === 'revealed') {
      unlockScroll();
      return true;
    }
    return false;
  }

  if (sceneFrame) {
    if (!checkUnlock()) {
      const stateObserver = new MutationObserver(() => {
        if (checkUnlock()) {
          stateObserver.disconnect();
        }
      });
      stateObserver.observe(sceneFrame, { attributes: true, attributeFilter: ['data-state'] });
    }
  } else {
    unlockScroll();
  }

  // 2. Trigger Section 2's smooth entrance animation when it scrolls into view
  if ('IntersectionObserver' in window) {
    const viewObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            sectionTwo.classList.add('is-in-view');
            viewObserver.disconnect();
          }
        });
      },
      { threshold: 0.06 }
    );
    viewObserver.observe(sectionTwo);
  } else {
    sectionTwo.classList.add('is-in-view');
  }

  // 3. Confetti & subtle golden sparkle burst (burgundy, antique-gold, champagne, ivory)
  function sizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(rect.width * dpr));
    canvas.height = Math.max(1, Math.round(rect.height * dpr));
    if (ctx) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    return { width: rect.width, height: rect.height };
  }

  function launchConfettiBurst() {
    if (!ctx || prefersReducedMotion) return;

    const { width, height } = sizeCanvas();

    const confettiColors = [
      '#5b141b', // deep burgundy
      '#7a2129', // warm burgundy
      '#b88628', // antique gold
      '#d9b056', // warm gold
      '#ebd5a7', // champagne
      '#faf3e6', // ivory
    ];

    const particles = [];
    const totalConfetti = 112;
    const totalSparkles = 30;

    // Gentle cascading shower falling from across the top edge behind the card
    for (let i = 0; i < totalConfetti; i++) {
      particles.push({
        kind: 'confetti',
        x: Math.random() * width,
        y: -14 - Math.random() * 140,
        vx: (Math.random() - 0.5) * 44,
        vy: 95 + Math.random() * 135,
        w: 4.5 + Math.random() * 5.5,
        h: 7.5 + Math.random() * 8,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 7.5,
        tilt: Math.random() * Math.PI * 2,
        vTilt: 2.8 + Math.random() * 5.5,
        color: confettiColors[Math.floor(Math.random() * confettiColors.length)],
        shape: Math.random() > 0.35 ? 'rect' : 'diamond',
        alpha: 1,
        life: -Math.random() * 0.9,
        maxLife: 3.1 + Math.random() * 1.9,
        gravity: 95 + Math.random() * 65,
        drag: 0.985 + Math.random() * 0.008,
        swayAmp: 22 + Math.random() * 26,
        swayFreq: 1.8 + Math.random() * 2.1,
        phase: Math.random() * Math.PI * 2,
      });
    }

    // Delicate antique-gold sparkles twinkling across the upper temple sunbeams
    for (let i = 0; i < totalSparkles; i++) {
      particles.push({
        kind: 'sparkle',
        x: width * (0.08 + Math.random() * 0.84),
        y: height * (0.05 + Math.random() * 0.52),
        vx: (Math.random() - 0.5) * 14,
        vy: 14 + Math.random() * 22,
        size: 3.5 + Math.random() * 5.5,
        color: i % 3 === 0 ? '#fff6dc' : '#e6be6c',
        life: -Math.random() * 0.75,
        maxLife: 1.1 + Math.random() * 0.8,
      });
    }

    function drawSparkle(p, progress) {
      const twinkle = Math.sin(progress * Math.PI);
      const s = p.size * (0.45 + twinkle * 0.75);
      ctx.save();
      ctx.globalAlpha = Math.max(0, twinkle * 0.92);
      ctx.translate(p.x, p.y);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.quadraticCurveTo(0, 0, s, 0);
      ctx.quadraticCurveTo(0, 0, 0, s);
      ctx.quadraticCurveTo(0, 0, -s, 0);
      ctx.quadraticCurveTo(0, 0, 0, -s);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    let lastTime = performance.now();

    function step(now) {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      ctx.clearRect(0, 0, width, height);
      let alive = false;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.life += dt;
        if (p.life < 0) {
          alive = true;
          continue;
        }
        if (p.life >= p.maxLife) continue;

        alive = true;
        const progress = p.life / p.maxLife;

        if (p.kind === 'sparkle') {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          drawSparkle(p, progress);
          continue;
        }

        // Confetti physics
        const dragFactor = Math.pow(p.drag, dt * 60);
        p.vx *= dragFactor;
        p.vy = p.vy * dragFactor + p.gravity * dt;
        p.x += (p.vx + Math.sin(p.life * p.swayFreq + p.phase) * p.swayAmp) * dt;
        p.y += p.vy * dt;
        p.rotation += p.vRot * dt;
        p.tilt += p.vTilt * dt;

        // Smooth fade in final 35% of lifetime
        p.alpha = progress < 0.65 ? 1 : Math.max(0, 1 - (progress - 0.65) / 0.35);

        const scaleY = Math.cos(p.tilt);
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.scale(1, Math.abs(scaleY) * 0.85 + 0.15);
        ctx.fillStyle = p.color;

        if (p.shape === 'diamond') {
          const r = p.w * 0.72;
          ctx.beginPath();
          ctx.moveTo(0, -r);
          ctx.lineTo(r, 0);
          ctx.lineTo(0, r);
          ctx.lineTo(-r, 0);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        }

        ctx.restore();
      }

      if (alive) {
        animId = window.requestAnimationFrame(step);
      } else {
        ctx.clearRect(0, 0, width, height);
        animId = null;
      }
    }

    if (animId !== null) {
      window.cancelAnimationFrame(animId);
    }
    animId = window.requestAnimationFrame(step);
  }

  function triggerOpen() {
    if (opened) return;
    opened = true;

    openCard.setAttribute('aria-expanded', 'true');
    openCard.removeAttribute('role');
    openCard.removeAttribute('tabindex');
    if (frontFace) frontFace.setAttribute('aria-hidden', 'true');
    if (messageFace) messageFace.setAttribute('aria-hidden', 'false');

    sectionTwo.classList.add('is-opened');
    launchConfettiBurst();
  }

  openCard.addEventListener('click', triggerOpen);
  openCard.addEventListener('keydown', (e) => {
    if (opened) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      triggerOpen();
    }
  });
})();
