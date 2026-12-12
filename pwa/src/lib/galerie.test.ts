import 'fake-indexeddb/auto'
import { expect, test } from 'vitest'
import { enregistrer, lister, photosParEmpreinte, supprimer } from './galerie'
import { ouvrirBase, req } from './base'
import { sha256Hex, type Certificat } from './preuve'

const cert = (dossier: string, debut: string, sha: string[]) =>
  ({ dossier, role: 'vendeur', debut, photos: sha.map((sha256, i) => ({ rang: i + 1, sha256 })) }) as unknown as Certificat

// Doit passer en premier : la base existe alors en v1, comme sur les téléphones déjà utilisés.
test('passer la base en v2 garde la clé d\'installation', async () => {
  const v1 = indexedDB.open('libelcheck', 1)
  v1.onupgradeneeded = () => v1.result.createObjectStore('cles')
  const db1 = await req(v1)
  await req(db1.transaction('cles', 'readwrite').objectStore('cles').put('ma-cle', 'installation'))
  db1.close()
  expect(await req((await ouvrirBase()).transaction('cles').objectStore('cles').get('installation'))).toBe('ma-cle')
})

test('la galerie range, liste du plus récent au plus ancien, retrouve par empreinte et supprime', async () => {
  const a = new Blob(['photo a']), b = new Blob(['photo b'])
  const [ha, hb] = await Promise.all([sha256Hex(a), sha256Hex(b)])
  const id1 = await enregistrer(cert('AB23CD', '2026-12-10T10:00:00.000Z', [ha]), [a])
  await enregistrer(cert('K7MX4P', '2026-12-12T10:00:00.000Z', [hb]), [b])

  const liste = await lister()
  expect(liste.map(d => d.cert.dossier)).toEqual(['K7MX4P', 'AB23CD'])
  expect(await liste[1].photos[0].text()).toBe('photo a')

  const m = await photosParEmpreinte()
  expect(await m.get(ha)?.text()).toBe('photo a')
  expect(await m.get(hb)?.text()).toBe('photo b')

  await supprimer(id1)
  expect((await lister()).map(d => d.cert.dossier)).toEqual(['K7MX4P'])
})
