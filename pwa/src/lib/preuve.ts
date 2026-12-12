// Logique de preuve, sans accès au DOM : testée avec vitest (src/lib/preuve.test.ts).

export interface Etape { texte: string; qr?: boolean; facultatif?: boolean }
export interface Bornes { min: number; max: number }

/** Ce qui est enchaîné et signé pour chaque photo. */
export interface Maillon {
  rang: number
  etape: string
  sha256: string
  heure_tel: string // ISO, horloge du téléphone : modifiable, gardée pour comparaison
  chrono_ms: number // performance.now() depuis l'ouverture du dossier : insensible au réglage de l'heure
  qr: string | null // code lu sur la photo, celui du dossier ou un autre
}
export interface PhotoCertifiee extends Maillon { maillon: string; signature: string; taille: number; resolution: string; fichier: string }
export interface Conformite { niveau: 'complet' | 'partiel' | 'faible'; raisons: string[] }
export interface Certificat {
  application: 'LibelCheck'
  version: string
  avertissement: string
  dossier: string
  plateforme?: Plateforme // absent des certificats d'avant le préfixe
  role: Role
  debut: string
  fin: string
  h0: string
  installation: { empreinte: string; cle_publique: JsonWebKey; cle_ephemere: boolean; stockage_persistant: boolean }
  bornes_ecarts_s: Bornes
  reprises: number
  conformite: Conformite
  photos: PhotoCertifiee[]
  appareil: { navigateur: string; camera: string }
}
export type Role = 'vendeur' | 'acheteur'
export type Plateforme = 'vinted' | 'leboncoin'

// Le QR imprimé porte le code seul : la plateforme n'est connue qu'à l'ouverture du dossier, le préfixe ne sert qu'à l'affichage.
export const PLATEFORMES: Record<Plateforme, { nom: string; prefixe: string }> = {
  vinted: { nom: 'Vinted', prefixe: 'VIN' },
  leboncoin: { nom: 'Leboncoin', prefixe: 'LBC' },
}
const PREFIXE_RE = new RegExp(`^(${Object.values(PLATEFORMES).map(p => p.prefixe).join('|')})-`)

/** Plateforme désignée par le préfixe d'un code tapé (« LBC-K7MX4P »), sinon null. */
export function plateformeDuTexte(text: unknown): Plateforme | null {
  const pre = PREFIXE_RE.exec(String(text ?? '').trim().toUpperCase())?.[1]
  return (Object.keys(PLATEFORMES) as Plateforme[]).find(p => PLATEFORMES[p].prefixe === pre) ?? null
}

/** « VIN-K7MX4P » ; le code seul si la plateforme est absente ou inconnue (certificat ancien ou modifié). */
export function nomDossier(code: string, plateforme?: string | null): string {
  const p = Object.hasOwn(PLATEFORMES, plateforme ?? '') ? PLATEFORMES[plateforme as Plateforme] : null
  return p ? `${p.prefixe}-${code}` : code
}

// Pas de 0/O, 1/I/L : le code doit pouvoir s'écrire à la main sur un colis.
const ALPHA = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'
export const CODE_LEN = 6
const CODE_RE = new RegExp(`^[${ALPHA}]{${CODE_LEN}}$`)

export function newCode(): string {
  return Array.from(crypto.getRandomValues(new Uint32Array(CODE_LEN)), x => ALPHA[x % ALPHA.length]).join('')
}

/** Texte lu dans un QR ou tapé : une URL « ...?c=CODE » ou le code seul. null si invalide. */
export function codeFromText(text: unknown): string | null {
  let s = String(text ?? '')
  try { s = new URL(s).searchParams.get('c') ?? s } catch { /* pas une URL : code tapé */ }
  s = s.trim().toUpperCase().replace(PREFIXE_RE, '') // « VIN-K7MX4P » tapé depuis un PDF ou un nom de fichier
  return CODE_RE.test(s) ? s : null
}

const hex = (buf: ArrayBuffer) => Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2, '0')).join('')

