# Integração do front-end com o back-end

O front é servido por Flask em `127.0.0.1:5000` e consulta o FastAPI em `127.0.0.1:8000`. A base da API é definida por `CONNECTA_API_BASE`; as rotas ficam centralizadas em `static/api.js`.

## Rotas existentes no código recebido

| Uso no front | Rota do back | Estado |
|---|---|---|
| Turmas para seletores | `GET /siepe/turmas` | Implementada |
| Cadastro de aluno | `POST /siepe/alunos` | Implementada; exige matrícula, nome, turma_id, nome e telefone do responsável |
| Indicadores e aulas | `GET /gestao/dashboard/resumo` | Implementada; o front adapta o formato retornado |
| Consulta agregada da IA | `POST /gestao/ia/assistente-anonimizado` | Implementada; o front envia apenas a pergunta e mostra `resposta_ia` |
| Criar comunicado | `POST /comunicados/enviar` | Implementada como `multipart/form-data`; grava mensagem e metadados no SQLite |
| Histórico de comunicados | `GET /comunicados/historico` | Implementada; o front adapta `mensagem_texto` e `data_envio` |
| Importar CSV SIEPE | `POST /siepe/importar-csv` | Implementada; método disponível no cliente, formulário visual ainda não adicionado |

## Bloqueios encontrados para Alex

1. `backend/routers/portaria.py` é uma cópia do router SIEPE: declara `prefix="/siepe"` e as mesmas rotas. Como `main.py` inclui os dois routers, não há endpoints `/portaria` nesta versão.
2. Não existe `GET /siepe/alunos`, necessário para preencher o seletor de estudantes. O front espera essa rota.
3. Definir e documentar o contrato para registrar/listar acessos de alunos e visitantes. O banco separa `acessos_portaria` e `visitantes`, então a resposta do histórico precisa unificar esses tipos ou oferecer rotas distintas.
4. A API aceita arquivo de áudio e grava o caminho, mas ainda não há rota para servir/reproduzir esses arquivos. O mural marca essa limitação e oferece leitura de texto em voz alta.
5. Os endpoints de dados não exigem o token retornado por `/auth/login`. Adicionar autenticação e autorização por perfil antes de uso com dados reais.
6. O CORS permite qualquer origem. Limitar para o endereço do front em desenvolvimento e para os domínios aprovados antes de expor a API.

Os caminhos de Portaria em `static/api.js` são o contrato de trabalho esperado e devem ser ajustados quando Alex publicar o OpenAPI atualizado. Até essas rotas existirem, as telas mostram a falha HTTP recebida; não simulam sucesso.
