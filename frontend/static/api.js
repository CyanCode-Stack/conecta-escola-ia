(function () {
  // A interface fala apenas com a API FastAPI; ajuste rotas aqui quando o contrato evoluir.
  const apiBase = window.CONNECTA_API_BASE || 'http://127.0.0.1:8000';
  const routes = {
    health: '/',
    classes: '/siepe/turmas',
    students: '/siepe/alunos',
    accesses: '/portaria/acesso',
    todayAccesses: '/portaria/acessos/hoje',
    accessHistory: '/portaria/historico',
    visitors: '/portaria/visitantes',
    visitorExit: '/portaria/visitantes/saida',
    management: '/gestao/dashboard/resumo',
    assistant: '/gestao/ia/assistente-anonimizado',
    announcements: '/comunicados/historico',
    sendAnnouncement: '/comunicados/enviar',
    importSiepe: '/siepe/importar-csv'
  };

  async function request(path, options) {
    const config = options || {};
    const headers = new Headers(config.headers || {});
    const isForm = typeof FormData !== 'undefined' && config.body instanceof FormData;
    if (config.body !== undefined && !isForm) headers.set('Content-Type', 'application/json');

    let response;
    try {
      response = await fetch(`${apiBase}${path}`, { ...config, headers, credentials: 'omit' });
    } catch (_) {
      throw new Error('Não foi possível conectar à API em ' + apiBase + '. Confira se o back está rodando.');
    }

    let body = {};
    try { body = await response.json(); } catch (_) { /* Algumas respostas não têm JSON. */ }
    if (!response.ok) {
      const detail = body.detail || body.erro || body.message;
      const message = typeof detail === 'string' ? detail : 'A API não conseguiu concluir a solicitação.';
      throw new Error(`${message} (HTTP ${response.status})`);
    }
    return body;
  }

  function query(params) {
    const search = new URLSearchParams();
    Object.entries(params || {}).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') search.set(key, String(value));
    });
    const value = search.toString();
    return value ? `?${value}` : '';
  }

  async function getManagementSummary() {
    const data = await request(routes.management);
    const indicators = data.indicadores_gerais || {};
    const classes = Array.isArray(data.comparativo_aulas_turmas) ? data.comparativo_aulas_turmas : [];
    const planned = classes.reduce((sum, item) => sum + (Number(item.aulas_previstas) || 0), 0);
    const completed = classes.reduce((sum, item) => sum + (Number(item.aulas_realizadas) || 0), 0);

    return {
      turmas_ativas: indicators.total_turmas ?? classes.length,
      alunos_ativos: indicators.total_alunos_ativos ?? 0,
      entradas: indicators.movimentacao_portaria_hoje?.entrada ?? 0,
      saidas: indicators.movimentacao_portaria_hoje?.saida ?? 0,
      aulas_previstas: planned,
      aulas_realizadas: completed,
      // O resumo não inclui alertas nominais; evita consultar uma rota sem escopo de autorização.
      estudantes_em_atencao: null,
      turmas: classes.map((item) => ({
        turma: item.nome,
        componente: item.curso,
        aulas_previstas: item.aulas_previstas,
        aulas_realizadas: item.aulas_realizadas,
        diferenca: (Number(item.aulas_realizadas) || 0) - (Number(item.aulas_previstas) || 0)
      })),
      alertas_frequencia: []
    };
  }

  async function listAnnouncements(turmaId) {
    const rows = await request(`${routes.announcements}${query({ turma_id: turmaId })}`);
    return Array.isArray(rows) ? rows.map((item) => ({
      ...item,
      mensagem: item.mensagem_texto || '',
      criado_em: item.data_envio || '',
      audio: item.caminho_audio || ''
    })) : rows;
  }

  function createAnnouncement(announcement) {
    const form = new FormData();
    form.set('titulo', announcement.titulo || '');
    form.set('mensagem_texto', announcement.mensagem || '');
    form.set('publico_alvo', announcement.publico_alvo || 'todos');
    if (announcement.turma_id) form.set('turma_id', String(announcement.turma_id));
    if (announcement.audio) form.set('audio', announcement.audio);
    return request(routes.sendAnnouncement, { method: 'POST', body: form });
  }

  window.ConectaApi = Object.freeze({
    routes,
    health: () => request(routes.health),
    listClasses: () => request(routes.classes),
    createClass: (item) => request(routes.classes, { method: 'POST', body: JSON.stringify(item) }),
    listStudents: () => request(routes.students),
    createStudent: (student) => request(routes.students, { method: 'POST', body: JSON.stringify(student) }),
    createAccess: (access) => {
      if (access.tipo_pessoa === 'visitante') {
        const path = access.movimento === 'saida' ? routes.visitorExit : routes.visitors;
        const body = access.movimento === 'saida'
          ? { documento: access.documento }
          : {
              nome: access.nome,
              documento: access.documento,
              motivo_visita: access.motivo_visita,
              setor_destino: access.setor_destino
            };
        return request(path, { method: 'POST', body: JSON.stringify(body) });
      }

      return request(routes.accesses, {
        method: 'POST',
        body: JSON.stringify({
          matricula_siepe: access.matricula_siepe,
          tipo: access.movimento
        })
      });
    },
    listTodayAccesses: (limite) => request(`${routes.todayAccesses}${query({ limite })}`),
    listAccesses: (filters) => request(`${routes.accessHistory}${query(filters)}`),
    getIndicators: async () => {
      const summary = await getManagementSummary();
      return {
        entradas: summary.entradas,
        saidas: summary.saidas,
        acessos_de_alunos: summary.alunos_ativos,
        acessos_de_visitantes: summary.turmas_ativas
      };
    },
    listAnnouncements,
    createAnnouncement,
    getManagementSummary,
    askAssistant: (pergunta) => request(routes.assistant, {
      method: 'POST',
      body: JSON.stringify({ pergunta })
    }),
    importSiepeCsv: (arquivo) => {
      const form = new FormData();
      form.set('arquivo', arquivo);
      return request(routes.importSiepe, { method: 'POST', body: form });
    }
  });
})();
