/* =========================================================
   Mohamed Mostafa — Portfolio interactions (vanilla ES6+)
   Each feature is its own init function and is wrapped in
   safeInit() so one failure never breaks the rest of the page.
   ========================================================= */
'use strict';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Run an init function, logging (not throwing) any error. */
function safeInit(name, fn) {
  try {
    fn();
  } catch (err) {
    console.error(`[portfolio] ${name} failed:`, err);
  }
}

/** Small toast notification. */
let toastTimer;
function showToast(message) {
  const toast = $('#toast');
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 2600);
}

/* ---------- Theme toggle (persists in localStorage) ---------- */
function initTheme() {
  const root = document.documentElement;
  const btn = $('#theme-toggle');
  if (!btn) return;

  const sync = () => {
    const isDark = root.getAttribute('data-theme') !== 'light';
    btn.setAttribute('aria-label', isDark ? 'Switch to light theme' : 'Switch to dark theme');
    const meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', isDark ? '#000000' : '#ffffff');
  };

  btn.addEventListener('click', () => {
    const next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('mm-theme', next); } catch (e) { /* storage blocked: ignore */ }
    sync();
  });
  sync();
}

/* ---------- Mobile navigation ---------- */
function initMobileNav() {
  const toggle = $('#nav-toggle');
  const menu = $('#nav-links');
  if (!toggle || !menu) return;

  const setOpen = (open) => {
    menu.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  };

  toggle.addEventListener('click', () => setOpen(!menu.classList.contains('is-open')));
  $$('.nav__link', menu).forEach((link) => link.addEventListener('click', () => setOpen(false)));

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu.classList.contains('is-open')) {
      setOpen(false);
      toggle.focus();
    }
  });
  document.addEventListener('click', (e) => {
    if (menu.classList.contains('is-open') && !menu.contains(e.target) && !toggle.contains(e.target)) setOpen(false);
  });
  window.addEventListener('resize', () => { if (window.innerWidth >= 960) setOpen(false); });
}

/* ---------- Smooth scrolling for in-page links ---------- */
function initSmoothScroll() {
  $$('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', (e) => {
      const id = link.getAttribute('href');
      if (id.length < 2) return;
      const target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start' });
      history.replaceState(null, '', id);
    });
  });
}

/* ---------- Header state, active section, back-to-top ---------- */
function initScrollState() {
  const header = $('.site-header');
  const toTop = $('#to-top');
  const links = $$('.nav__link');
  const sections = links
    .map((l) => document.querySelector(l.getAttribute('href')))
    .filter(Boolean);

  let ticking = false;
  const update = () => {
    const y = window.scrollY;
    header && header.classList.toggle('is-scrolled', y > 20);
    toTop && toTop.classList.toggle('is-visible', y > 600);

    // Active section = last section whose top passed 40% of the viewport
    const marker = y + window.innerHeight * 0.4;
    let current = null;
    sections.forEach((s) => { if (s.offsetTop <= marker) current = s.id; });
    // At the very bottom, highlight the last section
    if (window.innerHeight + y >= document.documentElement.scrollHeight - 4) current = sections[sections.length - 1]?.id;

    links.forEach((l) => {
      const active = l.getAttribute('href') === `#${current}`;
      l.classList.toggle('is-active', active);
      if (active) l.setAttribute('aria-current', 'true'); else l.removeAttribute('aria-current');
    });
    ticking = false;
  };

  window.addEventListener('scroll', () => {
    if (!ticking) { requestAnimationFrame(update); ticking = true; }
  }, { passive: true });
  update();

  toTop && toTop.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  });
}

/* ---------- Scroll reveal with IntersectionObserver ---------- */
function initReveal() {
  const items = $$('.reveal');
  if (!('IntersectionObserver' in window) || prefersReducedMotion) {
    items.forEach((el) => el.classList.add('is-visible'));
    return;
  }

  // Stagger siblings that share a parent
  const groups = new Map();
  items.forEach((el) => {
    const list = groups.get(el.parentElement) || [];
    list.push(el);
    groups.set(el.parentElement, list);
  });
  groups.forEach((list) => list.forEach((el, i) => el.style.setProperty('--delay', `${Math.min(i * 0.07, 0.42)}s`)));

  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

  items.forEach((el) => io.observe(el));
}

