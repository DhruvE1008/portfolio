import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { initHeroScene } from './scene.js';
import { initSkillsCloud } from './skills.js';

gsap.registerPlugin(ScrollTrigger);
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

/* ---------- smooth scroll ---------- */
const lenis = reduced ? null : new Lenis({ lerp: 0.09, smoothWheel: true });
if (lenis) {
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
const scrollTo = (target) => {
  const el = typeof target === 'string' ? $(target) : target;
  if (!el) return;
  lenis ? lenis.scrollTo(el, { offset: 0, duration: 1.4 }) : el.scrollIntoView({ behavior: 'smooth' });
};

/* ---------- three.js ---------- */
try { initHeroScene($('#bg')); } catch (e) { console.warn('WebGL unavailable', e); $('#bg').remove(); }
initSkillsCloud($('#skills-cloud'));

/* ---------- split text helpers ---------- */
const splitChars = (el) => {
  const words = el.textContent.trim().split(/\s+/);
  el.textContent = '';
  words.forEach((w, i) => {
    const wd = document.createElement('span');
    wd.className = 'wd';
    [...w].forEach((c) => {
      const s = document.createElement('span');
      s.className = 'ch'; s.textContent = c;
      wd.appendChild(s);
    });
    el.appendChild(wd);
    if (i < words.length - 1) el.appendChild(document.createTextNode(' '));
  });
  return $$('.ch', el);
};
const splitWords = (el) => {
  const words = el.textContent.trim().split(/\s+/);
  el.textContent = '';
  words.forEach((w, i) => {
    const s = document.createElement('span');
    s.className = 'w'; s.textContent = w;
    el.appendChild(s);
    if (i < words.length - 1) el.appendChild(document.createTextNode(' '));
  });
  return $$('.w', el);
};

/* ---------- loader: say the name, then open the page ---------- */
const heroChars = $$('.hero-word').flatMap(splitChars);
const loader = $('#loader');
const enterHero = () => {
  document.body.classList.remove('is-loading');
  lenis && lenis.start();
  gsap.to(heroChars, { y: 0, duration: 1.3, ease: 'expo.out', stagger: 0.035 });
  gsap.from('.hero-meta span, .hero-tag, .hero-cue', { opacity: 0, y: 12, duration: 1, ease: 'power3.out', stagger: 0.08, delay: 0.5 });
};
if (reduced) {
  loader.remove(); document.body.classList.remove('is-loading');
} else {
  lenis && lenis.stop();
  const first = splitChars($$('[data-loader-split]')[0]);
  const second = splitChars($$('[data-loader-split]')[1]);
  gsap.timeline({ defaults: { ease: 'expo.out' } })
    .to('#loader-bar-fill', { scaleX: 1, duration: 2.6, ease: 'power1.inOut' }, 0)
    .to(first, { y: 0, duration: 1.1, stagger: 0.06 }, 0.2)
    .to(second, { y: 0, duration: 1.1, stagger: 0.045 }, 0.55)
    .to('#loader-sub', { opacity: 1, duration: 0.6, ease: 'power2.out' }, 1.3)
    .to([...first, ...second], { y: '-110%', duration: 0.8, ease: 'expo.in', stagger: 0.02 }, 2.5)
    .to('#loader-sub', { opacity: 0, duration: 0.3 }, 2.5)
    .to(loader, { yPercent: -100, duration: 1, ease: 'expo.inOut', onStart: enterHero, onComplete: () => loader.remove() }, 2.9);
}

/* ---------- scroll progress ---------- */
gsap.to('#progress', { scaleX: 1, ease: 'none', scrollTrigger: { trigger: document.body, start: 'top top', end: 'bottom bottom', scrub: 0.3 } });

/* ---------- hero recedes on scroll ---------- */
if (!reduced) gsap.to('.hero-title', { yPercent: 28, opacity: 0.15, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

/* ---------- heading line masks ---------- */
$$('.split-lines').forEach((h) => {
  const lines = h.innerHTML.split(/<br\s*\/?>/i).map((l) => l.trim());
  h.innerHTML = lines.map((l) => `<span class="ln"><span>${l}</span></span>`).join('');
  if (reduced) return;
  gsap.to($$('.ln > span', h), { y: 0, duration: 1.1, ease: 'expo.out', stagger: 0.09, scrollTrigger: { trigger: h, start: 'top 85%' } });
});

/* ---------- section rules ---------- */
$$('.research, .experience, .skills, .contact').forEach((sec) => {
  const r = document.createElement('span'); r.className = 'rule'; sec.prepend(r);
  if (reduced) { r.style.transform = 'none'; return; }
  gsap.to(r, { scaleX: 1, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: sec, start: 'top 90%' } });
});

/* ---------- count-up figures ---------- */
$$('[data-count]').forEach((el) => {
  if (reduced) return;
  const target = parseFloat(el.dataset.count), dec = parseInt(el.dataset.decimals || '0', 10), suf = el.dataset.suffix || '';
  const o = { v: 0 };
  gsap.to(o, { v: target, duration: 1.6, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%' }, onUpdate: () => { el.textContent = o.v.toFixed(dec) + suf; } });
});

/* ---------- intro: words fill in with scroll ---------- */
const words = splitWords($('#intro-text'));
if (!reduced) {
  gsap.to(words, {
    opacity: 1, stagger: 0.04, ease: 'none',
    scrollTrigger: { trigger: '#intro-text', start: 'top 80%', end: 'bottom 45%', scrub: 0.6 },
  });
  gsap.to('#intro-photo', { y: -60, ease: 'none', scrollTrigger: { trigger: '.intro', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.fromTo('#intro-photo img', { clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0% 0 0 0)', duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '#intro-photo', start: 'top 80%' } });
  gsap.from('.intro-facts li', { opacity: 0, y: 20, duration: 0.9, ease: 'power3.out', stagger: 0.1, scrollTrigger: { trigger: '.intro-facts', start: 'top 85%' } });
}

/* ---------- work: horizontal scroll on wide screens ---------- */
const mm = gsap.matchMedia();
mm.add('(min-width: 901px) and (prefers-reduced-motion: no-preference)', () => {
  const track = $('#work-track');
  const distance = () => track.scrollWidth - window.innerWidth;
  const media = $$('.panel-media img', track);
  const parallax = () => {
    const vw = window.innerWidth;
    media.forEach((img) => {
      const r = img.parentElement.getBoundingClientRect();
      const rel = (r.left + r.width / 2 - vw / 2) / vw;   // -1 .. 1 across the viewport
      img.style.translate = `${(rel * -6).toFixed(2)}% 0`;
    });
  };
  gsap.to(track, {
    x: () => -distance(), ease: 'none',
    scrollTrigger: {
      trigger: '.work', pin: true, scrub: 0.8, anticipatePin: 1,
      end: () => '+=' + distance(), invalidateOnRefresh: true, onUpdate: parallax,
    },
  });
  parallax();
});

/* ---------- research: draw the line, light the steps ---------- */
const steps = $$('#steps li');
const path = $('#steps-path');
if (path && !reduced) {
  const len = 100;
  gsap.set(path, { strokeDasharray: len, strokeDashoffset: len });
  gsap.to(path, { strokeDashoffset: 0, ease: 'none', scrollTrigger: { trigger: '#steps', start: 'top 70%', end: 'bottom 55%', scrub: 0.5 } });
}
steps.forEach((li) => {
  ScrollTrigger.create({ trigger: li, start: 'top 68%', onEnter: () => li.classList.add('on'), onLeaveBack: () => li.classList.remove('on') });
});
if (reduced) steps.forEach((li) => li.classList.add('on'));

/* ---------- generic reveals ---------- */
$$('.research-head, .research-copy, .sec-head, .xp-row, .skills-cols > div, .contact-kicker, .contact-sub, .contact-links').forEach((el) => {
  if (reduced) return;
  el.classList.add('rv');
  gsap.to(el, { opacity: 1, y: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%' } });
});

/* ---------- contact: big link chars ---------- */
const emailChars = splitChars($('.contact-email'));
if (finePointer && !reduced) emailChars.forEach((ch) => {
  ch.addEventListener('pointerenter', () => gsap.fromTo(ch, { yPercent: 0 }, { yPercent: -16, duration: 0.22, ease: 'power2.out', yoyo: true, repeat: 1, overwrite: true }));
});
if (!reduced) {
  gsap.set(emailChars, { y: '110%' });
  gsap.to(emailChars, { y: 0, duration: 1.1, ease: 'expo.out', stagger: 0.03, scrollTrigger: { trigger: '.contact-email', start: 'top 85%' } });
}

/* ---------- experience accordion ---------- */
$$('.xp-toggle').forEach((btn) => {
  btn.addEventListener('click', () => {
    const open = btn.getAttribute('aria-expanded') === 'true';
    btn.setAttribute('aria-expanded', String(!open));
    setTimeout(() => ScrollTrigger.refresh(), 650);
  });
});

/* ---------- menu ---------- */
const menuBtn = $('#menu-btn'), menu = $('#menu');
const setMenu = (open) => {
  menu.classList.toggle('open', open);
  $('.top').classList.toggle('inverted', open);
  menuBtn.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-hidden', String(!open));
  if (lenis) open ? lenis.stop() : lenis.start();
  document.body.style.overflow = open ? 'hidden' : '';
};
menuBtn.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
$$('[data-scroll]').forEach((a) => {
  a.addEventListener('click', (e) => {
    const href = a.getAttribute('href');
    if (!href || !href.startsWith('#')) return;
    e.preventDefault();
    setMenu(false);
    setTimeout(() => scrollTo(href === '#top' ? 'body' : href), menu.classList.contains('open') ? 300 : 0);
  });
});

/* ---------- cursor label on media ---------- */
const cursor = $('#cursor'), cursorLabel = $('#cursor-label');
if (finePointer && !reduced) {
  let cx = 0, cy = 0, x = 0, y = 0;
  window.addEventListener('pointermove', (e) => { cx = e.clientX; cy = e.clientY; }, { passive: true });
  gsap.ticker.add(() => { x += (cx - x) * 0.18; y += (cy - y) * 0.18; cursor.style.translate = `${x}px ${y}px`; });
  $$('[data-cursor]').forEach((el) => {
    el.addEventListener('pointerenter', () => { cursorLabel.textContent = el.dataset.cursor; cursor.classList.add('on'); });
    el.addEventListener('pointerleave', () => cursor.classList.remove('on'));
  });
} else {
  cursor.remove();
}

/* ---------- clock ---------- */
const clock = $('#clock');
const fmt = new Intl.DateTimeFormat('en-NZ', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Pacific/Auckland' });
const tick = () => { clock.textContent = fmt.format(new Date()); };
tick(); setInterval(tick, 15000);
$('#year').textContent = new Date().getFullYear();

window.addEventListener('load', () => ScrollTrigger.refresh());
