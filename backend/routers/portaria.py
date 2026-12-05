from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from typing import Optional
import sqlite3
from backend.database import get_db

router = APIRouter(prefix="/portaria", tags=["Portal da Portaria"])

class RegistroAcesso(BaseModel):
    matricula_siepe: str
    tipo: str  # 'entrada', 'saida', 'atraso', 'saida_antecipada'
    justificativa: Optional[str] = None
    registrado_por: str = "Portaria Principal"

class RegistroVisitante(BaseModel):
    nome: str
    documento: str
    motivo_visita: str
    setor_destino: str

class SaidaVisitante(BaseModel):
    documento: str

def _listar_acessos(
    db: sqlite3.Connection,
    data: Optional[str] = None,
    tipo_pessoa: Optional[str] = None,
    movimento: Optional[str] = None,
    limite: int = 50,
    offset: int = 0,
):
    filtros = []
    parametros = []
    if data == "now":
        filtros.append("DATE(registrado_em) = DATE('now', 'localtime')")
    elif data:
        filtros.append("DATE(registrado_em) = DATE(?)")
        parametros.append(data)
    if tipo_pessoa:
        filtros.append("tipo_pessoa = ?")
        parametros.append(tipo_pessoa)
    if movimento:
        filtros.append("movimento = ?")
        parametros.append(movimento)

    consulta = """
        SELECT id, nome, tipo_pessoa, movimento, registrado_em
        FROM (
            SELECT a.id, al.nome, 'aluno' AS tipo_pessoa, a.tipo AS movimento,
                   a.data_hora AS registrado_em
            FROM acessos_portaria a
            JOIN alunos al ON a.aluno_id = al.id
            UNION ALL
            SELECT v.id, v.nome, 'visitante' AS tipo_pessoa, 'entrada' AS movimento,
                   v.hora_entrada AS registrado_em
            FROM visitantes v
            UNION ALL
            SELECT v.id, v.nome, 'visitante' AS tipo_pessoa, 'saida' AS movimento,
                   v.hora_saida AS registrado_em
            FROM visitantes v
            WHERE v.hora_saida IS NOT NULL
        )
    """
    if filtros:
        consulta += " WHERE " + " AND ".join(filtros)
    consulta += " ORDER BY registrado_em DESC LIMIT ? OFFSET ?"
    parametros.extend((limite, offset))
    return [dict(registro) for registro in db.execute(consulta, parametros).fetchall()]

@router.post("/acesso")
def registrar_acesso_aluno(dados: RegistroAcesso, db: sqlite3.Connection = Depends(get_db)):
    aluno = db.execute(
        "SELECT id, nome FROM alunos WHERE matricula_siepe = ?",
        (dados.matricula_siepe,)
    ).fetchone()

    if not aluno:
        raise HTTPException(status_code=404, detail="Aluno não encontrado com essa matrícula SIEPE.")

    db.execute(
        """INSERT INTO acessos_portaria (aluno_id, tipo, justificativa, registrado_por)
           VALUES (?, ?, ?, ?)""",
        (aluno["id"], dados.tipo, dados.justificativa, dados.registrado_por)
    )
    db.commit()
    return {"mensagem": f"Registro '{dados.tipo}' salvo para {aluno['nome']}!"}

@router.get("/acessos/hoje")
def listar_acessos_hoje(
    limite: int = Query(50, ge=1, le=200),
    db: sqlite3.Connection = Depends(get_db),
):
    return _listar_acessos(db, data="now", limite=limite)

@router.post("/visitantes")
def registrar_visitante(dados: RegistroVisitante, db: sqlite3.Connection = Depends(get_db)):
    db.execute(
        """INSERT INTO visitantes (nome, documento, motivo_visita, setor_destino)
           VALUES (?, ?, ?, ?)""",
        (dados.nome, dados.documento, dados.motivo_visita, dados.setor_destino)
    )
    db.commit()
    return {"mensagem": f"Visitante {dados.nome} registrado com sucesso!"}

@router.get("/visitantes")
def listar_visitantes(db: sqlite3.Connection = Depends(get_db)):
    lista = db.execute("SELECT * FROM visitantes ORDER BY hora_entrada DESC LIMIT 50").fetchall()
    return [dict(v) for v in lista]

@router.post("/visitantes/saida")
def registrar_saida_visitante(dados: SaidaVisitante, db: sqlite3.Connection = Depends(get_db)):
    resultado = db.execute(
        """UPDATE visitantes
           SET hora_saida = CURRENT_TIMESTAMP
           WHERE id = (
               SELECT id FROM visitantes
               WHERE documento = ? AND hora_saida IS NULL
               ORDER BY hora_entrada DESC
               LIMIT 1
           )""",
        (dados.documento,)
    )
    if resultado.rowcount == 0:
        raise HTTPException(status_code=404, detail="Nenhuma entrada ativa encontrada para esse documento.")
    db.commit()
    return {"mensagem": "Saída do visitante registrada com sucesso!"}

@router.get("/historico")
def listar_historico_portaria(
    data: Optional[str] = None,
    tipo_pessoa: Optional[str] = None,
    movimento: Optional[str] = None,
    limite: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    db: sqlite3.Connection = Depends(get_db),
):
    return _listar_acessos(db, data, tipo_pessoa, movimento, limite, offset)
