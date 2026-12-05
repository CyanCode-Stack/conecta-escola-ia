# Front-end Conecta Escola IA

Esta pasta contém somente a interface web. O servidor Flask serve as páginas e arquivos estáticos; os dados e regras de negócio são consumidos da API FastAPI em `http://127.0.0.1:8000`.

## Executar localmente

Instale as dependências do back a partir da raiz do projeto e inicie a API em um terminal:

```powershell
python -m pip install -r requirements.txt
python -m uvicorn backend.main:app --reload --host 127.0.0.1 --port 8000
```

Em outro terminal, inicie a interface:

```powershell
cd frontend
python -m pip install -r requirements.txt
python app.py
```

Abra `http://127.0.0.1:5000`. A documentação interativa automática do FastAPI normalmente fica em `http://127.0.0.1:8000/docs`; o contrato OpenAPI fica em `/openapi.json`.

Para apontar a interface a outra URL durante desenvolvimento, defina `CONNECTA_API_BASE` antes de iniciar `app.py`. Não coloque credenciais nessa variável.

## Contrato da integração

- Comunicados: `GET /comunicados/historico` e `POST /comunicados/enviar` (multipart para permitir áudio).
- Gestão: `GET /gestao/dashboard/resumo` e `POST /gestao/ia/assistente-anonimizado`.
- SIEPE: `GET /siepe/turmas`, `GET /siepe/alunos` e `POST /siepe/alunos`.
- Portaria: `POST /portaria/acesso` registra aluno pela matrícula SIEPE; `POST /portaria/visitantes` registra entrada com documento, motivo e setor; `POST /portaria/visitantes/saida` registra a saída pelo documento.
- Listagens de portaria: `GET /portaria/acessos/hoje` alimenta o painel; `GET /portaria/historico` aceita `data`, `tipo_pessoa`, `movimento`, `limite` e `offset` para filtros e paginação.

Os endpoints atuais de autenticação retornam um token, mas as rotas de dados ainda não exigem esse token. Restrinja o serviço ao uso local até o back implementar autorização e CORS com origens permitidas.

Veja [API_INTEGRATION.md](API_INTEGRATION.md) para o mapeamento detalhado de rotas e pendências.
