from pathlib import Path
import sys
ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))
from backend import database
from sqlalchemy import text

with database.engine.connect() as conn:
    try:
        r = conn.execute(text("SELECT schemaname, tablename, tableowner FROM pg_tables WHERE tablename='scans'"))
        rows = r.fetchall()
        for row in rows:
            print(dict(row))
    except Exception as e:
        print('ERR', e)
