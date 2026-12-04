from fastapi import FastAPI
from backend.database import init_db
from backend.routers import portaria, siepe

app = FastAPI(
    title="Conecta Escola IA - API",
    description="Back-end oficial da plataforma escolar - ETE Arcoverde / FACEPE",
    version="0.2.0"
)

@app.on_event("startup")
def ao_iniciar():
    init_db()

app.include_router(siepe.router)
app.include_router(portaria.router)

@app.get("/", tags=["Status"])
def verificar_status():
    return {
        "sistema": "Conecta Escola IA",
        "status": "online",
        "escola": "ETE Prof. Francisco Jonas Feitosa Costa - Arcoverde/PE",
        "modulos_ativos": ["Banco_SQL", "Integracao_SIEPE", "Portal_Portaria"]
    }
