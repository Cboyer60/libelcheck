import { describe, expect, test } from 'vitest'
import { codeFromText, conformite, linkHash, newCode, nomDossier, plateformeDuTexte, sha256Hex, signLink, verifyChain, type Etape, type Maillon } from './preuve'

test('newCode : 6 caractères lisibles, différents à chaque appel', () => {
  const codes = new Set(Array.from({ length: 500 }, newCode))
  expect(codes.size).toBe(500)
  for (const c of codes) expect(c).toMatch(/^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{6}$/)
})

test('codeFromText : URL du QR, code tapé, ou rejet', () => {
  expect(codeFromText('https://cboyer60.github.io/libelcheck/?c=AB23CD')).toBe('AB23CD')
  expect(codeFromText(' ab23cd ')).toBe('AB23CD')
  expect(codeFromText('AB23C0')).toBeNull() // 0 exclu
  expect(codeFromText('https://exemple.fr/')).toBeNull()
  expect(codeFromText('<img src=x>')).toBeNull()
  expect(codeFromText(null)).toBeNull()
  expect(codeFromText('vin-ab23cd')).toBe('AB23CD') // préfixe de plateforme accepté
  expect(codeFromText('LBC-AB23CD')).toBe('AB23CD')
  expect(codeFromText('XYZ-AB23CD')).toBeNull()
})

test('nomDossier : préfixe de la plateforme, code seul sinon', () => {
  expect(nomDossier('AB23CD', 'vinted')).toBe('VIN-AB23CD')
  expect(nomDossier('AB23CD', 'leboncoin')).toBe('LBC-AB23CD')
  expect(nomDossier('AB23CD')).toBe('AB23CD')
  expect(nomDossier('AB23CD', 'toString')).toBe('AB23CD') // certificat modifié : pas de crash
})

test('plateformeDuTexte : préfixe tapé, sinon null', () => {
  expect(plateformeDuTexte(' lbc-ab23cd')).toBe('leboncoin')
  expect(plateformeDuTexte('VIN-AB23CD')).toBe('vinted')
  expect(plateformeDuTexte('AB23CD')).toBeNull()
  expect(plateformeDuTexte('https://cboyer60.github.io/libelcheck/?c=AB23CD')).toBeNull()
})

test('sha256Hex : empreinte connue de « abc »', async () => {
  expect(await sha256Hex(new Blob(['abc']))).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')
})

// Construit une chaîne de n photos signée comme le fait la capture.
async function chaine(n: number) {
  const keys = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign', 'verify'])
  const cert = { h0: 'a'.repeat(64), installation: { cle_publique: await crypto.subtle.exportKey('jwk', keys.publicKey) }, photos: [] as (Maillon & { maillon: string; signature: string })[] }
  let prev = cert.h0
  for (let i = 0; i < n; i++) {
    const p: Maillon = { rang: i + 1, etape: 'étape ' + i, sha256: String(i).repeat(64), heure_tel: `2026-12-12T12:00:0${i}.000Z`, chrono_ms: i * 5000, qr: null }
    const maillon = await linkHash(prev, p)
    cert.photos.push({ ...p, maillon, signature: await signLink(keys.privateKey, maillon) })
    prev = maillon
  }
  return cert
}

describe('verifyChain', () => {
  test('chaîne intacte acceptée', async () => {
    expect(await verifyChain(await chaine(3))).toEqual([])
  })

  test('photo modifiée, retirée ou réordonnée détectée', async () => {
    const modif = await chaine(3)
    modif.photos[1].etape = 'autre chose'
    expect((await verifyChain(modif))[0]).toMatch(/photo 2/)

    const retiree = await chaine(3)
    retiree.photos.splice(1, 1)
    expect((await verifyChain(retiree))[0]).toMatch(/photo 3/)

    const inverse = await chaine(3)
    inverse.photos.reverse()
    expect((await verifyChain(inverse)).length).toBeGreaterThan(0)
  })

  test("signature d'une autre installation refusée", async () => {
    const cert = await chaine(2), autre = await chaine(2)
    cert.installation = autre.installation
    expect((await verifyChain(cert))[0]).toMatch(/signature/)
  })
})

describe('conformite', () => {
  const ETAPES: Etape[] = [{ texte: 'A' }, { texte: 'B', qr: true }, { texte: 'C', facultatif: true }]
  const BORNES = { min: 3, max: 90 }
  const ph = (rang: number, etape: string, s: number, extra: Partial<Maillon> = {}): Maillon =>
    ({ rang, etape, sha256: '', chrono_ms: s * 1000, heure_tel: new Date(Date.UTC(2026, 11, 12, 12, 0, s)).toISOString(), qr: null, ...extra })

  test('complet quand tout est là, photo facultative absente', () => {
    expect(conformite([ph(1, 'A', 0), ph(2, 'B', 20, { qr: 'AB23CD' })], ETAPES, 'AB23CD', BORNES)).toEqual({ niveau: 'complet', raisons: [] })
  })

  test('partiel avec un seul écart hors bornes', () => {
    const r = conformite([ph(1, 'A', 0), ph(2, 'B', 200, { qr: 'AB23CD' })], ETAPES, 'AB23CD', BORNES)
    expect(r.niveau).toBe('partiel')
    expect(r.raisons[0]).toMatch(/200 s/)
  })

  test("faible si le QR du dossier n'est jamais lu ou si une photo manque", () => {
    expect(conformite([ph(1, 'A', 0), ph(2, 'B', 20, { qr: 'ZZZZZZ' })], ETAPES, 'AB23CD', BORNES).niveau).toBe('faible')
    expect(conformite([ph(1, 'A', 0)], ETAPES, 'AB23CD', BORNES).niveau).toBe('faible')
  })

  test('horloge du téléphone et chrono en désaccord signalés', () => {
    const p2 = ph(2, 'B', 20, { qr: 'AB23CD', heure_tel: new Date(Date.UTC(2026, 11, 12, 12, 5, 0)).toISOString() })
    const r = conformite([ph(1, 'A', 0), p2], ETAPES, 'AB23CD', BORNES)
    expect(r.niveau).toBe('partiel')
    expect(r.raisons[0]).toMatch(/horloge/)
  })
})
