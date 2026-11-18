import os

# Antes de importar la app: la configuración exige un secreto de sesión de mesa
os.environ.setdefault("TABLE_SESSION_SECRET", "test-secret-for-table-sessions-0123456789")
