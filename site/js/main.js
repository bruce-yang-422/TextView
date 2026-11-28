// 字讀 TextView — 網站互動與輔助模組（主題記憶、捲動進度、區塊高亮、漸入動畫、複製與行動選單）
import { initDemo } from './demo.js';

const THEME_STORAGE_KEY = 'textview-site:theme';

function initSiteTheme() {
  const root = document.documentElement;
  const swatches = document.querySelectorAll('.site-theme-picker .swatch-btn');

  function applyTheme(theme, persist = false) {
    const valid = ['light', 'sepia', 'dark'].includes(theme) ? theme : 'light';
    root.dataset.siteTheme = valid;
    swatches.forEach(btn => btn.setAttribute('aria-pressed', String(btn.dataset.theme === valid)));
    if (persist) {
      try { localStorage.setItem(THEME_STORAGE_KEY, valid); } catch {}
    }
  }

  let saved = null;
  try { saved = localStorage.getItem(THEME_STORAGE_KEY); } catch {}
  if (saved) {
    applyTheme(saved, false);
  } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    applyTheme('dark', false);
  }

  swatches.forEach(btn => {
    btn.addEventListener('click', () => applyTheme(btn.dataset.theme, true));
  });
}

function initScrollUX() {
  const header = document.querySelector('.site-header');
  const progressBar = document.getElementById('read-progress-bar');
  const backToTop = document.getElementById('back-to-top');

  function updateOnScroll() {
    const scrollY = window.scrollY;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = maxScroll > 0 ? Math.min(100, Math.max(0, (scrollY / maxScroll) * 100)) : 0;

    if (progressBar) progressBar.style.width = `${ratio}%`;
    if (header) header.classList.toggle('scrolled', scrollY > 12);
    if (backToTop) backToTop.classList.toggle('visible', scrollY > 520);
  }

  let ticking = false;
  window.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      updateOnScroll();
      ticking = false;
    });
  }, { passive: true });

  updateOnScroll();

  if (backToTop) {
    backToTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }
}

function initMobileMenu() {
  const btn = document.getElementById('mobile-menu-btn');
  const drawer = document.getElementById('mobile-drawer');
  if (!btn || !drawer) return;

  function setOpen(open) {
    drawer.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', String(open));
  }

  btn.addEventListener('click', () => setOpen(!drawer.classList.contains('open')));
  drawer.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => setOpen(false));
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && drawer.classList.contains('open')) {
      setOpen(false);
      btn.focus();
    }
  });
}

function initScrollSpy() {
  const navLinks = Array.from(document.querySelectorAll('.nav-links a[href^="#"]'));
  if (!navLinks.length || !('IntersectionObserver' in window)) return;

  const sections = navLinks
    .map(link => document.querySelector(link.getAttribute('href')))
    .filter(Boolean);

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const id = `#${entry.target.id}`;
      navLinks.forEach(link => {
        if (link.getAttribute('href') === id) {
          link.setAttribute('aria-current', 'location');
        } else {
          link.removeAttribute('aria-current');
        }
      });
    }
  }, { rootMargin: '-25% 0px -60% 0px', threshold: 0.05 });

  sections.forEach(sec => observer.observe(sec));
}

function initScrollReveal() {
  const targets = document.querySelectorAll('[data-reveal]');
  if (!targets.length) return;

  if (!('IntersectionObserver' in window)) {
    targets.forEach(el => el.classList.add('is-visible'));
    return;
  }

  document.documentElement.classList.add('js-enabled');
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    }
  }, { rootMargin: '0px 0px -40px 0px', threshold: 0.08 });

  targets.forEach(el => observer.observe(el));
}

function initInstallTabs() {
  const tabs = Array.from(document.querySelectorAll('[data-install-tab]'));
  const panelZip = document.getElementById('panel-install-zip');
  const panelSrc = document.getElementById('panel-install-src');
  if (!tabs.length || !panelZip || !panelSrc) return;

  function activate(tab) {
    const isZip = tab.dataset.installTab === 'zip';
    tabs.forEach(t => {
      const selected = t === tab;
      t.setAttribute('aria-selected', String(selected));
      t.tabIndex = selected ? 0 : -1;
    });
    panelZip.hidden = !isZip;
    panelSrc.hidden = isZip;
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => activate(tab));
    tab.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      const next = tabs[(index + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
      activate(next);
      next.focus();
    });
  });
}

function initCopyButtons() {
  document.querySelectorAll('[data-copy]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const text = btn.dataset.copy;
      const original = btn.textContent;
      let copied = false;

      if (navigator.clipboard && navigator.clipboard.writeText) {
        try {
          await navigator.clipboard.writeText(text);
          copied = true;
        } catch {}
      }
      if (!copied) {
        const temp = document.createElement('textarea');
        temp.value = text;
        temp.setAttribute('readonly', '');
        temp.style.position = 'fixed';
        temp.style.opacity = '0';
        document.body.appendChild(temp);
        temp.select();
        try { copied = document.execCommand('copy'); } catch {}
        temp.remove();
      }

      btn.textContent = copied ? '已複製 ✓' : '請手動複製';
      setTimeout(() => { btn.textContent = original; }, 1600);
    });
  });
}

initSiteTheme();
initScrollUX();
initMobileMenu();
initScrollSpy();
initScrollReveal();
initInstallTabs();
initCopyButtons();
initDemo();