/* ---------- Typing animation for professional titles ---------- */
function initTyping() {
  const el = $('#typed');
  if (!el || prefersReducedMotion) return;

  const titles = [
    'Backend & .NET Developer',
    'ASP.NET Core Engineer',
    'REST API Builder',
    'System Design & Clean Architecture',
  ];
  let t = 0;
  let i = titles[0].length;
  let deleting = true;

  const tick = () => {
    const word = titles[t];
    el.textContent = word.slice(0, i);

    let delay = deleting ? 38 : 75;
    if (!deleting && i === word.length) { deleting = true; delay = 2200; }
    else if (deleting && i === 0) { deleting = false; t = (t + 1) % titles.length; delay = 350; }
    else { i += deleting ? -1 : 1; }

    setTimeout(tick, delay);
  };
  setTimeout(tick, 2600); // let the first title sit before cycling
}

/* ---------- Animated stat counters ---------- */
function initCounters() {
  const nums = $$('[data-count]');
  if (!nums.length || !('IntersectionObserver' in window) || prefersReducedMotion) return;

  const animate = (el) => {
    const end = parseInt(el.dataset.count, 10) || 0;
    const suffix = el.dataset.suffix || '';
    const start = performance.now();
    const dur = 1200;
    const step = (now) => {
      const p = Math.min((now - start) / dur, 1);
      el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))) + suffix;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { animate(e.target); io.unobserve(e.target); } });
  }, { threshold: 0.6 });
  nums.forEach((n) => io.observe(n));
}

