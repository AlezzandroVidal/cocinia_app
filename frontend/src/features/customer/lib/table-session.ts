export interface StoredTableSession {
  token: string;
  expiresAt: string;
  tableNumber: number;
  restaurantName: string;
}

const key = (slug: string) => `cocinia:mesa:${slug}`;

export function loadTableSession(slug: string): StoredTableSession | null {
  try {
    const raw = localStorage.getItem(key(slug));
    const session = raw ? (JSON.parse(raw) as StoredTableSession) : null;
    return session && new Date(session.expiresAt) > new Date() ? session : null;
  } catch {
    return null;
  }
}

export function saveTableSession(slug: string, session: StoredTableSession) {
  try {
    localStorage.setItem(key(slug), JSON.stringify(session));
  } catch {
    // Sin almacenamiento (modo privado): la sesión vive solo en esta pestaña
  }
}

export function clearTableSession(slug: string) {
  try {
    localStorage.removeItem(key(slug));
  } catch {
    // Nada que limpiar
  }
}
