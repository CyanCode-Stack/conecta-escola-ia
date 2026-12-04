-- Banco de Dados: Conecta Escola IA (ETE Arcoverde / FACEPE)

CREATE TABLE IF NOT EXISTS usuarios (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    senha_hash TEXT NOT NULL,
    perfil TEXT CHECK(perfil IN ('gestao', 'portaria', 'professor', 'responsavel')) NOT NULL,
    ativo INTEGER DEFAULT 1
);

CREATE TABLE IF NOT EXISTS turmas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    codigo_siepe TEXT UNIQUE,
    nome TEXT NOT NULL,
    curso TEXT NOT NULL,
    turno TEXT NOT NULL,
    aulas_previstas INTEGER DEFAULT 0,
    aulas_realizadas INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS alunos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    matricula_siepe TEXT UNIQUE NOT NULL,
    nome TEXT NOT NULL,
    turma_id INTEGER NOT NULL,
    responsavel_nome TEXT,
    responsavel_telefone TEXT,
    ativo INTEGER DEFAULT 1,
    FOREIGN KEY (turma_id) REFERENCES turmas(id)
);

CREATE TABLE IF NOT EXISTS acessos_portaria (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    aluno_id INTEGER NOT NULL,
    tipo TEXT CHECK(tipo IN ('entrada', 'saida', 'atraso', 'saida_antecipada')) NOT NULL,
    justificativa TEXT,
    registrado_por TEXT,
    data_hora DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (aluno_id) REFERENCES alunos(id)
);

CREATE TABLE IF NOT EXISTS visitantes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    documento TEXT NOT NULL,
    motivo_visita TEXT NOT NULL,
    setor_destino TEXT NOT NULL,
    hora_entrada DATETIME DEFAULT CURRENT_TIMESTAMP,
    hora_saida DATETIME
);

CREATE TABLE IF NOT EXISTS comunicados (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    titulo TEXT NOT NULL,
    mensagem_texto TEXT,
    caminho_audio TEXT,
    publico_alvo TEXT DEFAULT 'todos',
    turma_id INTEGER,
    criado_por TEXT NOT NULL,
    data_envio DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (turma_id) REFERENCES turmas(id)
);
CREATE TABLE IF NOT EXISTS logs_auditoria (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    usuario_email TEXT NOT NULL,
    acao TEXT NOT NULL,
    detalhes TEXT,
    data_hora DATETIME DEFAULT CURRENT_TIMESTAMP
);