/* ---------- Card spotlight that follows the cursor ---------- */
function initSpotlight() {
  if (!window.matchMedia('(hover: hover)').matches) return;
  $$('.card').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - r.left}px`);
      card.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  });
}

/* ---------- Project filtering ---------- */
function initProjectFilters() {
  const buttons = $$('.filter');
  const projects = $$('.project');
  const empty = $('#projects-empty');
  if (!buttons.length) return;

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const f = btn.dataset.filter;
      buttons.forEach((b) => {
        const on = b === btn;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', String(on));
      });

      let shown = 0;
      projects.forEach((p) => {
        const match = f === 'all' || (p.dataset.tags || '').split(' ').includes(f);
        p.classList.toggle('is-hidden', !match);
        if (match) {
          shown++;
          p.classList.add('is-visible'); // make sure revealed cards stay visible
        }
      });
      if (empty) empty.hidden = shown > 0;
    });
  });
}

/* ---------- Gallery helper: auto-advance, dots and swipe for one gallery ---------- */
function initGalleryEl(gallery) {
  const imgs = $$('.gallery__img', gallery);
  const dots = $$('.gallery__dot', gallery);
  if (imgs.length < 2) return;

  let index = 0;
  let timer;
  const go = (n) => {
    index = (n + imgs.length) % imgs.length;
    imgs.forEach((img, i) => img.classList.toggle('is-active', i === index));
    dots.forEach((d, i) => {
      d.classList.toggle('is-active', i === index);
      d.setAttribute('aria-selected', String(i === index));
    });
  };
  const stop = () => clearInterval(timer);
  const start = () => {
    if (prefersReducedMotion) return;
    stop();
    timer = setInterval(() => go(index + 1), 3800);
  };

  dots.forEach((d, i) => d.addEventListener('click', (e) => { e.stopPropagation(); go(i); start(); }));
  gallery.addEventListener('mouseenter', stop);
  gallery.addEventListener('mouseleave', start);

  let x0 = null;
  gallery.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  gallery.addEventListener('touchend', (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 40) { go(index + (dx < 0 ? 1 : -1)); start(); }
    x0 = null;
  });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop()), { threshold: 0.3 }).observe(gallery);
  } else {
    start();
  }
}

/* ---------- Screenshot gallery (auto-advance + dots + swipe) ---------- */
function initGalleries() {
  $$('[data-gallery]').forEach(initGalleryEl);
}

/* ---------- Copy email to clipboard ---------- */
function initCopy() {
  $$('[data-copy]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const value = btn.dataset.copy;
      try {
        await navigator.clipboard.writeText(value);
        showToast('Email copied to clipboard');
      } catch (err) {
        // Fallback for browsers / file:// pages without clipboard permission
        const ta = document.createElement('textarea');
        ta.value = value;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand && document.execCommand('copy');
        ta.remove();
        showToast(ok ? 'Email copied to clipboard' : value);
      }
    });
  });
}

/* ---------- Contact form validation & submit ---------- */
function initContactForm() {
  const form = $('#contact-form');
  if (!form) return;

  const EMAIL = 'mohamedmsalehh@gmail.com';
  const status = $('#form-status');
  const submit = $('#f-submit');
  const counter = $('#f-counter');
  const message = $('#f-message');

  // Validation rules per field
  const rules = {
    name: (v) => (v.length < 2 ? 'Please enter your name (at least 2 characters).' : ''),
    email: (v) => (!v ? 'Please enter your email address.'
      : !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? 'That email address doesn’t look right.' : ''),
    subject: (v) => (v.length < 3 ? 'Please add a short subject.' : ''),
    message: (v) => (v.length < 20 ? `Message is a bit short — ${20 - v.length} more character(s), please.` : ''),
  };

  const validateField = (input) => {
    const rule = rules[input.name];
    if (!rule) return true;
    const error = rule(input.value.trim());
    const field = input.closest('.field');
    const errEl = $(`#${input.id}-err`);
    field.classList.toggle('is-invalid', !!error);
    field.classList.toggle('is-valid', !error);
    input.setAttribute('aria-invalid', String(!!error));
    if (errEl) {
      errEl.textContent = error;
      input.setAttribute('aria-describedby', errEl.id);
    }
    return !error;
  };

  const inputs = $$('input[name], textarea[name]', form).filter((el) => rules[el.name]);
  inputs.forEach((input) => {
    input.addEventListener('blur', () => { if (input.value) validateField(input); });
    input.addEventListener('input', () => {
      if (input.closest('.field').classList.contains('is-invalid')) validateField(input);
    });
  });

  if (message && counter) {
    const updateCount = () => { counter.textContent = `${message.value.length} of ${message.maxLength}`; };
    message.addEventListener('input', updateCount);
    updateCount();
  }

  const setStatus = (text, type) => {
    status.textContent = text;
    status.className = `form__status${type ? ` is-${type}` : ''}`;
  };

  const setLoading = (loading) => {
    submit.disabled = loading;
    const label = $('.btn__label', submit);
    if (label) label.textContent = loading ? 'Sending…' : 'Send message';
  };

  // Fallback: open the visitor's email client with the message pre-filled
  const openMail = (data) => {
    const body = `${data.get('message')}\n\n— ${data.get('name')} (${data.get('email')})`;
    const href = `mailto:${EMAIL}?subject=${encodeURIComponent(data.get('subject'))}&body=${encodeURIComponent(body)}`;
    window.location.href = href;
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    setStatus('', '');

    const allValid = inputs.map(validateField).every(Boolean);
    if (!allValid) {
      const firstBad = inputs.find((i) => i.getAttribute('aria-invalid') === 'true');
      firstBad && firstBad.focus();
      setStatus('Please fix the highlighted fields.', 'err');
      return;
    }

    const data = new FormData(form);
    if (data.get('bot-field')) return; // honeypot filled: silently ignore bots

    setLoading(true);
    const isHttp = location.protocol.startsWith('http');

    try {
      if (!isHttp) throw new Error('Local file: no form backend');
      // Netlify Forms endpoint (works when deployed on Netlify)
      const res = await fetch('/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(data).toString(),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      form.reset();
      inputs.forEach((i) => i.closest('.field').classList.remove('is-valid'));
      counter && (counter.textContent = `0 of ${message.maxLength}`);
      setStatus('Thanks! Your message was sent — I’ll get back to you soon.', 'ok');
      showToast('Message sent ✓');
    } catch (err) {
      // No form backend available (GitHub Pages, local file…): use the mail app instead
      console.info('[portfolio] Form backend unavailable, opening email client.', err.message);
      openMail(data);
      setStatus('Opening your email app to send the message…', 'ok');
    } finally {
      setLoading(false);
    }
  });
}

