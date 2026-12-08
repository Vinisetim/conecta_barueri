import sys, os
sys.path.insert(0, os.path.abspath(os.path.dirname(__file__) + '/..'))
from app import create_app, db
app = create_app()
with app.app_context():
    tables = db.session.execute(db.text("""
        SELECT table_schema, table_name 
        FROM information_schema.tables 
        WHERE table_schema NOT IN ('information_schema', 'pg_catalog')
        ORDER BY table_schema, table_name;
    """)).fetchall()
    for s, t in tables:
        print(f'{s}.{t}')
