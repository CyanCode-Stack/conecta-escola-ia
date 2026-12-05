# Integração do front-end com a API

O Flask serve a interface em `127.0.0.1:5000`; o FastAPI atende em `127.0.0.1:8000`. Configure outra base da API com `CONNECTA_API_BASE`. Os caminhos e a adaptação dos dados ficam centralizados em `static/api.js`.

## Portaria

| Ação na interface | Endpoint | Contrato |
|---|---|---|
| Carregar alunos | `GET /siepe/alunos` | Retorna `id`, `matricula_siepe`, `nome` e turma; a matrícula é enviada ao registrar acesso. |
| Registrar acesso de aluno | `POST /portaria/acesso` | JSON com `matricula_siepe` e `tipo` (`entrada` ou `saida`). |
| Registrar entrada de visitante | `POST /portaria/visitantes` | JSON com `nome`, `documento`, `motivo_visita` e `setor_destino`. |
| Registrar saída de visitante | `POST /portaria/visitantes/saida` | JSON com `documento` de uma entrada ativa. |
| Movimentações de hoje | `GET /portaria/acessos/hoje?limite=10` | Retorna registros unificados de alunos e visitantes. |
| Histórico | `GET /portaria/historico` | Aceita `data`, `tipo_pessoa`, `movimento`, `limite` e `offset`; retorna registros unificados para o histórico paginado. |

As listagens retornam `nome`, `tipo_pessoa`, `movimento` e `registrado_em`, formato consumido pela tabela da interface. Erros HTTP são exibidos no aviso da página; a interface não simula sucesso.

## Outros módulos

Turmas e cadastros usam `GET /siepe/turmas`, `POST /siepe/turmas` e `POST /siepe/alunos`. Gestão usa `GET /gestao/dashboard/resumo` e `POST /gestao/ia/assistente-anonimizado`. Comunicados usam `GET /comunicados/historico` e `POST /comunicados/enviar` como `multipart/form-data`; importar SIEPE usa `POST /siepe/importar-csv`.

As rotas de dados ainda não exigem o token de autenticação. Restrinja o serviço ao uso local até o back implementar autorização e limitar o CORS às origens aprovadas.
