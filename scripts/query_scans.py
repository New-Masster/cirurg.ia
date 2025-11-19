"""Script pequeno para listar os últimos registros da tabela `scans`.
Roda usando o mesmo DB_URL que o backend (variável de ambiente DB_URL ou fallback em backend/database.py).
"""
import os
import json
from pathlib import Path
import sys

# Ajusta path para permitir import do package backend
ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from backend import database
from sqlalchemy import text

def main(limit=10):
    engine = database.engine
    with engine.connect() as conn:
        # Faz SELECT * para ser tolerante a variações de schema
        q = text("SELECT * FROM scans ORDER BY created_at DESC LIMIT :limit")
        result = conn.execute(q, {"limit": limit})
        rows = result.fetchall()
        cols = result.keys()
        items = []
        for r in rows:
            rowobj = {}
            for idx, col in enumerate(cols):
                val = r[idx]
                # tenta serializar datetime
                try:
                    if hasattr(val, 'isoformat'):
                        rowobj[col] = val.isoformat()
                    else:
                        rowobj[col] = val
                except Exception:
                    rowobj[col] = str(val)
            items.append(rowobj)
        print(json.dumps(items, indent=2, ensure_ascii=False))

if __name__ == '__main__':
    import argparse
    p = argparse.ArgumentParser()
    p.add_argument('--limit', type=int, default=10)
    args = p.parse_args()
    try:
        main(limit=args.limit)
    except Exception as e:
        print('Erro ao consultar DB:', e, file=sys.stderr)
        raise
