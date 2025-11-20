"""Script rápido para verificar qual banco o backend está usando e buscar instrumentos.

Execute com o Python do venv do projeto:
  .\.venv\Scripts\python.exe -m backend.scripts.check_instruments

Ele imprime a DB_URL usada (pelo módulo `backend.database`) e lista instrumentos que
casem com 'Bisturi' (case-insensitive).
"""
import sys
import traceback
from sqlalchemy import text

try:
    # Importa o módulo de database do projeto para garantir que usamos a mesma config
    from backend import database
except Exception:
    print('Erro ao importar backend.database; execute o script a partir da raiz do projeto usando o venv.', file=sys.stderr)
    traceback.print_exc()
    sys.exit(2)

def main():
    try:
        print('DATABASE_URL (módulo backend.database):', getattr(database, 'DATABASE_URL', '<não definido>'))
        engine = database.engine
        with engine.connect() as conn:
            print('\nConectando ao banco...')
            # listar instrumentos que contenham Bisturi no nome
            sql = text("select id, name from instruments where name ilike :pattern limit 10")
            res = conn.execute(sql, {'pattern': '%Bisturi%'}).fetchall()
            if not res:
                print('Nenhum instrumento encontrado com nome LIKE %Bisturi%')
            else:
                print('Instrumentos encontrados:')
                for row in res:
                    print(' -', row[0], row[1])
    except Exception:
        print('Erro ao consultar o banco:', file=sys.stderr)
        traceback.print_exc()
        sys.exit(3)

if __name__ == '__main__':
    main()
