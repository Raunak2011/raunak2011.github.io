(() => {
  const root = document.documentElement;
  const scrollBar = document.getElementById('scrollBar');
  const themeToggle = document.getElementById('themeToggle');
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Theme (with circular View Transition wipe) ------------------------- */
  const themeColors = { dark: '#080b0c', light: '#f4f7f6' };

  const applyTheme = (theme) => {
    root.setAttribute('data-theme', theme);
    themeMeta?.setAttribute('content', themeColors[theme] || themeColors.dark);
    if (themeToggle) {
      const next = theme === 'dark' ? 'light' : 'dark';
      themeToggle.setAttribute('aria-label', `Switch to ${next} theme`);
      themeToggle.setAttribute('aria-pressed', String(theme === 'light'));
    }
    try {
      localStorage.setItem('theme', theme);
    } catch (error) {
      /* storage can be blocked; theme still applies for this visit */
    }
  };

  applyTheme(root.getAttribute('data-theme') === 'light' ? 'light' : 'dark');

  themeToggle?.addEventListener('click', (event) => {
    const next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';

    if (!document.startViewTransition || reduceMotion) {
      applyTheme(next);
      return;
    }

    const rect = themeToggle.getBoundingClientRect();
    const x = event.clientX || rect.left + rect.width / 2;
    const y = event.clientY || rect.top + rect.height / 2;
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    const transition = document.startViewTransition(() => applyTheme(next));
    transition.ready.then(() => {
      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${endRadius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: 500,
          easing: 'cubic-bezier(.22, 1, .36, 1)',
          pseudoElement: '::view-transition-new(root)',
        }
      );
    }).catch(() => {});
  });

  /* Live Local Clocks --------------------------------------------------- */
  const heroClock = document.getElementById('heroClock');
  const footerClock = document.getElementById('footerClock');

  const updateClocks = () => {
    const now = new Date();
    const h = String(now.getHours()).padStart(2, '0');
    const m = String(now.getMinutes()).padStart(2, '0');
    const s = String(now.getSeconds()).padStart(2, '0');
    if (heroClock) heroClock.textContent = `LOCAL · ${h}:${m}:${s}`;
    if (footerClock) footerClock.textContent = `${h}:${m}`;
  };

  updateClocks();
  setInterval(updateClocks, 1000);

  /* Rotating Hero Category Word ----------------------------------------- */
  const cycleWord = document.getElementById('cycleWord');
  const words = ['JAVA', 'SPRING BOOT', 'HTML & CSS', 'JAVASCRIPT', 'WEB INTERACTIONS'];

  if (cycleWord && !reduceMotion) {
    let idx = 0;
    setInterval(() => {
      cycleWord.classList.add('is-out');
      setTimeout(() => {
        idx = (idx + 1) % words.length;
        cycleWord.textContent = words[idx];
        cycleWord.classList.remove('is-out');
        cycleWord.classList.add('is-in');
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            cycleWord.classList.remove('is-in');
          });
        });
      }, 280);
    }, 2800);
  }

  /* Scroll Progress Bar + Scroll-Linked Timeline Rail ------------------- */
  const timeline = document.getElementById('timeline');
  const tlFill = document.getElementById('tlFill');
  const tlOrb = document.getElementById('tlOrb');
  const tlItems = [...document.querySelectorAll('[data-tl]')];

  let ticking = false;
  const updateScroll = () => {
    const y = window.scrollY;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const pct = maxScroll > 0 ? Math.min(Math.max(y / maxScroll, 0), 1) : 0;
    if (scrollBar) scrollBar.style.transform = `scaleX(${pct})`;

    if (timeline && tlFill && tlOrb) {
      const rect = timeline.getBoundingClientRect();
      const triggerY = window.innerHeight * 0.68;
      const raw = (triggerY - rect.top) / Math.max(rect.height, 1);
      const tlPct = Math.min(Math.max(raw, 0), 1);
      tlFill.style.height = `${(tlPct * 100).toFixed(1)}%`;
      tlOrb.style.top = `${(tlPct * 100).toFixed(1)}%`;

      tlItems.forEach((item) => {
        const itemRect = item.getBoundingClientRect();
        item.classList.toggle('is-lit', itemRect.top < triggerY);
      });
    }
    ticking = false;
  };

  window.addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(updateScroll);
    }
  }, { passive: true });
  window.addEventListener('resize', updateScroll, { passive: true });
  updateScroll();

  /* Click-to-Copy CLI Command Bars -------------------------------------- */
  document.querySelectorAll('.cmd-bar').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const text = btn.dataset.copy || '';
      const badge = btn.querySelector('.cmd-badge');
      try {
        await navigator.clipboard.writeText(text);
      } catch (error) {
        /* ignore clipboard errors in restricted contexts */
      }
      btn.classList.add('is-copied');
      if (badge) badge.textContent = 'Copied';
      setTimeout(() => {
        btn.classList.remove('is-copied');
        if (badge) badge.textContent = 'Copy';
      }, 1500);
    });
  });

  /* Subtle 3D Rotating Particle Sphere (#sphereCanvas) ------------------ */
  const canvas = document.getElementById('sphereCanvas');
  if (canvas && !reduceMotion) {
    const ctx = canvas.getContext('2d');
    let width = 0;
    let height = 0;
    let rafId = null;
    let rotY = 0;
    let rotX = 0.28;
    let targetX = 0;
    let targetY = 0;

    // Fibonacci sphere points
    const COUNT = 260;
    const pts = Array.from({ length: COUNT }, (_, i) => {
      const y = 1 - (i / (COUNT - 1)) * 2;
      const r = Math.sqrt(1 - y * y);
      const theta = Math.PI * (3 - Math.sqrt(5)) * i;
      return {
        x: Math.cos(theta) * r,
        y,
        z: Math.sin(theta) * r,
      };
    });

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      const isLight = root.getAttribute('data-theme') === 'light';
      const baseRGB = isLight ? '13, 148, 136' : '56, 217, 192';

      rotY += 0.0022;
      rotX += (0.28 + targetY * 0.22 - rotX) * 0.04;
      const angleY = rotY + targetX * 0.35;

      const cosY = Math.cos(angleY);
      const sinY = Math.sin(angleY);
      const cosX = Math.cos(rotX);
      const sinX = Math.sin(rotX);

      const radius = Math.min(width, height) * (width < 760 ? 0.38 : 0.34);
      const cx = width < 760 ? width * 0.55 : width * 0.74;
      const cy = width < 760 ? height * 0.34 : height * 0.46;

      for (let i = 0; i < pts.length; i += 1) {
        const p = pts[i];
        const x1 = p.x * cosY - p.z * sinY;
        const z1 = p.x * sinY + p.z * cosY;
        const y2 = p.y * cosX - z1 * sinX;
        const z2 = p.y * sinX + z1 * cosX;

        const scale = 2.6 / (2.6 - z2);
        const sx = cx + x1 * radius * scale;
        const sy = cy + y2 * radius * scale;
        const depth = (z2 + 1) / 2;
        const dotR = 0.8 + depth * 1.45;
        const alpha = (isLight ? 0.08 : 0.1) + depth * (isLight ? 0.32 : 0.46);

        ctx.beginPath();
        ctx.arc(sx, sy, dotR, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${baseRGB}, ${alpha.toFixed(3)})`;
        ctx.fill();
      }

      rafId = requestAnimationFrame(draw);
    };

    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', (e) => {
      targetX = (e.clientX / Math.max(width, 1) - 0.5) * 2;
      targetY = (e.clientY / Math.max(height, 1) - 0.5) * 2;
    }, { passive: true });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        cancelAnimationFrame(rafId);
        rafId = null;
      } else if (!rafId) {
        rafId = requestAnimationFrame(draw);
      }
    });

    resize();
    rafId = requestAnimationFrame(draw);
  }

  /* Scroll Reveals ------------------------------------------------------ */
  const revealItems = document.querySelectorAll('.reveal');

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        obs.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });

    revealItems.forEach((item) => observer.observe(item));
  } else {
    revealItems.forEach((item) => item.classList.add('is-visible'));
  }
})();
