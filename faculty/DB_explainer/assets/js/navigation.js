/* Mobile navigation and sidebar scroll spy. */
(function (App) {
  'use strict';

  const { $, $$ } = App;
  const MOBILE_VIEWPORT = '(max-width: 1024px)';

  function initNav() {
    const toggle = $('#nav-toggle');
    const overlay = $('#nav-overlay');

    const close = () => {
      document.body.classList.remove('nav-open');
      if (toggle) toggle.setAttribute('aria-expanded', 'false');
      if (overlay) overlay.hidden = true;
    };
    const open = () => {
      document.body.classList.add('nav-open');
      if (toggle) toggle.setAttribute('aria-expanded', 'true');
      if (overlay) overlay.hidden = false;
    };

    if (toggle) {
      toggle.addEventListener('click', () => {
        if (document.body.classList.contains('nav-open')) close();
        else open();
      });
    }
    if (overlay) overlay.addEventListener('click', close);
    $$('.toc-link').forEach((link) => link.addEventListener('click', close));
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') close();
    });

    const links = $$('.toc-link');
    const sectionLinks = new Map();
    links.forEach((link) => {
      const id = (link.getAttribute('href') || '').replace('#', '');
      const section = document.getElementById(id);
      if (section) sectionLinks.set(section, link);
    });
    if (!('IntersectionObserver' in window) || !sectionLinks.size) return;

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        links.forEach((link) => link.classList.remove('active'));
        const activeLink = sectionLinks.get(entry.target);
        if (!activeLink) return;
        activeLink.classList.add('active');
        if (window.matchMedia(MOBILE_VIEWPORT).matches) return;
        // Keep the active item visible in the sidebar without scrolling the page.
        const box = activeLink.closest('.sidebar');
        if (!box) return;
        const top = activeLink.offsetTop;
        if (top < box.scrollTop + 40 || top > box.scrollTop + box.clientHeight - 60) {
          box.scrollTo({ top: Math.max(0, top - box.clientHeight / 2), behavior: 'smooth' });
        }
      });
    }, { rootMargin: '-18% 0px -68% 0px', threshold: 0 });
    sectionLinks.forEach((_, section) => observer.observe(section));
  }

  App.registerWidget('nav', initNav);
})(window.DBGuide);
