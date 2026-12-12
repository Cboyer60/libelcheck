<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { nomDossier, sha256Hex, verifyChain, type Certificat, type PhotoCertifiee } from '../lib/preuve'

interface Bilan { ok: boolean; titre: string; detail: string }
interface LignePhoto { nom: string; url: string; hash: string; trouvee?: PhotoCertifiee }

const cert = ref<Certificat | null>(null), certNom = ref('')
const bilan = ref<Bilan | null>(null)
const photos = ref<LignePhoto[]>([])
const enCours = ref(false)
// empreinte → URL de la photo, extraite du PDF ou retrouvée dans la galerie de ce téléphone
const images = ref<Map<string, { url: string; galerie: boolean }>>(new Map())
const estPdf = ref(false)

const date = (iso: string) => new Date(iso).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' })
const fichiers = (e: Event) => [...((e.target as HTMLInputElement).files ?? [])]

async function choisirCertificat(e: Event) {
  const f = fichiers(e)[0]
  if (!f) return
  certNom.value = f.name
  cert.value = null
  libererImages()
  estPdf.value = false
  enCours.value = true
  try {
    let c: Certificat, manquantes: string[] = []
    if (f.type === 'application/pdf' || /\.pdf$/i.test(f.name)) {
      const { lirePdf } = await import('../lib/pdf')
      const lu = await lirePdf(new Uint8Array(await f.arrayBuffer()))
      if (!lu) return void (bilan.value = { ok: false, titre: 'PDF non reconnu', detail: 'Ce PDF n\'est pas un certificat LibelCheck, ou il a été réenregistré par un autre logiciel, ce qui en retire le certificat technique.' })
      c = lu.cert
      const m = new Map<string, { url: string; galerie: boolean }>()
      for (const img of lu.images) m.set(await sha256Hex(new Blob([img as BlobPart])), { url: URL.createObjectURL(new Blob([img as BlobPart], { type: 'image/jpeg' })), galerie: false })
      images.value = m
      estPdf.value = true
      // La photo affichée dans le PDF doit être, octet pour octet, celle qui a été signée.
      manquantes = c.photos.filter(p => !m.has(p.sha256)).map(p => `photo ${p.rang} absente du PDF ou modifiée`)
    } else {
      try { c = JSON.parse(await f.text()) } catch { return void (bilan.value = { ok: false, titre: 'Fichier illisible', detail: 'Ce fichier n\'est pas un certificat LibelCheck (PDF attendu).' }) }
    }
    if (!Array.isArray(c?.photos)) return void (bilan.value = { ok: false, titre: 'Certificat inconnu', detail: 'Ce fichier ne vient pas de la capture photo LibelCheck.' })
    const erreurs = [...await verifyChain(c).catch(() => ['clé publique ou signature illisible']), ...manquantes]
    await chercherDansGalerie(c)
    cert.value = c
    bilan.value = erreurs.length
      ? { ok: false, titre: 'Dossier altéré', detail: `Le dossier a été modifié après la prise : ${erreurs.join(' ; ')}.` }
      : { ok: true, titre: 'Dossier intact', detail: `${c.photos.length} photos, dans l'ordre de prise, signées par le même téléphone. Rien n'a été retiré, ajouté ni modifié depuis.` }
    comparer()
  } finally {
    enCours.value = false
  }
}

