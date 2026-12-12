// Base IndexedDB de l'application, à part de navigateur.ts pour ne pas tirer jsQR dans la galerie.
export const req = <T>(r: IDBRequest<T>) => new Promise<T>((ok, ko) => { r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error) })

/** Base locale : « cles » (clé d'installation) et, depuis la v2, « dossiers » (galerie). */
let base: Promise<IDBDatabase> | undefined
export function ouvrirBase(): Promise<IDBDatabase> {
  if (base) return base
  const open = indexedDB.open('libelcheck', 2)
  open.onupgradeneeded = () => {
    for (const s of ['cles', 'dossiers']) if (!open.result.objectStoreNames.contains(s)) open.result.createObjectStore(s)
  }
  return (base = req(open))
}
