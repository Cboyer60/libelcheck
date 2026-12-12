<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { nomDossier, sha256Hex, verifyChain, type Certificat, type PhotoCertifiee } from '../lib/preuve'

interface Bilan { ok: boolean; titre: string; detail: string }
interface LignePhoto { nom: string; url: string; hash: string; trouvee?: PhotoCertifiee }

const cert = ref<Certificat | null>(null), certNom = ref('')
const bilan = ref<Bilan | null>(null)
const photos = ref<LignePhoto[]>([])
const enCours = ref(false)

const date = (iso: string) => new Date(iso).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' })
const fichiers = (e: Event) => [...((e.target as HTMLInputElement).files ?? [])]

async function choisirCertificat(e: Event) {
  const f = fichiers(e)[0]
  if (!f) return
  certNom.value = f.name
  cert.value = null
  enCours.value = true
  try {
    let c: Certificat
    try { c = JSON.parse(await f.text()) } catch { return void (bilan.value = { ok: false, titre: 'Fichier illisible', detail: 'Ce fichier n\'est pas un certificat LibelCheck (JSON attendu).' }) }
    if (!Array.isArray(c?.photos)) return void (bilan.value = { ok: false, titre: 'Certificat inconnu', detail: 'Ce fichier ne vient pas de la capture photo LibelCheck.' })
    const erreurs = await verifyChain(c).catch(() => ['clé publique ou signature illisible'])
    cert.value = c
    bilan.value = erreurs.length
      ? { ok: false, titre: 'Dossier altéré', detail: `Le certificat a été modifié après la prise : ${erreurs.join(' ; ')}.` }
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
onBeforeUnmount(() => photos.value.forEach(p => URL.revokeObjectURL(p.url)))

const niveau = computed(() => cert.value?.conformite?.niveau)
</script>

<template>
  <h1>Vérifier un dossier</h1>
  <p class="lead">Cette page sert à <b>celui qui reçoit les photos</b> : l'acheteur, le service client de la plateforme ou un médiateur. Elle prouve que les photos d'un dossier n'ont pas été retouchées, retirées ou remplacées depuis leur prise.</p>
  <p class="note">Tout se passe sur cet appareil, aucun fichier n'est envoyé. Prototype : il faut le certificat <code>.json</code> ; en version finale, scanner le QR du PDF de litige suffira.</p>

  <div class="depots">
    <label class="depot" :class="{ rempli: certNom }">
      <span class="num">1</span>
      <span><b>Le certificat</b><small>{{ certNom || 'Fichier .json téléchargé avec le dossier' }}</small></span>
      <input type="file" accept=".json,application/json" @change="choisirCertificat">
    </label>
    <label class="depot" :class="{ rempli: photos.length }">
      <span class="num">2</span>
      <span><b>Les photos à contrôler</b><small>{{ photos.length ? `${photos.length} photo${photos.length > 1 ? 's' : ''} choisie${photos.length > 1 ? 's' : ''}` : 'Facultatif : celles jointes au litige' }}</small></span>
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

  <template v-else-if="cert && bilan?.ok">
    <h2>Contenu du dossier</h2>
    <ol class="contenu">
      <li v-for="p in cert.photos" :key="p.rang"><b>{{ p.etape }}</b><span class="note">{{ date(p.heure_tel) }}{{ p.qr === cert.dossier ? ' · QR du colis lu' : '' }}</span></li>
    </ol>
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
.contenu{padding-left:1.4em}
.contenu li{margin:.4em 0}
.contenu b,.contenu span{display:block}
</style>
