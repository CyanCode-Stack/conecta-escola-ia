from fastapi import APIRouter, Depends, UploadFile, File, HTTPException
from pydantic import BaseModel
import sqlite3
import csv
import io
from backend.database import get_db

router = APIRouter(prefix="/siepe", tags=["Integração SIEPE & Cadastros"])

class TurmaCreate(BaseModel):
    codigo_siepe: str
    nome: str
    curso: str
    turno: str
    aulas_previstas: int = 0

class AlunoCreate(BaseModel):
    matricula_siepe: str
    nome: str
    turma_id: int
    responsavel_nome: str
    responsavel_telefone: str

@router.post("/turmas")
def criar_turma(dados: TurmaCreate, db: sqlite3.Connection = Depends(get_db)):
    try:
        db.execute(
            """INSERT INTO turmas (codigo_siepe, nome, curso, turno, aulas_previstas)
               VALUES (?, ?, ?, ?, ?)""",
            (dados.codigo_siepe, dados.nome, dados.curso, dados.turno, dados.aulas_previstas)
        )
        db.commit()
        return {"mensagem": f"Turma {dados.nome} cadastrada com sucesso!"}
    except sqlite3.IntegrityError:
        raise HTTPException(status_code=400, detail="Código SIEPE da turma já cadastrado.")

@router.get("/turmas")
def listar_turmas(db: sqlite3.Connection = Depends(get_db)):
    turmas = db.execute("SELECT * FROM turmas ORDER BY nome").fetchall()
    return [dict(t) for t in turmas]

@router.post("/alunos")
def criar_aluno(dados: AlunoCreate, db: sqlite3.Connection = Depends(get_db)):
    try:
        db.execute(
            """INSERT INTO alunos (matricula_siepe, nome, turma_id, responsavel_nome, responsavel_telefone)
               VALUES (?, ?, ?, ?, ?)""",
            (dados.matricula_siepe, dados.nome, dados.turma_id, dados.responsavel_nome, dados.responsavel_telefone)
        )
        db.commit()
        return {"mensagem": f"Aluno {dados.nome} cadastrado com sucesso!"}
    except sqlite3.IntegrityError:
        raise HTTPException(status_code=400, detail="Matrícula SIEPE já cadastrada.")

@router.post("/importar-csv")
async def importar_planilha_siepe(arquivo: UploadFile = File(...), db: sqlite3.Connection = Depends(get_db)):
    conteudo = await arquivo.read()
    texto = conteudo.decode("utf-8-sig")
    delimitador = ";" if ";" in texto.splitlines()[0] else ","
    leitor = csv.DictReader(io.StringIO(texto), delimiter=delimitador)

    importados = 0
    for linha in leitor:
        turma_nome = linha.get("turma_nome", "Sem Turma").strip()
        curso = linha.get("curso", "Técnico").strip()
        turno = linha.get("turno", "Integral").strip()

        db.execute(
            "INSERT OR IGNORE INTO turmas (codigo_siepe, nome, curso, turno) VALUES (?, ?, ?, ?)",
            (turma_nome, turma_nome, curso, turno)
        )
        turma = db.execute("SELECT id FROM turmas WHERE nome = ?", (turma_nome,)).fetchone()

        db.execute(
            """INSERT OR REPLACE INTO alunos (matricula_siepe, nome, turma_id, responsavel_nome, responsavel_telefone)
               VALUES (?, ?, ?, ?, ?)""",
            (
                linha["matricula_siepe"].strip(),
                linha["nome_aluno"].strip(),
                turma["id"],
                linha.get("responsavel_nome", "").strip(),
                linha.get("responsavel_telefone", "").strip()
            )
        )
        importados += 1

    db.commit()
    return {"mensagem": f"{importados} alunos importados do SIEPE com sucesso!"}
@router.get("/alunos")
def listar_alunos(db: sqlite3.Connection = Depends(get_db)):
    alunos = db.execute("""
        SELECT a.id, a.matricula_siepe, a.nome, a.turma_id, t.nome AS turma_nome,
               a.responsavel_nome, a.responsavel_telefone
        FROM alunos a
        LEFT JOIN turmas t ON a.turma_id = t.id
        WHERE a.ativo = 1
        ORDER BY a.nome
    """).fetchall()
    return [dict(a) for a in alunos]
