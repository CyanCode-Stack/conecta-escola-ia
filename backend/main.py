from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.database import init_db
from backend.routers import portaria, siepe, comunicados, gestao_ia, auth

app = FastAPI(
    title="Conecta Escola IA - API",
    description="Back-end oficial da plataforma escolar - ETE Arcoverde / FACEPE",
    version="0.4.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
def ao_iniciar():
    init_db()

app.include_router(auth.router)
app.include_router(siepe.router)
app.include_router(portaria.router)
app.include_router(comunicados.router)
app.include_router(gestao_ia.router)

@app.get("/", tags=["Status"])
def verificar_status():
    return {
        "sistema": "Conecta Escola IA",
        "status": "online",
        "escola": "ETE Prof. Francisco Jonas Feitosa Costa - Arcoverde/PE",
        "modulos_ativos": [
            "Seguranca_Auth_Auditoria_LGPD",
            "Banco_SQL",
            "Integracao_SIEPE",
            "Portal_Portaria",
            "Portal_Responsaveis_Audio",
            "Gestao_e_IA_LGPD"
        ]
    }
