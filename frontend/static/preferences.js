(function () {
  // Preferências são locais a este navegador e têm padrões seguros se o storage falhar.
  const defaults = { theme: 'system', dashboardLimit: '10', refreshSeconds: '0' };
  const keys = { theme: 'conecta.theme', dashboardLimit: 'conecta.dashboardLimit', refreshSeconds: 'conecta.refreshSeconds' };

  function get(name) {
    try { return localStorage.getItem(keys[name]) || defaults[name]; }
    catch (_) { return defaults[name]; }
  }

  function set(name, value) {
    try { localStorage.setItem(keys[name], value); } catch (_) { /* Preferências continuam válidas nesta sessão. */ }
  }

  function applyTheme(theme) {
    const isDark = theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.dataset.theme = isDark ? 'dark' : 'light';
    document.documentElement.style.colorScheme = isDark ? 'dark' : 'light';
  }

  function startAutoRefresh(callback) {
    const seconds = Number(get('refreshSeconds'));
    // Aceita somente os intervalos oferecidos pela interface; nunca cria polling contínuo.
    if (![60, 300].includes(seconds)) return function () {};
    const timer = window.setInterval(function () {
      Promise.resolve().then(callback).catch(function () {});
    }, seconds * 1000);
    return function stopAutoRefresh() { window.clearInterval(timer); };
  }

  applyTheme(get('theme'));
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () {
    if (get('theme') === 'system') applyTheme('system');
  });

  window.ConectaPrefs = { defaults, get, set, applyTheme, startAutoRefresh };
})();
