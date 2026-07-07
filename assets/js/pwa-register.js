// Registers the offline app shell when served over http(s).
(function () {
  'use strict';

  if (!('serviceWorker' in navigator)) return;

  window.addEventListener('load', function () {
    navigator.serviceWorker.register('./service-worker.js').catch(function (err) {
      console.warn('Service worker registration failed:', err);
    });
  });
})();
