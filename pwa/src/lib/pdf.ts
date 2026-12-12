// Certificat PDF : lisible par une personne, et vérifiable. Les photos y sont intégrées sans réencodage
// (flux DCTDecode = octets du JPEG d'origine) et le certificat technique y est joint en pièce jointe.
import { decodePDFRawStream, PDFDocument, PDFName, PDFRawStream, rgb, StandardFonts, type PDFFont, type PDFPage } from 'pdf-lib'
import { nomDossier, PLATEFORMES, type Certificat } from './preuve'

const NAVY = rgb(11 / 255, 25 / 255, 44 / 255), CYAN = rgb(0, 210 / 255, 196 / 255), GRIS = rgb(0.39, 0.45, 0.55)
const VERT = rgb(4 / 255, 120 / 255, 87 / 255), ORANGE = rgb(180 / 255, 83 / 255, 9 / 255), ROUGE = rgb(201 / 255, 60 / 255, 60 / 255)
const W = 595.28, H = 841.89, M = 40

const date = (iso: string) => new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })
const heure = (iso: string) => new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })

/** Les polices standard ne codent que WinAnsi : tout autre caractère devient « ? » au lieu de faire échouer le PDF. */
function lisible(font: PDFFont, s: string): string {
  return [...s.replace(/[  ]/g, ' ')].map(c => { try { font.encodeText(c); return c } catch { return '?' } }).join('')
}
function lignes(font: PDFFont, s: string, taille: number, largeur: number): string[] {
  const res: string[] = []
  let l = ''
  for (const mot of lisible(font, s).split(' ')) {
    const essai = l ? l + ' ' + mot : mot
    if (l && font.widthOfTextAtSize(essai, taille) > largeur) { res.push(l); l = mot } else l = essai
  }
  return l ? [...res, l] : res
}

