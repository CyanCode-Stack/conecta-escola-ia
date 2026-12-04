from fastapi import APIRouter, Depends, UploadFile, File, Form
from typing import Optional
import sqlite3
import shutil
import uuid
from pathlib import Path
from backend.database import get_db

router = APIRouter(prefix="/comunicados", tags=["Portal dos Responsáveis"])

AUDIO_DIR = Path("uploads/audios")
AUDIO_DIR.mkdir(parents=True, exist_ok=True)

@router.post("/enviar")
async def enviar_comunicado(
    titulo: str = Form(...),
    mensagem_texto: Optional[str] = Form(None),
    publico_alvo: str = Form("todos"),
    turma_id: Optional[int] = Form(None),
    criado_por: str = Form("Gestão Escolar"),
    audio: Optional[UploadFile] = File(None),
    db: sqlite3.Connection = Depends(get_db)
):
    caminho_audio = None
    if audio and audio.filename:
        extensao = Path(audio.filename).suffix or ".ogg"
        nome_arquivo = f"{uuid.uuid4()}{extensao}"
        destino = AUDIO_DIR / nome_arquivo
        with open(destino, "wb") as buffer:
            shutil.copyfileobj(audio.file, buffer)
        caminho_audio = str(destino)

    db.execute(
        """INSERT INTO comunicados (titulo, mensagem_texto, caminho_audio, publico_alvo, turma_id, criado_por)
           VALUES (?, ?, ?, ?, ?, ?)""",
        (titulo, mensagem_texto, caminho_audio, publico_alvo, turma_id, criado_por)
    )
    db.commit()
    return {"mensagem": "Comunicado enviado aos responsáveis com sucesso!", "possui_audio": bool(caminho_audio)}

@router.get("/historico")
def listar_comunicados(turma_id: Optional[int] = None, db: sqlite3.Connection = Depends(get_db)):
    if turma_id:
        rows = db.execute(
            """SELECT c.*, t.nome AS turma_nome FROM comunicados c
               LEFT JOIN turmas t ON c.turma_id = t.id
               WHERE c.publico_alvo = 'todos' OR c.turma_id = ?
               ORDER BY c.data_envio DESC""",
            (turma_id,)
        ).fetchall()
    else:
        rows = db.execute(
            """SELECT c.*, t.nome AS turma_nome FROM comunicados c
               LEFT JOIN turmas t ON c.turma_id = t.id
               ORDER BY c.data_envio DESC"""
        ).fetchall()
    return [dict(r) for r in rows]
