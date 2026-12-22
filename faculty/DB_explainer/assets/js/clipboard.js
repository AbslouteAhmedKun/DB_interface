/* Copy buttons: event delegation for code blocks. */
(function (App) {
  'use strict';

  function fallbackCopy(text, done) {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    try {
      document.execCommand('copy');
      done();
    } catch (error) {
      /* Clipboard access can fail in restricted browsers. */
    }
    document.body.removeChild(area);
  }

  function initCopy() {
    document.addEventListener('click', (event) => {
      const button = event.target.closest('[data-copy]');
      if (!button) return;
      const block = button.closest('.code-block');
      const code = block ? block.querySelector('code') : null;
      if (!code) return;
      const text = code.textContent;
      const done = () => {
        const old = button.textContent;
        button.textContent = 'Copied';
        setTimeout(() => { button.textContent = old; }, 1400);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done).catch(() => fallbackCopy(text, done));
      } else {
        fallbackCopy(text, done);
      }
    });
  }

  App.registerWidget('copy', initCopy);
})(window.DBGuide);
