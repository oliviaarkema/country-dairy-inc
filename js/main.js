/* Country Dairy — Main JS */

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
