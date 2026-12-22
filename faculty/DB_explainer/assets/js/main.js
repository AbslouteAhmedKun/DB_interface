/* Starts every registered widget after the DOM is ready. */
(function (App) {
  'use strict';

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => App.start());
  } else {
    App.start();
  }
})(window.DBGuide);
