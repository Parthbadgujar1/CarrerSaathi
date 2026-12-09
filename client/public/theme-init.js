// Applies the saved theme before React loads so there is no flash of the wrong theme.
(function () {
  try {
    var raw = localStorage.getItem('cs-theme');
    var t = raw && raw.charAt(0) === '"' ? JSON.parse(raw) : raw;
    if (t === 'light' || t === 'dark') document.documentElement.setAttribute('data-theme', t);
  } catch (e) {
    /* storage unavailable — fall back to system preference */
  }
})();
