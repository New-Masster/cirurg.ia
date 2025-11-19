#!/usr/bin/env python3
"""
scripts/db_fix_scans.py

Utilitário mínimo para inspecionar e corrigir privilégios e histórico da tabela `scans`.

Como usar:
  .venv\Scripts\python.exe scripts\db_fix_scans.py

O script tentará ler a variável de ambiente DB_URL; se não existir, pede que você cole
uma URL de conexão no formato postgresql://user:pass@host:port/dbname

Aviso: para aplicar GRANTs é preciso usar um usuário com privilégios (ex.: postgres).
Este script não instala ferramentas externas e faz um dump simples (JSON) dos últimos
registros antes de executar atualizações.
"""

import os
import sys
import json
from getpass import getpass
from sqlalchemy import create_engine, text


def prompt(msg, default=None):
    if default:
        v = input(f"{msg} [{default}]: ")
        return v.strip() or default
    return input(f"{msg}: ").strip()


def main():
    db_url = os.getenv('DB_URL')
    if not db_url:
        print('DB_URL não encontrada no ambiente.')
        db_url = prompt('Cole a DB URL (postgresql://user:pass@host:port/dbname)')
        if not db_url:
            print('DB URL necessária. Saindo.')
            sys.exit(1)

    app_user = prompt('Usuário da aplicação (receberá GRANTs)', 'admin')

    print('\nConectando ao banco...')
    engine = create_engine(db_url)

    with engine.connect() as conn:
        print('\nInformação da tabela `scans`')
        try:
            tbl_owner = conn.execute(text("SELECT tablename, tableowner FROM pg_tables WHERE tablename='scans';")).mappings().all()
            for r in tbl_owner:
                print('  ', r)
        except Exception as e:
            print('  Não foi possível consultar pg_tables:', e)

        try:
            grants = conn.execute(text("SELECT grantee, privilege_type FROM information_schema.role_table_grants WHERE table_name='scans';")).mappings().all()
            print('\nPrivilégios atuais (information_schema.role_table_grants):')
            if grants:
                for g in grants:
                    print('  ', g['grantee'], g['privilege_type'])
            else:
                print('  Nenhum grant registrado para a tabela scans.')
        except Exception as e:
            print('  Falha ao consultar privilégios:', e)

        # Dump rápido dos últimos 50 rows para JSON (backup simples)
        print('\nExportando últimos 50 registros de scans para scans_backup.json (no diretório atual)')
        try:
            rows = conn.execute(text("SELECT id, user_id, photo, was_detected, photo_taken_at, requested_at, created_at, statistics FROM public.scans ORDER BY created_at DESC LIMIT 50;"))
            out = [dict(r._mapping) for r in rows]
            # Serializar datetime como isoformat
            def fix(v):
                if hasattr(v, 'isoformat'):
                    return v.isoformat()
                return v
            out_fixed = [{k: fix(v) for k, v in row.items()} for row in out]
            with open('scans_backup.json', 'w', encoding='utf-8') as f:
                json.dump(out_fixed, f, ensure_ascii=False, indent=2)
            print('  Exportado', len(out_fixed), 'registros para scans_backup.json')
        except Exception as e:
            print('  Falha ao exportar backup:', e)

        # Aplica GRANTs
        print(f"\nAplicar GRANTs para usuário '{app_user}'? (requer usuário com privilégios) ")
        do_grant = prompt('Digite y para aplicar', 'n')
        if do_grant.lower().startswith('y'):
            try:
                with conn.begin():
                    conn.execute(text(f"GRANT USAGE ON SCHEMA public TO \"{app_user}\";"))
                    conn.execute(text(f"GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.scans TO \"{app_user}\";"))
                print('  GRANTs aplicados com sucesso.')
            except Exception as e:
                print('  Falha ao aplicar GRANTs:', e)
        else:
            print('  Pulando aplicação de GRANTs.')

        # Oferece backfill de requested_at
        print('\nBackfill: preencher requested_at = created_at where requested_at IS NULL? (recomendado)')
        do_backfill = prompt('Digite y para executar o UPDATE', 'n')
        if do_backfill.lower().startswith('y'):
            try:
                with conn.begin():
                    res = conn.execute(text("UPDATE public.scans SET requested_at = created_at WHERE requested_at IS NULL;"))
                    print('  Linhas atualizadas:', res.rowcount)
            except Exception as e:
                print('  Falha no backfill:', e)
        else:
            print('  Pulando backfill.')

    print('\nPronto. Revise scans_backup.json e teste novamente o app. Se ocorrerem erros, cole o traceback aqui.')


if __name__ == '__main__':
    main()