export async function sha256Hex(blob: Blob): Promise<string> {
  return hex(await crypto.subtle.digest('SHA-256', await blob.arrayBuffer()))
}

export const randomHex = (bytes = 32) => hex(crypto.getRandomValues(new Uint8Array(bytes)).buffer)

// Chaîne de hashes : chaque maillon couvre la photo, ses heures, son étape et le maillon précédent.
// Retirer, modifier ou déplacer une photo casse tous les maillons suivants.
export const linkHash = (prev: string, p: Maillon) =>
  sha256Hex(new Blob([JSON.stringify([prev, p.sha256, p.heure_tel, p.chrono_ms, p.rang, p.etape, p.qr])]))

const ECDSA = { name: 'ECDSA', hash: 'SHA-256' }
const enc = (s: string) => new TextEncoder().encode(s)

export async function signLink(privateKey: CryptoKey, maillon: string): Promise<string> {
  return btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.sign(ECDSA, privateKey, enc(maillon)))))
}

type ChaineSignee = Pick<Certificat, 'h0'> & { installation: { cle_publique: JsonWebKey }; photos: (Maillon & { maillon: string; signature: string })[] }

/** Liste des problèmes : vide si la chaîne est intacte et signée par la clé du certificat. */
export async function verifyChain(cert: ChaineSignee): Promise<string[]> {
  const key = await crypto.subtle.importKey('jwk', cert.installation.cle_publique, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify'])
  let prev = cert.h0
  for (const p of cert.photos) {
    if (await linkHash(prev, p) !== p.maillon) return [`photo ${p.rang} : la chaîne est cassée (photo modifiée, retirée ou déplacée)`]
    const sig = Uint8Array.from(atob(p.signature), c => c.charCodeAt(0))
    if (!await crypto.subtle.verify(ECDSA, key, sig, enc(p.maillon))) return [`photo ${p.rang} : signature invalide pour cette installation`]
    prev = p.maillon
  }
  return []
}

// Au-delà, l'horloge du téléphone et le chrono ne racontent plus la même durée :
// mise en veille qui fige le chrono, ou heure changée à la main.
const DERIVE_MAX_MS = 2000

/**
 * Niveau de conformité : on avertit, on ne bloque jamais.
 * Complet : aucun problème. Partiel : un seul. Faible : photo obligatoire manquante, QR jamais lu, ou plusieurs problèmes.
 */
export function conformite(photos: Maillon[], etapes: Etape[], code: string, { min, max }: Bornes): Conformite {
  const raisons: string[] = []
  let graves = 0
  const faites = new Set(photos.map(p => p.etape))
  for (const e of etapes) if (!e.facultatif && !faites.has(e.texte)) { raisons.push(`Photo manquante : ${e.texte}`); graves++ }
  const avecQr = photos.filter(p => etapes.find(e => e.texte === p.etape)?.qr)
  if (avecQr.length && !avecQr.some(p => p.qr === code)) { raisons.push('QR du dossier jamais lu sur les photos'); graves++ }
  else for (const p of avecQr) if (p.qr !== code) raisons.push(`QR du dossier non lu sur la photo ${p.rang}`)
  for (let i = 1; i < photos.length; i++) {
    const a = photos[i - 1], b = photos[i], ms = b.chrono_ms - a.chrono_ms, s = Math.round(ms / 1000)
    if (s < min) raisons.push(`Photos ${a.rang} et ${b.rang} trop rapprochées : ${s} s (minimum ${min} s)`)
    if (s > max) raisons.push(`Photos ${a.rang} et ${b.rang} trop espacées : ${s} s (maximum ${max} s)`)
    const derive = Math.abs(Date.parse(b.heure_tel) - Date.parse(a.heure_tel) - ms)
    if (derive > DERIVE_MAX_MS) raisons.push(`Photos ${a.rang} et ${b.rang} : l'horloge du téléphone et le chrono diffèrent de ${Math.round(derive / 1000)} s (mise en veille ou heure changée)`)
  }
  const niveau = graves || raisons.length > 1 ? 'faible' : raisons.length ? 'partiel' : 'complet'
  return { niveau, raisons }
}
