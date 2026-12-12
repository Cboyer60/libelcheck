// Galerie interne : chaque prise (certificat + JPEG intacts) reste sur ce téléphone, dans IndexedDB.
import { ouvrirBase, req } from './base'
import type { Certificat } from './preuve'

export interface DossierEnregistre { id: string; cert: Certificat; photos: Blob[] }

const magasin = async (mode: IDBTransactionMode = 'readonly') => (await ouvrirBase()).transaction('dossiers', mode).objectStore('dossiers')

/** Range une prise ; une reprise du même dossier a un autre début, donc une autre entrée. */
export async function enregistrer(cert: Certificat, photos: Blob[]): Promise<string> {
  const id = `${cert.dossier}-${cert.role}-${cert.debut}`
  await req((await magasin('readwrite')).put({ id, cert, photos } satisfies DossierEnregistre, id))
  return id
}

/** Du plus récent au plus ancien. */
export async function lister(): Promise<DossierEnregistre[]> {
  const tous = await req((await magasin()).getAll()) as DossierEnregistre[]
  return tous.sort((a, b) => b.cert.debut.localeCompare(a.cert.debut))
}

export async function supprimer(id: string): Promise<void> {
  await req((await magasin('readwrite')).delete(id))
}

/** Empreinte SHA-256 → photo, pour que « Vérifier » retrouve les photos prises sur ce téléphone. */
export async function photosParEmpreinte(): Promise<Map<string, Blob>> {
  const m = new Map<string, Blob>()
  for (const d of await lister()) d.cert.photos.forEach((p, i) => d.photos[i] && m.set(p.sha256, d.photos[i]))
  return m
}
