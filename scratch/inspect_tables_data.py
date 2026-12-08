import sys, os
sys.path.insert(0, os.path.abspath(os.path.dirname(__file__) + '/..'))
from app import create_app, db
app = create_app()
with app.app_context():
    for tbl in ['indicador', 'ods', 'apresentador', 'slot_flexivel', 'templates']:
        print(f"\n=== TABLE apresentacao.{tbl} ===")
        cols = db.session.execute(db.text(f"""
            SELECT column_name, data_type 
            FROM information_schema.columns 
            WHERE table_schema = 'apresentacao' AND table_name = '{tbl}'
        """)).fetchall()
        for c, t in cols:
            print(f"  {c}: {t}")
        
        rows = db.session.execute(db.text(f"SELECT * FROM apresentacao.{tbl} LIMIT 5")).fetchall()
        print(f"  Row count sample: {len(rows)}")
        for r in rows:
            print(f"    {r}")
