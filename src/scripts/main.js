import './benefit-tabs.js';
import './testimonials.js';
import { bindCardAction, bindDisclosureCard } from './card-actions.js';

for (const disclosure of document.querySelectorAll('.career-disclosure')) {
  bindDisclosureCard(disclosure.closest('article'), disclosure);
}
for (const card of document.querySelectorAll('.offer-grid > .offer-card')) {
  const link = card.querySelector('.offer-content > a.text-link');
  if (link) bindCardAction(card, () => link.click());
}
import './domain-dialogs.js';
import { initializeSubmenu } from './navigation.js';
import './organization-carousel.js';
import './consent-ui.js';
import './analytics.js';
import { initializeContact } from './contact.js';

const posts = document.querySelector('[data-posts]');
if (posts) import('./resources.js').then(({ loadPosts }) => loadPosts(posts));

const menu = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#navigation');
const closeSubmenu = initializeSubmenu(navigation);
function closeMenu() {
  closeSubmenu();
  menu.setAttribute('aria-expanded', 'false');
  menu.setAttribute('aria-label', 'Ouvrir le menu');
  navigation.classList.remove('is-open');
}
menu.addEventListener('click', () => {
  const open = menu.getAttribute('aria-expanded') !== 'true';
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
  navigation.classList.toggle('is-open', open);
  if (!open) closeSubmenu();
});
navigation.addEventListener('click', (event) => {
  if (event.target.closest('a')) closeMenu();
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    closeMenu();
    menu.focus();
  }
});
document.addEventListener('click', (event) => {
  if (!event.target.closest('.site-header')) closeMenu();
});
matchMedia('(min-width: 1200px)').addEventListener('change', closeMenu);

const motion = matchMedia('(prefers-reduced-motion: reduce)');
let observer;
function initializeReveals() {
  observer?.disconnect();
  const sections = document.querySelectorAll('.section-heading, .principles article, .steps article');
  sections.forEach((section) => section.classList.remove('reveal-ready', 'is-visible'));
  if (motion.matches || !('IntersectionObserver' in window)) return;
  observer = new IntersectionObserver((entries) => {
    entries.forEach(({ target, isIntersecting }) => {
      if (isIntersecting) {
        target.classList.add('is-visible');
        observer.unobserve(target);
      }
    });
  }, { threshold: 0.08 });
  sections.forEach((section) => {
    if (section.getBoundingClientRect().top > window.innerHeight) {
      section.classList.add('reveal-ready');
      observer.observe(section);
    }
  });
}
initializeReveals();
motion.addEventListener('change', initializeReveals);
initializeContact();

// Only the homepage owns a carousel. Deferred images never block the first scene.
const hero = document.querySelector('[data-hero-carousel]');
if (hero) {
  const slides = [...hero.querySelectorAll('.hero-scene')];
  const controls = hero.querySelector('.hero-controls');
  const dots = [...controls.querySelectorAll('[data-slide]')];
  let index = 0, timer, visible = true, request = 0;
  const load = async (i) => {
    const img = slides[i].querySelector('img');
    if (img.dataset.src) {
      img.srcset = img.dataset.srcset;
      img.src = img.dataset.src;
      delete img.dataset.src;
    }
    await img.decode();
  };
  const schedule = () => {
    clearTimeout(timer);
    if (visible && !document.hidden && !motion.matches) timer = setTimeout(() => show((index + 1) % slides.length), 5000);
  };
  const show = async (next) => {
    const token = ++request;
    clearTimeout(timer);
    try { await load(next); } catch { schedule(); return; }
    if (token !== request) return;
    slides[index].classList.remove('is-active');
    index = next;
    slides[index].classList.add('is-active');
    dots.forEach((dot, i) => dot.setAttribute('aria-pressed', String(i === index)));
    schedule();
  };
  motion.addEventListener('change', () => { ++request; schedule(); });
  dots.forEach((dot, i) => dot.addEventListener('click', () => show(i)));
  document.addEventListener('visibilitychange', schedule);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; schedule(); }).observe(hero);
  controls.hidden = false;
  schedule();
}

// A single animation frame per scroll; reduced motion keeps every image still.
const depthLayers = [...document.querySelectorAll('.hero-scenes, .page-hero-background, .landscape-depth, .approach-depth, .photo-depth img, .offer-image img, .editorial-split .editorial-illustration img, .editorial-card-image img')];
let depthFrame = 0;
function paintDepth() {
  depthFrame = 0;
  depthLayers.forEach(layer => {
    const rect = layer.parentElement.getBoundingClientRect();
    const contentPhoto = layer.matches(".photo-depth img, .offer-image img, .approach-depth, .editorial-split .editorial-illustration img, .editorial-card-image img");
    const distance = contentPhoto || layer.matches(".landscape-depth") ? (window.innerHeight - rect.height) / 2 - rect.top : -rect.top;
    const limit = contentPhoto ? 18 : 36;
    const offset = motion.matches ? 0 : Math.min(limit, Math.max(-limit, distance * .09));
    layer.style.setProperty('--depth-y', `${offset.toFixed(2)}px`);
  });
}
function requestDepth() {
  if (!depthFrame) depthFrame = requestAnimationFrame(paintDepth);
}
window.addEventListener('scroll', requestDepth, { passive: true });
window.addEventListener('resize', requestDepth, { passive: true });
motion.addEventListener('change', requestDepth);
paintDepth();

// The header overlays the hero at entry and becomes a paper surface on scroll.
const siteHeader = document.querySelector('.site-header');
// Keep page offsets stable while the desktop submenu extends the header.
const headerRow = siteHeader.querySelector('.header-inner');
const measureSiteHeader = () => document.documentElement.style.setProperty('--header-height', `${headerRow.getBoundingClientRect().height}px`);
new ResizeObserver(measureSiteHeader).observe(headerRow);
measureSiteHeader();
const updateHeaderSurface = () => {
  const scrolled = window.scrollY > 16;
  siteHeader.classList.toggle('is-scrolled', scrolled);
  document.documentElement.classList.toggle('header-scrolled', scrolled);
};
window.addEventListener('scroll', updateHeaderSurface, { passive: true });
updateHeaderSurface();
window.addEventListener('pageshow', updateHeaderSurface);