async function choisirPhotos(e: Event) {
  photos.value.forEach(p => URL.revokeObjectURL(p.url))
  photos.value = await Promise.all(fichiers(e).map(async f => ({ nom: f.name, url: URL.createObjectURL(f), hash: await sha256Hex(f) })))
  comparer()
}
// Une photo est authentique si son empreinte est celle d'une photo du certificat.
function comparer() {
  for (const p of photos.value) p.trouvee = cert.value?.photos.find(c => c.sha256 === p.hash)
}
// Sur le téléphone qui a pris les photos, la galerie fournit celles que le fichier n'a pas (certificat JSON, PDF abîmé).
async function chercherDansGalerie(c: Certificat) {
  const manque = c.photos.filter(p => !images.value.has(p.sha256))
  if (!manque.length) return
  const { photosParEmpreinte } = await import('../lib/galerie')
  const galerie = await photosParEmpreinte().catch(() => new Map<string, Blob>())
  for (const p of manque) {
    const b = galerie.get(p.sha256)
    // Empreinte recalculée : la galerie elle-même pourrait avoir été modifiée.
    if (b && await sha256Hex(b) === p.sha256) images.value.set(p.sha256, { url: URL.createObjectURL(b), galerie: true })
  }
}
function libererImages() {
  images.value.forEach(i => URL.revokeObjectURL(i.url))
  images.value = new Map()
}
onBeforeUnmount(() => { photos.value.forEach(p => URL.revokeObjectURL(p.url)); libererImages() })

const niveau = computed(() => cert.value?.conformite?.niveau)
</script>

<template>
  <h1>Vérifier un dossier</h1>
  <p class="lead">Cette page sert à <b>celui qui reçoit les photos</b> : l'acheteur, le service client de la plateforme ou un médiateur. Elle prouve que les photos d'un dossier n'ont pas été retouchées, retirées ou remplacées depuis leur prise.</p>
  <p class="note">Tout se passe sur cet appareil, aucun fichier n'est envoyé. En version finale, un lien de vérification suffira.</p>

  <div class="depots">
    <label class="depot" :class="{ rempli: certNom }">
      <span class="num">1</span>
      <span><b>Le certificat PDF</b><small>{{ certNom || 'Le PDF reçu avec le litige' }}</small></span>
      <input type="file" accept=".pdf,application/pdf,.json,application/json" @change="choisirCertificat">
    </label>
    <label class="depot" :class="{ rempli: photos.length }">
      <span class="num">2</span>
      <span><b>Les photos à contrôler</b><small>{{ photos.length ? `${photos.length} photo${photos.length > 1 ? 's' : ''} choisie${photos.length > 1 ? 's' : ''}` : 'Facultatif : photos jointes à part au litige' }}</small></span>
      <input type="file" accept="image/*" multiple @change="choisirPhotos">
    </label>
  </div>

  <p v-if="enCours" class="note" aria-live="polite">Vérification…</p>

  <section v-if="bilan" class="bilan" :class="bilan.ok ? 'bon' : 'mauvais'" aria-live="polite">
    <span class="pastille" aria-hidden="true">{{ bilan.ok ? '✓' : '!' }}</span>
    <div>
      <h2>{{ bilan.titre }}</h2>
      <p>{{ bilan.detail }}</p>
      <dl v-if="cert">
        <dt>Dossier</dt><dd><span class="code">{{ nomDossier(cert.dossier, cert.plateforme) }}</span> · côté {{ cert.role }}</dd>
        <dt>Pris le</dt><dd>{{ date(cert.debut) }}</dd>
        <dt>Téléphone</dt><dd class="hash">{{ cert.installation.empreinte }}</dd>
        <dt>Conformité</dt><dd><span class="niveau" :class="niveau">{{ niveau }}</span></dd>
      </dl>
      <ul v-if="cert?.conformite.raisons.length" class="raisons"><li v-for="r in cert.conformite.raisons" :key="r">{{ r }}</li></ul>
    </div>
  </section>

  <template v-if="photos.length">
    <h2>Photos contrôlées</h2>
    <ul class="controles">
      <li v-for="p in photos" :key="p.url" :class="!cert ? '' : !p.trouvee ? 'mauvais' : bilan?.ok ? 'bon' : 'doute'">
        <img :src="p.url" alt="">
        <div>
          <b>{{ p.nom }}</b>
          <span v-if="!cert" class="note">Ajoutez le certificat pour comparer.</span>
          <span v-else-if="p.trouvee && !bilan?.ok">Présente dans ce certificat, mais le certificat lui-même a été modifié : rien n'est prouvé</span>
          <span v-else-if="p.trouvee">✓ Authentique : photo {{ p.trouvee.rang }}, « {{ p.trouvee.etape }} », prise le {{ date(p.trouvee.heure_tel) }}</span>
          <span v-else>✗ Introuvable dans ce dossier : retouchée, recadrée ou venant d'ailleurs</span>
        </div>
      </li>
    </ul>
  </template>

  <template v-else-if="cert">
    <h2>Photos du dossier</h2>
    <ul class="controles">
      <li v-for="p in cert.photos" :key="p.rang" :class="estPdf && images.get(p.sha256)?.galerie !== false ? 'mauvais' : images.has(p.sha256) ? (bilan?.ok ? 'bon' : 'doute') : ''">
        <img v-if="images.has(p.sha256)" :src="images.get(p.sha256)!.url" alt="">
        <div>
          <b>{{ p.rang }}. {{ p.etape }}</b>
          <span>{{ date(p.heure_tel) }}{{ p.qr === cert.dossier ? ' · QR du colis lu' : '' }}</span>
          <span v-if="estPdf && images.get(p.sha256)?.galerie !== false">✗ Absente du PDF ou modifiée</span>
          <span v-if="images.get(p.sha256)?.galerie">Retrouvée dans la galerie de ce téléphone</span>
        </div>
      </li>
    </ul>
  </template>
