from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
import sqlite3
from backend.database import get_db

router = APIRouter(prefix="/gestao", tags=["Portal da Gestão & IA (LGPD)"])

class AtualizacaoAulas(BaseModel):
    aulas_previstas: int
    aulas_realizadas: int

class PerguntaIA(BaseModel):
    pergunta: str

@router.put("/turmas/{turma_id}/aulas")
def atualizar_aulas_turma(turma_id: int, dados: AtualizacaoAulas, db: sqlite3.Connection = Depends(get_db)):
    cur = db.execute(
        "UPDATE turmas SET aulas_previstas = ?, aulas_realizadas = ? WHERE id = ?",
        (dados.aulas_previstas, dados.aulas_realizadas, turma_id)
    )
    if cur.rowcount == 0:
        raise HTTPException(status_code=404, detail="Turma não encontrada.")
    db.commit()
    return {"mensagem": "Contagem de aulas da turma atualizada!"}

@router.get("/dashboard/resumo")
def dashboard_gestao(db: sqlite3.Connection = Depends(get_db)):
    total_alunos = db.execute("SELECT COUNT(*) AS total FROM alunos WHERE ativo = 1").fetchone()["total"]
    total_turmas = db.execute("SELECT COUNT(*) AS total FROM turmas").fetchone()["total"]
    acessos_hoje = db.execute(
        "SELECT tipo, COUNT(*) AS qtd FROM acessos_portaria WHERE DATE(data_hora) = DATE('now', 'localtime') GROUP BY tipo"
    ).fetchall()
    aulas = db.execute(
        "SELECT nome, curso, turno, aulas_previstas, aulas_realizadas FROM turmas ORDER BY nome"
    ).fetchall()

    return {
        "indicadores_gerais": {
            "total_alunos_ativos": total_alunos,
            "total_turmas": total_turmas,
            "movimentacao_portaria_hoje": {r["tipo"]: r["qtd"] for r in acessos_hoje}
        },
        "comparativo_aulas_turmas": [dict(a) for a in aulas]
    }

@router.get("/ia/alertas-frequencia")
def alertas_recorrencia_atrasos(limite: int = 3, db: sqlite3.Connection = Depends(get_db)):
    alertas = db.execute("""
        SELECT al.matricula_siepe, al.nome AS aluno, t.nome AS turma,
               COUNT(a.id) AS total_ocorrencias
        FROM acessos_portaria a
        JOIN alunos al ON a.aluno_id = al.id
        JOIN turmas t ON al.turma_id = t.id
        WHERE a.tipo IN ('atraso', 'saida_antecipada')
        GROUP BY al.id
        HAVING COUNT(a.id) >= ?
        ORDER BY total_ocorrencias DESC
    """, (limite,)).fetchall()
    return {"criterio": f"{limite} ou mais atrasos/saídas antecipadas", "alunos_em_atencao": [dict(x) for x in alertas]}

@router.post("/ia/assistente-anonimizado")
def assistente_ia_escolar(dados: PerguntaIA, db: sqlite3.Connection = Depends(get_db)):
    stats_aulas = db.execute(
        "SELECT COALESCE(SUM(aulas_previstas), 0) AS prev, COALESCE(SUM(aulas_realizadas), 0) AS real FROM turmas"
    ).fetchone()
    total_atrasos = db.execute(
        "SELECT COUNT(*) AS qtd FROM acessos_portaria WHERE tipo = 'atraso'"
    ).fetchone()["qtd"]
    total_turmas = db.execute("SELECT COUNT(*) AS qtd FROM turmas").fetchone()["qtd"]

    percentual_aulas = round((stats_aulas["real"] / stats_aulas["prev"]) * 100, 1) if stats_aulas["prev"] > 0 else 0

    contexto_lgpd = {
        "total_turmas_monitoradas": total_turmas,
        "aulas_previstas_geral": stats_aulas["prev"],
        "aulas_realizadas_geral": stats_aulas["real"],
        "cumprimento_carga_horaria_percentual": percentual_aulas,
        "total_atrasos_registrados": total_atrasos
    }

    pergunta = dados.pergunta.lower()
    if "aula" in pergunta or "carga" in pergunta:
        resposta = f"Atualmente a escola cumpriu {percentual_aulas}% das aulas previstas ({stats_aulas['real']} de {stats_aulas['prev']} aulas registradas nas {total_turmas} turmas)."
    elif "atraso" in pergunta or "frequencia" in pergunta or "portaria" in pergunta:
        resposta = f"O sistema contabiliza {total_atrasos} registros agregados de atraso na portaria. Consulte o painel de alertas para intervenção pedagógica."
    else:
        resposta = f"Resumo institucional (LGPD): {total_turmas} turmas ativas, {percentual_aulas}% de cumprimento de aulas e {total_atrasos} ocorrências de atraso."

    return {
        "resposta_ia": resposta,
        "dados_agregados_utilizados_lgpd": contexto_lgpd
    }