export async function creerPdf(cert: Certificat, photos: Uint8Array[], opts: { url: string; logo?: Uint8Array }): Promise<Uint8Array> {
  const doc = await PDFDocument.create()
  const nom = nomDossier(cert.dossier, cert.plateforme)
  const titre = cert.role === 'vendeur' ? "Certificat d'emballage" : "Certificat d'ouverture"
  doc.setTitle(`LibelCheck ${nom} : ${titre.toLowerCase()}`)
  doc.setAuthor('LibelCheck')
  doc.setCreator('LibelCheck ' + cert.version)
  const f = await doc.embedFont(StandardFonts.Helvetica), fb = await doc.embedFont(StandardFonts.HelveticaBold)
  const logo = opts.logo && await doc.embedPng(opts.logo)
  const pages: PDFPage[] = []
  let page!: PDFPage, y = 0

  const texte = (s: string, x: number, taille: number, { font = f, color = NAVY, largeur = W - 2 * M - (x - M), interligne = 1.35 } = {}) => {
    for (const l of lignes(font, s, taille, largeur)) { page.drawText(l, { x, y: y - taille, size: taille, font, color }); y -= taille * interligne }
  }
  const nouvellePage = () => {
    page = doc.addPage([W, H]); pages.push(page)
    page.drawRectangle({ x: 0, y: H - 64, width: W, height: 64, color: NAVY })
    if (logo) page.drawImage(logo, { x: M, y: H - 46, width: 28 * logo.width / logo.height, height: 28 })
    else page.drawText('LibelCheck', { x: M, y: H - 40, size: 20, font: fb, color: CYAN })
    page.drawText(titre, { x: W - M - fb.widthOfTextAtSize(titre, 13), y: H - 38, size: 13, font: fb, color: rgb(1, 1, 1) })
    y = H - 64 - 28
  }

  nouvellePage()
  texte(`Dossier ${nom}`, M, 22, { font: fb })
  const vente = cert.plateforme && Object.hasOwn(PLATEFORMES, cert.plateforme) ? `Vente ${PLATEFORMES[cert.plateforme].nom} · ` : ''
  texte(`${vente}Côté ${cert.role} · ${cert.photos.length} photos prises le ${date(cert.debut)}, de ${heure(cert.debut)} à ${heure(cert.fin)}`, M, 11, { color: GRIS })
  y -= 10

  // Bandeau de conformité
  const n = cert.conformite.niveau, couleur = n === 'complet' ? VERT : n === 'partiel' ? ORANGE : ROUGE
  const phrase = { complet: 'Conformité complète : toutes les photos demandées, dans les temps', partiel: 'Conformité partielle : une remarque', faible: 'Conformité faible : photo ou QR manquant, ou plusieurs remarques' }[n]
  const raisons = cert.conformite.raisons.flatMap(r => lignes(f, '- ' + r, 10, W - 2 * M - 24))
  const h = 34 + raisons.length * 13.5
  page.drawRectangle({ x: M, y: y - h, width: W - 2 * M, height: h, borderColor: couleur, borderWidth: 1.5, color: rgb(1, 1, 1) })
  page.drawRectangle({ x: M, y: y - h, width: 6, height: h, color: couleur })
  y -= 12
  texte(phrase, M + 18, 12, { font: fb, color: couleur })
  for (const r of raisons) { page.drawText(r, { x: M + 18, y: y - 10, size: 10, font: f, color: NAVY }); y -= 13.5 }
  y -= 22

  // Photos, deux par ligne
  const gap = 16, cw = (W - 2 * M - gap) / 2, ih = 170, ch = ih + 50
  for (let i = 0; i < cert.photos.length; i++) {
    const p = cert.photos[i], col = i % 2
    if (col === 0 && y - ch < 110) nouvellePage()
    const x = M + col * (cw + gap), haut = y
    const img = await doc.embedJpg(photos[i])
    const k = Math.min(cw / img.width, ih / img.height)
    page.drawRectangle({ x, y: haut - ih, width: cw, height: ih, color: rgb(0.945, 0.961, 0.976) })
    page.drawImage(img, { x: x + (cw - img.width * k) / 2, y: haut - ih + (ih - img.height * k) / 2, width: img.width * k, height: img.height * k })
    y = haut - ih - 6
    texte(`${p.rang}. ${p.etape}`, x, 10, { font: fb, largeur: cw })
    const qr = p.qr === cert.dossier ? ' · QR du colis lu' : ''
    texte(`${date(p.heure_tel)} à ${heure(p.heure_tel)}${qr}`, x, 9, { color: GRIS, largeur: cw })
    y = col === 1 || i === cert.photos.length - 1 ? haut - ch : haut
  }

  // Comment vérifier
  if (y < 140) nouvellePage()
  y -= 6
  page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 0.5, color: GRIS })
  y -= 14
  texte('Comment vérifier ce certificat', M, 12, { font: fb })
  texte(`Déposez ce PDF sur la page « Vérifier » de LibelCheck : ${opts.url}`, M, 10)
  texte(`L'empreinte de chaque photo y est recalculée : une photo retouchée, retirée ou remplacée est signalée. Les photos sont intégrées à ce PDF sans modification, et le certificat technique y est joint.`, M, 10)
  y -= 4
  texte(`Photos signées par le téléphone ${cert.installation.empreinte}. Heures données par l'horloge du téléphone. LibelCheck atteste des photos prises et de leur ordre ; ce document n'est pas un avis juridique.`, M, 9, { color: GRIS })

  pages.forEach((p, i) => p.drawText(`${nom} · page ${i + 1}/${pages.length}`, { x: M, y: 24, size: 8, font: f, color: GRIS }))
  await doc.attach(new TextEncoder().encode(JSON.stringify(cert, null, 2)), `libelcheck-${nom}-${cert.role}-certificat.json`, {
    mimeType: 'application/json', description: 'Certificat technique LibelCheck',
  })
  return doc.save()
}

/** Le certificat joint et les JPEG intégrés, ou null si ce n'est pas un certificat PDF LibelCheck. */
export async function lirePdf(octets: Uint8Array): Promise<{ cert: Certificat; images: Uint8Array[] } | null> {
  let doc: PDFDocument
  try { doc = await PDFDocument.load(octets, { updateMetadata: false }) } catch { return null }
  let cert: Certificat | null = null
  const images: Uint8Array[] = []
  for (const [, obj] of doc.context.enumerateIndirectObjects()) {
    if (!(obj instanceof PDFRawStream)) continue
    const d = obj.dict
    if (d.get(PDFName.of('Type')) === PDFName.of('EmbeddedFile')) {
      try {
        const c = JSON.parse(new TextDecoder().decode(decodePDFRawStream(obj).decode()))
        if (c?.application === 'LibelCheck' && Array.isArray(c.photos)) cert = c
      } catch { /* autre pièce jointe */ }
    } else if (d.get(PDFName.of('Subtype')) === PDFName.of('Image') && d.get(PDFName.of('Filter')) === PDFName.of('DCTDecode')) {
      images.push(obj.contents)
    }
  }
  return cert && { cert, images }
}
