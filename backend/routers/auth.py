from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
import sqlite3
import hashlib
import secrets
from backend.database import get_db

router = APIRouter(prefix="/auth", tags=["Segurança & Autenticação"])

def criptografar_senha(senha: str) -> str:
    salt = secrets.token_hex(16)
    hash_obj = hashlib.pbkdf2_hmac("sha256", senha.encode("utf-8"), salt.encode("utf-8"), 100_000)
    return f"{salt}${hash_obj.hex()}"

def verificar_senha(senha_digitada: str, senha_armazenada: str) -> bool:
    try:
        salt, hash_original = senha_armazenada.split("$")
        novo_hash = hashlib.pbkdf2_hmac("sha256", senha_digitada.encode("utf-8"), salt.encode("utf-8"), 100_000).hex()
        return secrets.compare_digest(novo_hash, hash_original)
    except ValueError:
        return False

def registrar_log(db: sqlite3.Connection, email: str, acao: str, detalhes: str = ""):
    db.execute(
        "INSERT INTO logs_auditoria (usuario_email, acao, detalhes) VALUES (?, ?, ?)",
        (email, acao, detalhes)
    )
    db.commit()

class UsuarioCadastro(BaseModel):
    nome: str
    email: str
    senha: str
    perfil: str  # 'gestao', 'portaria', 'professor', 'responsavel'

class LoginDados(BaseModel):
    email: str
    senha: str

@router.post("/registrar")
def cadastrar_usuario(dados: UsuarioCadastro, db: sqlite3.Connection = Depends(get_db)):
    perfis_validos = ["gestao", "portaria", "professor", "responsavel"]
    if dados.perfil not in perfis_validos:
        raise HTTPException(status_code=400, detail=f"Perfil inválido. Use: {perfis_validos}")

    senha_segura = criptografar_senha(dados.senha)
    try:
        db.execute(
            "INSERT INTO usuarios (nome, email, senha_hash, perfil) VALUES (?, ?, ?, ?)",
            (dados.nome, dados.email.lower().strip(), senha_segura, dados.perfil)
        )
        registrar_log(db, dados.email, "CADASTRO_USUARIO", f"Perfil criado: {dados.perfil}")
        return {"mensagem": f"Usuário {dados.nome} cadastrado com segurança no perfil '{dados.perfil}'!"}
    except sqlite3.IntegrityError:
        raise HTTPException(status_code=400, detail="Este e-mail já está cadastrado.")

@router.post("/login")
def fazer_login(dados: LoginDados, db: sqlite3.Connection = Depends(get_db)):
    usuario = db.execute(
        "SELECT id, nome, email, senha_hash, perfil, ativo FROM usuarios WHERE email = ?",
        (dados.email.lower().strip(),)
    ).fetchone()

    if not usuario or not verificar_senha(dados.senha, usuario["senha_hash"]):
        registrar_log(db, dados.email, "TENTATIVA_LOGIN_FALHA", "Senha ou e-mail incorreto")
        raise HTTPException(status_code=401, detail="E-mail ou senha inválidos.")

    if not usuario["ativo"]:
        raise HTTPException(status_code=403, detail="Usuário desativado pela gestão.")

    token_sessao = secrets.token_urlsafe(32)
    registrar_log(db, usuario["email"], "LOGIN_SUCESSO", f"Acesso no perfil {usuario['perfil']}")

    return {
        "mensagem": "Login realizado com sucesso!",
        "token": token_sessao,
        "usuario": {
            "id": usuario["id"],
            "nome": usuario["nome"],
            "email": usuario["email"],
            "perfil": usuario["perfil"]
        }
    }

@router.get("/auditoria/logs")
def listar_logs_auditoria(db: sqlite3.Connection = Depends(get_db)):
    logs = db.execute("SELECT * FROM logs_auditoria ORDER BY data_hora DESC LIMIT 100").fetchall()
    return [dict(l) for l in logs]
