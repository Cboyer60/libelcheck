// Briques qui ont besoin du navigateur : clé d'installation (IndexedDB) et lecture de QR.
import jsQR from 'jsqr'
import { codeFromText } from './preuve'

export interface CleInstallation { keys: CryptoKeyPair; ephemere: boolean }

const req = <T>(r: IDBRequest<T>) => new Promise<T>((ok, ko) => { r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error) })

/**
 * Clé d'installation : la partie privée ne peut pas sortir du navigateur (extractable: false).
 * Elle reste dans IndexedDB d'un dossier à l'autre ; sans IndexedDB (navigation privée), clé jetable.
 */
export async function cleInstallation(): Promise<CleInstallation> {
  const gen = () => crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign', 'verify'])
  try {
    const open = indexedDB.open('libelcheck', 1)
    open.onupgradeneeded = () => open.result.createObjectStore('cles')
    const db = await req(open)
    let keys = await req<CryptoKeyPair | undefined>(db.transaction('cles').objectStore('cles').get('installation'))
    if (!keys) {
      keys = await gen()
      await req(db.transaction('cles', 'readwrite').objectStore('cles').put(keys, 'installation'))
    }
    return { keys, ephemere: false }
  } catch {
    return { keys: await gen(), ephemere: true }
  }
}

/** Demande au navigateur de ne pas effacer nos données (Safari efface après 7 jours sans visite). */
export const stockagePersistant = () => navigator.storage?.persist?.().catch(() => false) ?? Promise.resolve(false)

// BarcodeDetector n'est pas encore dans les types DOM de TypeScript.
interface Detecteur { detect(src: CanvasImageSource): Promise<{ rawValue: string }[]> }
declare const BarcodeDetector: { new (o: { formats: string[] }): Detecteur } | undefined
let detector: Detecteur | null = typeof BarcodeDetector === 'function' ? new BarcodeDetector({ formats: ['qr_code'] }) : null

/** Codes LibelCheck lus sur une image (réduite à 1024 px de large pour aller vite). */
export async function lireQR(src: HTMLCanvasElement): Promise<string[]> {
  const w = Math.min(1024, src.width), h = Math.round(src.height * w / src.width)
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  const ctx = c.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(src, 0, 0, w, h)
  let texts: string[] = []
  try {
    // Certains navigateurs ont BarcodeDetector sans le QR : on bascule alors sur jsQR (cas de Safari iOS).
    if (detector) texts = (await detector.detect(c).catch(() => { detector = null; return [] })).map(b => b.rawValue)
    if (!detector) { const r = jsQR(ctx.getImageData(0, 0, w, h).data, w, h); if (r) texts = [r.data] }
  } catch { /* image illisible : la photo est gardée sans QR */ }
  return texts.map(codeFromText).filter((c): c is string => !!c)
}

/** Ce que la capture remet à l'écran de résultat : le certificat et les fichiers JPEG. */
export interface ResultatCapture {
  cert: import('./preuve').Certificat
  fichiers: { blob: Blob; url: string }[]
}
