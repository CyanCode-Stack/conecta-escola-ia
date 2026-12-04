(function () {
  const form = document.querySelector('#announcement-form');
  const list = document.querySelector('#announcement-list');
  const notice = document.querySelector('#announcement-notice');
  const messageField = document.querySelector('#announcement-message');
  const audioField = document.querySelector('#announcement-audio');
  const audience = document.querySelector('#announcement-audience');
  const classWrap = document.querySelector('#announcement-class-wrap');
  const classSelect = document.querySelector('#announcement-class');
  const count = document.querySelector('#message-count');

  function show(message, kind) { ConectaDom.showMessage(notice, message, kind); }
  // Leitura em voz alta usa o navegador; não envia nem grava um arquivo de áudio.
  function speak(message) {
    if (!('speechSynthesis' in window)) {
      show('A leitura em voz alta não está disponível neste navegador.', 'notice-error');
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(message);
    utterance.lang = 'pt-BR';
    window.speechSynthesis.speak(utterance);
  }
  // O mural usa nós DOM e textContent para que conteúdo salvo seja sempre texto literal.
  function render(items) {
    if (!Array.isArray(items) || !items.length) {
      const empty = document.createElement('p');
      empty.className = 'management-empty';
      empty.textContent = 'Nenhum comunicado salvo ainda.';
      list.replaceChildren(empty);
      return;
    }
    const fragment = document.createDocumentFragment();
    items.forEach((item) => {
      const article = document.createElement('article');
      article.className = 'announcement-card';
      const header = document.createElement('div');
      header.className = 'announcement-card-heading';
      const title = document.createElement('h3');
      title.textContent = item.titulo || 'Comunicado';
      const date = document.createElement('time');
      date.textContent = item.criado_em || '';
      const message = document.createElement('p');
      message.className = 'announcement-copy';
      message.textContent = item.mensagem || '';
      const button = document.createElement('button');
      button.className = 'button button-quiet listen-button';
      button.type = 'button';
      button.textContent = '▶ Ouvir em voz alta';
      button.setAttribute('aria-label', `Ouvir comunicado: ${item.titulo || 'Comunicado'}`);
      button.addEventListener('click', () => speak(`${item.titulo || ''}. ${item.mensagem || ''}`));
      header.append(title, date);
      article.append(header, message, button);
      if (item.audio) {
        const audioNote = document.createElement('p');
        audioNote.className = 'field-hint';
        audioNote.textContent = 'Este comunicado possui um áudio salvo. A reprodução depende da rota de mídia do backend.';
        article.append(audioNote);
      }
      fragment.append(article);
    });
    list.replaceChildren(fragment);
  }
  async function loadClasses() {
    try {
      const classes = await ConectaApi.listClasses();
      ConectaDom.renderClassOptions(classSelect, classes);
    } catch (_) {
      classSelect.replaceChildren(new Option('Não foi possível carregar as turmas', ''));
    }
  }
  async function load() {
    try { render(await ConectaApi.listAnnouncements()); }
    catch (error) {
      list.replaceChildren();
      show(error.message, 'notice-error');
    }
  }

  messageField.addEventListener('input', () => { count.textContent = `${messageField.value.length} / 4000`; });
  audience.addEventListener('change', () => { classWrap.hidden = audience.value !== 'turma'; });
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const values = new FormData(form);
    const submit = form.querySelector('[type="submit"]');
    submit.disabled = true;
    try {
      const audio = audioField.files[0] || null;
      if (audio && (!audio.type.startsWith('audio/') || audio.size > 10 * 1024 * 1024)) {
        throw new Error('Escolha um arquivo de áudio de até 10 MB.');
      }
      if (audience.value === 'turma' && !classSelect.value) throw new Error('Selecione a turma do comunicado.');
      await ConectaApi.createAnnouncement({
        titulo: String(values.get('titulo') || '').trim(),
        mensagem: String(values.get('mensagem') || '').trim(),
        publico_alvo: audience.value,
        turma_id: audience.value === 'turma' ? classSelect.value : '',
        audio
      });
      form.reset();
      count.textContent = '0 / 4000';
      show('Comunicado salvo no histórico local.', 'notice-success');
      await load();
    } catch (error) { show(error.message, 'notice-error'); }
    finally { submit.disabled = false; }
  });
  loadClasses();
  load();
})();
