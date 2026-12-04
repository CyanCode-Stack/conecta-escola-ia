(function () {
  const notice = document.querySelector('#management-notice');
  const metricNodes = {
    classes: document.querySelector('#metric-classes'),
    planned: document.querySelector('#metric-planned'),
    completed: document.querySelector('#metric-completed'),
    attention: document.querySelector('#metric-attention')
  };
  const rows = document.querySelector('#lesson-rows');
  const alerts = document.querySelector('#attendance-alerts');
  const assistantForm = document.querySelector('#assistant-form');
  const assistantAnswer = document.querySelector('#assistant-answer');
  const importToggle = document.querySelector('#import-siepe-toggle');
  const importForm = document.querySelector('#siepe-import-form');
  const csvInput = document.querySelector('#siepe-csv');

  function textCell(value) {
    const cell = document.createElement('td');
    cell.textContent = value == null ? '' : String(value);
    return cell;
  }
  function render(summary) {
    metricNodes.classes.textContent = summary.turmas_ativas ?? 0;
    metricNodes.planned.textContent = summary.aulas_previstas ?? 0;
    metricNodes.completed.textContent = summary.aulas_realizadas ?? 0;
    metricNodes.attention.textContent = summary.estudantes_em_atencao == null ? '—' : summary.estudantes_em_atencao;
    const lessons = Array.isArray(summary.turmas) ? summary.turmas : [];
    if (lessons.length) {
      const fragment = document.createDocumentFragment();
      lessons.forEach((lesson) => {
        const row = document.createElement('tr');
        [lesson.turma, lesson.componente, lesson.aulas_previstas, lesson.aulas_realizadas, lesson.diferenca].forEach((value) => row.append(textCell(value)));
        fragment.append(row);
      });
      rows.replaceChildren(fragment);
    }
    const attendance = Array.isArray(summary.alertas_frequencia) ? summary.alertas_frequencia : [];
    if (attendance.length) {
      const fragment = document.createDocumentFragment();
      attendance.forEach((item) => {
        const entry = document.createElement('p');
        entry.className = 'management-alert';
        entry.textContent = `${item.turma || 'Turma'} · ${item.percentual ?? '—'}% de frequência${item.motivo ? ` · ${item.motivo}` : ''}`;
        fragment.append(entry);
      });
      alerts.replaceChildren(fragment);
    }
  }

  // O contrato está documentado; sem endpoint, mantemos os indicadores vazios em vez de inventá-los.
  ConectaApi.getManagementSummary().then(render).catch(() => {
    ConectaDom.showMessage(notice, 'Não foi possível carregar o resumo. Confira se a API está ativa em /gestao/dashboard/resumo.', 'notice-error');
  });

  assistantForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const submit = assistantForm.querySelector('[type="submit"]');
    const question = String(new FormData(assistantForm).get('pergunta') || '').trim();
    submit.disabled = true;
    assistantAnswer.hidden = false;
    assistantAnswer.textContent = 'Consultando dados agregados…';
    try {
      const result = await ConectaApi.askAssistant(question);
      assistantAnswer.textContent = result.resposta_ia || 'A API não retornou uma resposta.';
    } catch (error) {
      assistantAnswer.textContent = error.message;
    } finally { submit.disabled = false; }
  });

  importToggle.addEventListener('click', () => {
    importForm.hidden = !importForm.hidden;
    importToggle.setAttribute('aria-expanded', String(!importForm.hidden));
  });
  importForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const file = csvInput.files[0];
    if (!file || !file.name.toLowerCase().endsWith('.csv') || file.size > 5 * 1024 * 1024) {
      ConectaDom.showMessage(notice, 'Selecione um arquivo CSV de até 5 MB.', 'notice-error');
      return;
    }
    const submit = importForm.querySelector('[type="submit"]');
    submit.disabled = true;
    try {
      const result = await ConectaApi.importSiepeCsv(file);
      ConectaDom.showMessage(notice, result.mensagem || 'Importação concluída.', 'notice-success');
      const summary = await ConectaApi.getManagementSummary();
      render(summary);
    } catch (error) {
      ConectaDom.showMessage(notice, error.message, 'notice-error');
    } finally { submit.disabled = false; }
  });
})();
