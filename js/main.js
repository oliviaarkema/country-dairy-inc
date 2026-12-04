/* Country Dairy — Main JS */

// Fade sections up as they scroll into view
const revealEls = document.querySelectorAll('.reveal');
if (revealEls.length && 'IntersectionObserver' in window) {
  document.documentElement.classList.add('js');
  const io = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });
  revealEls.forEach((el, i) => {
    el.style.transitionDelay = `${(i % 6) * 60}ms`;
    io.observe(el);
  });
}

// Transparent → cream nav on scroll
// On pages with no hero, nav stays scrolled permanently
const navEl = document.querySelector('nav');
const hasHero = !!document.querySelector('.hero');

if (!hasHero) {
  navEl.classList.add('scrolled');
} else {
  window.addEventListener('scroll', () => {
    navEl.classList.toggle('scrolled', window.scrollY > 10);
  }, { passive: true });
}

// Mobile nav toggle
const navToggle = document.getElementById('navToggle');
const navDrawer = document.getElementById('navDrawer');

if (navToggle && navDrawer) {
  navToggle.addEventListener('click', () => {
    const open = navToggle.classList.toggle('open');
    navDrawer.classList.toggle('open', open);
    navToggle.setAttribute('aria-expanded', open);
    document.body.style.overflow = open ? 'hidden' : '';
  });

  // Close drawer on link click
  navDrawer.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
      navToggle.classList.remove('open');
      navDrawer.classList.remove('open');
      navToggle.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
    });
  });

  // Close on outside tap
  document.addEventListener('click', e => {
    if (!navToggle.contains(e.target) && !navDrawer.contains(e.target)) {
      navToggle.classList.remove('open');
      navDrawer.classList.remove('open');
      navToggle.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
    }
  });
}

// Package size viewers (Milk, Egg Nog): one size at a time.
// Hovering the photo runs through every size; the size buttons jump to one; phones can swipe.
document.querySelectorAll('.pkg-carousel').forEach(carousel => {
  const track = carousel.querySelector('.pkg-track');
  const slides = [...track.children];
  if (slides.length < 2) return;
  const instant = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let current = 0, timer;

  const sizes = document.createElement('div');
  sizes.className = 'pkg-sizes';
  const buttons = slides.map((slide, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = slide.querySelector('figcaption').textContent;
    button.setAttribute('aria-label', 'Show ' + slide.querySelector('img').alt);
    button.addEventListener('click', () => { stop(); show(i); });
    button.addEventListener('mouseenter', () => { stop(); show(i); });
    sizes.append(button);
    return button;
  });
  carousel.append(sizes);

  const mark = () => buttons.forEach((b, i) => b.setAttribute('aria-pressed', i === current));
  function show(i) {
    current = (i + slides.length) % slides.length;
    track.scrollTo({ left: current * track.clientWidth, behavior: instant ? 'auto' : 'smooth' });
    mark();
  }
  function stop() { clearInterval(timer); }

  track.addEventListener('scroll', () => {
    const i = Math.round(track.scrollLeft / track.clientWidth);
    if (i !== current) { current = i; mark(); }
  }, { passive: true });
  track.addEventListener('mouseenter', () => {
    stop();
    show(current + 1);
    timer = setInterval(() => show(current + 1), 1400);
  });
  track.addEventListener('mouseleave', stop);
  mark();
});

// Nutrition labels: click one to see it large; close with the X, Esc, or a click outside
const labels = document.querySelectorAll('.nutrition-grid img');
if (labels.length && window.HTMLDialogElement) {
  const zoom = document.createElement('dialog');
  zoom.className = 'label-zoom';
  zoom.innerHTML = '<img alt="" /><button type="button" class="label-zoom-close" aria-label="Close">' +
    '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13"/></svg></button>';
  document.body.append(zoom);
  const big = zoom.querySelector('img');
  zoom.querySelector('.label-zoom-close').addEventListener('click', () => zoom.close());
  zoom.addEventListener('click', e => { if (e.target === zoom) zoom.close(); });

  labels.forEach(img => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'label-zoom-btn';
    button.setAttribute('aria-label', 'Enlarge: ' + img.alt);
    img.replaceWith(button);
    button.append(img);
    button.addEventListener('click', () => {
      big.src = img.src;
      big.alt = img.alt;
      zoom.showModal();
    });
  });
}

// Phones: hide the floating Find a Store button once the Find Us section or the footer is on screen
const stickyFind = document.querySelector('.sticky-find');
if (stickyFind && 'IntersectionObserver' in window) {
  const onScreen = new Set();
  const watch = new IntersectionObserver(entries => {
    entries.forEach(e => e.isIntersecting ? onScreen.add(e.target) : onScreen.delete(e.target));
    stickyFind.classList.toggle('away', onScreen.size > 0);
  });
  document.querySelectorAll('#find, footer').forEach(el => watch.observe(el));
}

// Footer copyright year, kept current without hardcoding it
document.querySelectorAll('.js-year').forEach(el => {
  el.textContent = new Date().getFullYear();
});
