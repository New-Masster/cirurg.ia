"""Script para atualizar campos de um instrumento existente.

Uso:
  .venv\Scripts\python.exe -m backend.scripts.update_instrument --id <instrument_id> --data '{"types":"...","main_functions":"..."}'

O script usa o mesmo `backend.database` do projeto para garantir que atualiza o DB correto.
"""
import argparse
import json
import sys
import traceback

try:
    from backend import database
except Exception as e:
    print('Erro ao importar backend.database. Execute a partir da raiz do projeto com o venv ativo.', file=sys.stderr)
    traceback.print_exc()
    sys.exit(2)

from sqlalchemy import text


def main():
    parser = argparse.ArgumentParser(description='Atualiza campos de um instrumento por id')
    parser.add_argument('--id', required=True, help='ID do instrumento (UUID)')
    parser.add_argument('--data', required=True, help='JSON com chaves/valores a atualizar, ex: "{\"types\":\"...\"}"')
    args = parser.parse_args()

    try:
        payload = json.loads(args.data)
    except Exception as e:
        print('JSON inválido em --data:', e, file=sys.stderr)
        sys.exit(3)

    # Valide chaves permitidas
    allowed = {'name','photo','description','resume','application','types','main_functions','blade_and_usage','similars'}
    update_keys = {k: v for k, v in payload.items() if k in allowed}
    if not update_keys:
        print('Nenhuma chave válida encontrada no JSON. Chaves permitidas:', ','.join(sorted(allowed)))
        sys.exit(4)

    engine = database.engine
    with engine.connect() as conn:
        try:
            set_clauses = []
            params = {'id': args.id}
            i = 0
            for k, v in update_keys.items():
                i += 1
                param_name = f'v{i}'
                set_clauses.append(f"{k} = :{param_name}")
                params[param_name] = v
            set_sql = ', '.join(set_clauses)
            sql = text(f"UPDATE instruments SET {set_sql} WHERE id = :id RETURNING id, name")
            res = conn.execute(sql, params)
            row = res.fetchone()
            if not row:
                print('Nenhum instrumento encontrado com id', args.id)
                sys.exit(5)
            else:
                print('Instrumento atualizado:', row[0], row[1])
        except Exception:
            print('Erro ao atualizar instrumento:', file=sys.stderr)
            traceback.print_exc()
            sys.exit(6)

if __name__ == '__main__':
    main()