</template>

<style scoped>
.lead{font-size:18px}
.depots{display:grid;gap:12px;margin:20px 0}
.depot{position:relative;display:flex;gap:14px;align-items:center;padding:16px 18px;border:2px dashed var(--rule);border-radius:14px;background:var(--slate);cursor:pointer}
.depot:hover{border-color:var(--cyan)}
.depot:focus-within{outline:3px solid var(--coral);outline-offset:2px}
.depot.rempli{border-style:solid;border-color:var(--cyan);background:#fff}
.depot b{display:block;color:var(--navy)}
.depot small{color:var(--mute);font-size:14px;overflow-wrap:anywhere}
.depot input{position:absolute;inset:0;opacity:0;cursor:pointer}
.num{flex:none;display:grid;place-items:center;width:34px;height:34px;border-radius:99px;background:var(--navy);color:var(--cyan);font-weight:800}
.bilan{display:flex;gap:16px;align-items:flex-start;padding:18px;border-radius:16px;margin:20px 0;border:2px solid}
.bilan.bon{border-color:var(--green);background:#ECFDF5}
.bilan.mauvais{border-color:var(--coral);background:#FFF1F1}
.bilan h2{margin:0 0 .2em}
.bilan p{margin:0 0 .6em}
.bilan dl{background:#fff}
.pastille{flex:none;display:grid;place-items:center;width:48px;height:48px;border-radius:99px;font:800 26px system-ui,sans-serif;color:#fff}
.bon .pastille{background:var(--green-ink)}
.mauvais .pastille{background:#C93C3C}
.niveau{display:inline-block;padding:1px 10px;border-radius:99px;font-weight:700;font-size:14px;background:var(--slate)}
.niveau.complet{background:#D1FAE5;color:var(--green-ink)}
.niveau.partiel,.niveau.faible{background:#FEF3C7;color:var(--warn)}
.raisons{margin:.4em 0 0;padding-left:1.2em;font-size:14px;color:var(--warn)}
.controles{list-style:none;padding:0;display:grid;gap:10px}
.controles li{display:flex;gap:12px;align-items:center;padding:10px;border-radius:12px;border:1px solid var(--rule)}
.controles li.bon{border-color:var(--green);background:#ECFDF5;color:var(--green-ink)}
.controles li.mauvais{border-color:var(--coral);background:#FFF1F1;color:#C93C3C}
.controles li.doute{border-color:#F59E0B;background:#FFFBEB;color:var(--warn)}
.controles img{flex:none;width:72px;height:72px;object-fit:cover;border-radius:8px;background:var(--slate)}
.controles b{display:block;color:var(--navy);overflow-wrap:anywhere}
.controles span{display:block}
</style>
