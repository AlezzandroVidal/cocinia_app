// Ruta de la mesa dentro del QR: /r/<restaurante>/mesa/<token>
const TABLE_PATH = /^\/r\/[\w-]+\/mesa\/[\w-]+\/?$/;

/** Ruta de la mesa si el QR es de Cocinia; null si es cualquier otro código */
export function tableLink(raw: string): string | null {
  try {
    const { pathname } = new URL(raw.trim(), window.location.origin);
    return TABLE_PATH.test(pathname) ? pathname : null;
  } catch {
    return null;
  }
}
