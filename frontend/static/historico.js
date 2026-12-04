(function () {
  // A interface mostra 50 itens por vez; o item extra serve apenas para detectar outra página.
  const pageSize = 50;
  const form = document.querySelector('#history-form');
  const rows = document.querySelector('#history-rows');
  const count = document.querySelector('#history-count');
  const moreButton = document.querySelector('#carregar-mais');
  const notice = document.querySelector('#history-notice');
  let offset = 0;
  let loaded = 0;
  let busy = false;

  function currentFilters() {
    const values = new FormData(form);
    return { data: values.get('data'), tipo_pessoa: values.get('tipo_pessoa'), movimento: values.get('movimento') };
  }
  function setNotice(message, kind) { ConectaDom.showMessage(notice, message, kind); }

  async function carregar(reset) {
    if (busy) return;
    if (reset) {
      offset = 0;
      loaded = 0;
      rows.replaceChildren(ConectaDom.emptyRow('Carregando histórico…'));
    }
    busy = true;
    moreButton.disabled = true;
    const filters = currentFilters();
    try {
      const resultado = await ConectaApi.listAccesses({ todos: 1, limite: pageSize + 1, offset, ...filters });
      if (!Array.isArray(resultado)) throw new Error('Resposta inválida do servidor ao carregar o histórico.');
      const page = resultado.slice(0, pageSize);
      ConectaDom.renderAccessRows(rows, page, 'Nenhum acesso encontrado com esses filtros.', offset > 0);
      loaded += page.length;
      offset += page.length;
      count.textContent = `${loaded} ${loaded === 1 ? 'registro carregado' : 'registros carregados'}${resultado.length > pageSize ? ' · há mais registros' : ''}`;
      moreButton.hidden = resultado.length <= pageSize;
      setNotice('', '');
      document.querySelector('#history-title').textContent = filters.data ? `Acessos de ${filters.data.split('-').reverse().join('/')}` : 'Todos os acessos';
    } catch (erro) {
      setNotice(erro.message, 'notice-error');
      moreButton.hidden = true;
    } finally {
      busy = false;
      moreButton.disabled = false;
    }
  }

  form.addEventListener('submit', (event) => { event.preventDefault(); carregar(true); });
  document.querySelector('#limpar-filtros').addEventListener('click', () => { form.reset(); carregar(true); });
  moreButton.addEventListener('click', () => carregar(false));
  ConectaPrefs.startAutoRefresh(() => carregar(true));
  carregar(true);
})();
