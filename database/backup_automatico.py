import shutil
import sqlite3
from datetime import datetime
from pathlib import Path

# Caminhos originais do sistema
DB_ORIGEM = Path("database/conecta_escola.db")
AUDIOS_ORIGEM = Path("uploads/audios")

# Destino padrão local (no servidor da ETE, basta alterar para a letra do HD/SSD externo, ex: Path("D:/Backups_ConectaEscola"))
DESTINO_BASE = Path("backups_locais")

def executar_backup(destino_personalizado: str = None):
    pasta_destino = Path(destino_personalizado) if destino_personalizado else DESTINO_BASE
    pasta_destino.mkdir(parents=True, exist_ok=True)

    carimbo_tempo = datetime.now().strftime("%Y-%m-%d_%H-%M-%S")
    pasta_backup_atual = pasta_destino / f"backup_{carimbo_tempo}"
    pasta_backup_atual.mkdir(parents=True, exist_ok=True)

    # 1. Backup seguro do Banco SQLite (usa API nativa do SQLite para não corromper mesmo com o sistema aberto)
    if DB_ORIGEM.exists():
        db_destino = pasta_backup_atual / "conecta_escola_backup.db"
        conn_origem = sqlite3.connect(DB_ORIGEM)
        conn_destino = sqlite3.connect(db_destino)
        with conn_destino:
            conn_origem.backup(conn_destino)
        conn_destino.close()
        conn_origem.close()
        print(f"[OK] Banco de dados salvo em: {db_destino}")
    else:
        print("[AVISO] Banco de dados ainda não encontrado para backup.")

    # 2. Backup dos áudios dos comunicados
    if AUDIOS_ORIGEM.exists():
        audios_destino = pasta_backup_atual / "audios"
        shutil.copytree(AUDIOS_ORIGEM, audios_destino, dirs_exist_ok=True)
        print(f"[OK] Pasta de áudios salva em: {audios_destino}")

    # 3. Limpeza automática: mantém apenas os últimos 15 backups para não lotar o SSD/HD
    todos_backups = sorted(pasta_destino.glob("backup_*"))
    if len(todos_backups) > 15:
        for antigo in todos_backups[:-15]:
            shutil.rmtree(antigo, ignore_errors=True)
            print(f"[LIMPEZA] Backup antigo removido: {antigo.name}")

    print(f"\nBackup concluído com sucesso às {datetime.now().strftime('%H:%M:%S')}!")

if __name__ == "__main__":
    executar_backup()
