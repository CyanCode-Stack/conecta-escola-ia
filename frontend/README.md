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
- SIEPE: `GET /siepe/turmas` e `POST /siepe/alunos`.
- Portaria: o front espera `GET /portaria/historico` e `POST /portaria/acessos`, que precisam existir no back.
- Alunos para o seletor da portaria: o front espera `GET /siepe/alunos`, ainda ausente na versão recebida.

Na versão recebida, `backend/routers/portaria.py` registra novamente o prefixo `/siepe` e repete o router de `siepe.py`. Por isso, os fluxos de portaria e a listagem de alunos ainda não podem funcionar até o Alex corrigir e publicar essas rotas. A interface mostra o erro da API em vez de simular sucesso.

Os endpoints atuais de autenticação retornam um token, mas as rotas de dados ainda não exigem esse token. Restrinja o serviço ao uso local até o back implementar autorização e CORS com origens permitidas.

Veja [API_INTEGRATION.md](API_INTEGRATION.md) para o mapeamento detalhado de rotas e pendências.