/* ---------- Animated background: drifting node network ---------- */
function initBackgroundCanvas() {
  const canvas = $('#bg-canvas');
  if (!canvas || prefersReducedMotion || !canvas.getContext) return;
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  let w = 0, h = 0, nodes = [], raf = null;
  const mouse = { x: -9999, y: -9999 };

  const colour = () => (document.documentElement.getAttribute('data-theme') === 'light' ? '234,88,12' : '255,140,50');

  const resize = () => {
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.round(Math.min(70, (w * h) / 22000));
    nodes = Array.from({ length: count }, () => ({
      x: Math.random() * w, y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.35, vy: (Math.random() - 0.5) * 0.35,
      r: Math.random() * 1.6 + 0.6,
    }));
  };

  const draw = () => {
    ctx.clearRect(0, 0, w, h);
    const c = colour();
    const max = 130;
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      n.x += n.vx; n.y += n.vy;
      if (n.x < 0 || n.x > w) n.vx *= -1;
      if (n.y < 0 || n.y > h) n.vy *= -1;

      // nodes gently move away from the cursor
      const mx = n.x - mouse.x, my = n.y - mouse.y, md = Math.hypot(mx, my);
      if (md < 120 && md > 0) { n.x += (mx / md) * 0.8; n.y += (my / md) * 0.8; }

      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${c},0.35)`;
      ctx.fill();

      for (let k = i + 1; k < nodes.length; k++) {
        const m = nodes[k];
        const d = Math.hypot(n.x - m.x, n.y - m.y);
        if (d < max) {
          ctx.strokeStyle = `rgba(${c},${(1 - d / max) * 0.12})`;
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(n.x, n.y); ctx.lineTo(m.x, m.y); ctx.stroke();
        }
      }
    }
    raf = requestAnimationFrame(draw);
  };

  window.addEventListener('resize', resize);
  window.addEventListener('pointermove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) cancelAnimationFrame(raf); else raf = requestAnimationFrame(draw);
  });
  resize();
  raf = requestAnimationFrame(draw);
}

/* ---------- Scroll progress bar + timeline fill ---------- */
function initScrollEffects() {
  const bar = $('#scroll-progress');
  const timeline = $('.timeline');
  let ticking = false;
  const update = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (bar) bar.style.setProperty('--p', max > 0 ? (window.scrollY / max).toFixed(4) : 0);
    if (timeline) {
      const r = timeline.getBoundingClientRect();
      const p = (window.innerHeight * 0.6 - r.top) / r.height;
      timeline.style.setProperty('--tl', Math.max(0, Math.min(1, p)).toFixed(3));
    }
    ticking = false;
  };
  window.addEventListener('scroll', () => { if (!ticking) { requestAnimationFrame(update); ticking = true; } }, { passive: true });
  window.addEventListener('resize', update);
  update();
}

/* ---------- Hero name: letters rise in one by one ---------- */
function initHeroLetters() {
  const title = $('.hero__title');
  if (!title || prefersReducedMotion) return;
  let index = 0;
  Array.from(title.childNodes).forEach((node) => {
    if (node.nodeType === Node.TEXT_NODE && node.textContent.trim()) {
      const frag = document.createDocumentFragment();
      [...node.textContent.trim()].forEach((ch) => {
        const span = document.createElement('span');
        span.className = 'char';
        span.textContent = ch;
        span.style.setProperty('--ci', index++);
        frag.appendChild(span);
      });
      if (/\s$/.test(node.textContent)) frag.appendChild(document.createTextNode(' '));
      node.replaceWith(frag);
    } else if (node.nodeType === Node.ELEMENT_NODE) {
      // keep the italic serif word whole so it rises as one piece
      node.classList.add('char');
      node.style.setProperty('--ci', index + 2);
    }
  });
  title.setAttribute('aria-label', 'Mohamed Mostafa');
}

/* ---------- Stagger indexes for tags and icons ---------- */
function initStaggerIndexes() {
  $$('.tags').forEach((list) => $$('li', list).forEach((li, i) => li.style.setProperty('--i', i)));
  $$('.skill-card__icon').forEach((icon, k) => icon.style.setProperty('--k', k));
}

/* ---------- Worked-with marquee: duplicate logos for a seamless loop ---------- */
function initMarquee() {
  const track = $('.marquee__track');
  if (!track) return;
  $$('li', track).forEach((li) => {
    const clone = li.cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    $$('a', clone).forEach((a) => a.setAttribute('tabindex', '-1'));
    track.appendChild(clone);
  });
}

/* ---------- Subtle 3D tilt on cards ---------- */
function initTilt() {
  if (prefersReducedMotion || !window.matchMedia('(hover: hover)').matches) return;
  $$('.project__media').forEach((el) => {
    el.classList.add('tilt');
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      el.style.transform = `perspective(1000px) rotateX(${(-y * 4).toFixed(2)}deg) rotateY(${(x * 5).toFixed(2)}deg) translateY(-6px)`;
    });
    el.addEventListener('pointerleave', () => { el.style.transform = ''; });
  });
}

/* ---------- Magnetic primary buttons ---------- */
function initMagnetic() {
  if (prefersReducedMotion || !window.matchMedia('(hover: hover)').matches) return;
  $$('.pill--solid, .social, .pill--arrow').forEach((btn) => {
    btn.addEventListener('pointermove', (e) => {
      const r = btn.getBoundingClientRect();
      const x = e.clientX - r.left - r.width / 2;
      const y = e.clientY - r.top - r.height / 2;
      btn.style.transform = `translate(${x * 0.15}px, ${y * 0.25}px)`;
    });
    btn.addEventListener('pointerleave', () => { btn.style.transform = ''; });
  });
}

/* ---------- Hero: fanned cards follow the pointer ---------- */
function initHeroParallax() {
  const hero = $('.hero');
  if (!hero || prefersReducedMotion || !window.matchMedia('(hover: hover)').matches) return;
  hero.addEventListener('pointermove', (e) => {
    const r = hero.getBoundingClientRect();
    hero.style.setProperty('--px', ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
    hero.style.setProperty('--py', ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
  });
  hero.addEventListener('pointerleave', () => { hero.style.setProperty('--px', 0); hero.style.setProperty('--py', 0); });
}

/* ---------- Project details pop-up (native <dialog>) ---------- */
function initProjectModal() {
  const modal = $('#project-modal');
  if (!modal || typeof modal.showModal !== 'function') return;
  const media = $('#modal-media');
  const content = $('#modal-content');
  let lastFocus = null;

  const close = () => {
    if (!modal.open) return;
    modal.classList.add('is-closing');
    setTimeout(() => { modal.classList.remove('is-closing'); modal.close(); }, prefersReducedMotion ? 0 : 230);
  };

  const open = (project) => {
    lastFocus = document.activeElement;
    media.innerHTML = '';
    content.innerHTML = '';
    const srcMedia = $('.project__media', project);
    if (srcMedia) {
      const clone = srcMedia.cloneNode(true);
      clone.removeAttribute('style');
      media.appendChild(clone);
      safeInit('modal gallery', () => initGalleryEl(clone));
    }
    const body = $('.project__body', project).cloneNode(true);
    const details = $('details', body);
    if (details) details.open = true;
    Array.from(body.children).forEach((el) => content.appendChild(el));
    const title = $('.project__title', content);
    if (title) title.id = 'modal-title';
    $$('.tags li', content).forEach((li) => { li.style.opacity = 1; li.style.transform = 'none'; });
    modal.showModal();
  };

  $$('.project').forEach((project) => {
    const links = $('.project__links', project);
    if (links) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pill pill--small project__details-btn';
      btn.innerHTML = 'Details <span class="pill__arrow" aria-hidden="true">+</span>';
      btn.addEventListener('click', () => open(project));
      links.prepend(btn);
    }
    const m = $('.project__media', project);
    if (m) {
      m.classList.add('project__open');
      m.addEventListener('click', (e) => { if (!e.target.closest('.gallery__dot')) open(project); });
    }
  });

  modal.addEventListener('click', (e) => {
    if (e.target === modal || e.target.closest('[data-close]')) close();
  });
  modal.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
  modal.addEventListener('close', () => { if (lastFocus) lastFocus.focus(); });
}

/* ---------- Footer year ---------- */
function initYear() {
  const el = $('#year');
  if (el) el.textContent = String(new Date().getFullYear());
}

/* ---------- Boot ---------- */
document.addEventListener('DOMContentLoaded', () => {
  safeInit('hero letters', initHeroLetters);
  safeInit('stagger', initStaggerIndexes);
  safeInit('marquee', initMarquee);
  safeInit('theme', initTheme);
  safeInit('mobile nav', initMobileNav);
  safeInit('smooth scroll', initSmoothScroll);
  safeInit('scroll state', initScrollState);
  safeInit('reveal', initReveal);
  safeInit('typing', initTyping);
  safeInit('counters', initCounters);
  safeInit('spotlight', initSpotlight);
  safeInit('project filters', initProjectFilters);
  safeInit('galleries', initGalleries);
  safeInit('copy', initCopy);
  safeInit('contact form', initContactForm);
  safeInit('year', initYear);
  safeInit('background', initBackgroundCanvas);
  safeInit('scroll effects', initScrollEffects);
  safeInit('magnetic', initMagnetic);
  safeInit('hero parallax', initHeroParallax);
  safeInit('project modal', initProjectModal);
});
