(function () {
  const aviso = document.querySelector('#aviso');
  const tipoPessoa = document.querySelector('#tipo-pessoa');
  const movimentoSelect = document.querySelector('[name="movimento"]');
  const alunoSelect = document.querySelector('#aluno-select');
  const turmaSelect = document.querySelector('#turma-select');
  const campoAluno = document.querySelector('#campo-aluno');
  const campoVisitante = document.querySelector('#campo-visitante');
  const tableBody = document.querySelector('#lista-acessos');

  async function carregarAlunos() {
    ConectaDom.renderStudentOptions(alunoSelect, await ConectaApi.listStudents());
  }

  async function carregarTurmas() {
    ConectaDom.renderClassOptions(turmaSelect, await ConectaApi.listClasses());
  }

  async function carregarAcessos() {
    // O limite é uma preferência local; o backend continua responsável pela consulta e validação.
    const limite = Number(ConectaPrefs.get('dashboardLimit')) || 10;
    document.querySelector('#recent-limit-label').textContent = String(limite);
    ConectaDom.renderAccessRows(tableBody, await ConectaApi.listTodayAccesses(limite), 'Nenhuma movimentação registrada hoje.');
  }

  async function carregarIndicadores() {
    const totais = await ConectaApi.getIndicators();
    document.querySelector('#total-entradas').textContent = totais.entradas;
    document.querySelector('#total-saidas').textContent = totais.saidas;
    document.querySelector('#total-alunos').textContent = totais.acessos_de_alunos;
    document.querySelector('#total-visitantes').textContent = totais.acessos_de_visitantes;
  }

  function mostrarAviso(mensagem, tipo) { ConectaDom.showMessage(aviso, mensagem, tipo); }
  function alternarPessoa() {
    const visitante = tipoPessoa.value === 'visitante';
    campoAluno.hidden = visitante;
    campoVisitante.hidden = !visitante;
    campoVisitante.querySelectorAll('input').forEach((input) => {
      input.required = visitante && (input.name === 'documento_visitante' || movimentoSelect.value !== 'saida');
    });
  }
  async function atualizarListas() { await Promise.all([carregarAcessos(), carregarIndicadores()]); }

  tipoPessoa.addEventListener('change', alternarPessoa);
  movimentoSelect.addEventListener('change', alternarPessoa);
  document.querySelector('#form-aluno').addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    try {
      const values = Object.fromEntries(new FormData(form));
      values.turma_id = Number(values.turma_id);
      await ConectaApi.createStudent(values);
      form.reset();
      await carregarAlunos();
      mostrarAviso('Aluno cadastrado.', 'notice-success');
    } catch (erro) { mostrarAviso(erro.message, 'notice-error'); }
  });

  document.querySelector('#form-acesso').addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const dadosForm = new FormData(form);
    const visitante = dadosForm.get('tipo_pessoa') === 'visitante';
    const nomeVisitante = String(dadosForm.get('nome_visitante') || '').trim();
    const selectedStudent = alunoSelect.selectedOptions[0];
    const nome = visitante ? nomeVisitante : selectedStudent?.textContent.split(' — ')[0];
    const documento = String(dadosForm.get('documento_visitante') || '').trim();
    if (!nome || (!visitante && !alunoSelect.value)) {
      mostrarAviso(visitante ? 'Informe o nome do visitante.' : 'Cadastre um aluno antes de registrar o acesso.', 'notice-error');
      return;
    }
    if (visitante && !documento) {
      mostrarAviso('Informe o documento do visitante.', 'notice-error');
      return;
    }
    const access = visitante
      ? {
          tipo_pessoa: 'visitante',
          nome,
          documento,
          motivo_visita: dadosForm.get('motivo_visita'),
          setor_destino: dadosForm.get('setor_destino'),
          movimento: dadosForm.get('movimento')
        }
      : {
          tipo_pessoa: 'aluno',
          matricula_siepe: selectedStudent?.dataset.matriculaSiepe,
          movimento: dadosForm.get('movimento')
        };
    try {
      await ConectaApi.createAccess(access);
      form.reset();
      alternarPessoa();
      await atualizarListas();
      mostrarAviso('Acesso registrado.', 'notice-success');
    } catch (erro) { mostrarAviso(erro.message, 'notice-error'); }
  });

  document.querySelector('#atualizar').addEventListener('click', async () => {
    try { await atualizarListas(); mostrarAviso('Movimentações atualizadas.', 'notice-success'); }
    catch (erro) { mostrarAviso(erro.message, 'notice-error'); }
  });

  ConectaPrefs.startAutoRefresh(() => atualizarListas());
  alternarPessoa();
  Promise.all([carregarAlunos(), carregarTurmas(), atualizarListas()]).catch((erro) => mostrarAviso(erro.message, 'notice-error'));
})();
