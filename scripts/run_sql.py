import os
import sys

import psycopg

if __name__ == "__main__":
    path = sys.argv[1]
    with psycopg.connect(os.environ["SUPABASE_DB_URL"]) as connection:
        connection.execute(open(path, encoding="utf-8").read())
    print(f"Aplicado: {path}")
