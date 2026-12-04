(function () {
  const theme = document.querySelector('#setting-theme');
  const limit = document.querySelector('#setting-limit');
  const refresh = document.querySelector('#setting-refresh');
  const notice = document.querySelector('#settings-notice');

  theme.value = ConectaPrefs.get('theme');
  limit.value = ConectaPrefs.get('dashboardLimit');
  refresh.value = ConectaPrefs.get('refreshSeconds');

  function saved() {
    notice.textContent = 'Configuração salva neste navegador.';
    notice.className = 'notice notice-success';
  }

  // Cada controle salva imediatamente; as preferências não são enviadas ao servidor.
  theme.addEventListener('change', () => { ConectaPrefs.set('theme', theme.value); ConectaPrefs.applyTheme(theme.value); saved(); });
  limit.addEventListener('change', () => { ConectaPrefs.set('dashboardLimit', limit.value); saved(); });
  refresh.addEventListener('change', () => { ConectaPrefs.set('refreshSeconds', refresh.value); saved(); });
  document.querySelector('#restaurar-padroes').addEventListener('click', () => {
    Object.entries(ConectaPrefs.defaults).forEach(([key, value]) => ConectaPrefs.set(key, value));
    theme.value = ConectaPrefs.defaults.theme;
    limit.value = ConectaPrefs.defaults.dashboardLimit;
    refresh.value = ConectaPrefs.defaults.refreshSeconds;
    ConectaPrefs.applyTheme(theme.value);
    saved();
  });
})();
