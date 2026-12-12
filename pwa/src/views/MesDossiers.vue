<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'
import Resultat from '../components/Resultat.vue'
import { lister, supprimer, type DossierEnregistre } from '../lib/galerie'
import type { ResultatCapture } from '../lib/navigateur'
import { nomDossier } from '../lib/preuve'

const dossiers = shallowRef<DossierEnregistre[] | null>(null)
const vignettes = new Map<string, string>()
const erreur = ref(false)
const ouvert = shallowRef<{ id: string; resultat: ResultatCapture } | null>(null)

const date = (iso: string) => new Date(iso).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' })
const NIVEAU = { complet: 'Conformité complète', partiel: 'Conformité partielle', faible: 'Conformité faible' }

function liberer() { vignettes.forEach(u => URL.revokeObjectURL(u)); vignettes.clear() }
async function charger() {
  liberer()
  try {
    const liste = await lister()
    for (const d of liste) if (d.photos[0]) vignettes.set(d.id, URL.createObjectURL(d.photos[0]))
    dossiers.value = liste
  } catch {
    erreur.value = true
    dossiers.value = []
  }
}
onMounted(charger)
onBeforeUnmount(liberer)

// Resultat libère lui-même les URL des photos quand il disparaît.
function ouvrir(d: DossierEnregistre) {
  ouvert.value = { id: d.id, resultat: { cert: d.cert, fichiers: d.photos.map(blob => ({ blob, url: URL.createObjectURL(blob) })) } }
  scrollTo(0, 0)
}
async function effacer() {
  const o = ouvert.value
  if (!o || !confirm(`Supprimer le dossier ${nomDossier(o.resultat.cert.dossier, o.resultat.cert.plateforme)} de ce téléphone ? Les photos seront perdues si vous n'avez pas gardé le PDF.`)) return
  await supprimer(o.id)
  ouvert.value = null
  await charger()
}
</script>

<template>
  <template v-if="ouvert">
    <div class="row">
      <button type="button" class="alt" @click="ouvert = null">← Mes dossiers</button>
      <button type="button" class="alt danger" @click="effacer">Supprimer du téléphone</button>
    </div>
    <Resultat :key="ouvert.id" :resultat="ouvert.resultat" galerie />
  </template>

  <template v-else>
    <h1>Mes dossiers</h1>
    <p>Les photos prises avec LibelCheck sur ce téléphone, rangées automatiquement. Touchez un dossier pour retélécharger son certificat PDF ou ses photos.</p>
    <p class="note">Elles restent dans l'application, pas dans votre pellicule. Vider les données du navigateur ou désinstaller l'application les efface : gardez le PDF des dossiers importants.</p>

    <p v-if="erreur" class="warn" role="alert">La galerie n'est pas disponible dans ce navigateur (navigation privée ?).</p>
    <p v-else-if="dossiers && !dossiers.length" class="note">Aucun dossier pour l'instant. <RouterLink to="/d">Photographier un colis</RouterLink></p>

    <ul v-if="dossiers?.length" class="liste">
      <li v-for="d in dossiers" :key="d.id">
        <button type="button" @click="ouvrir(d)">
          <img v-if="vignettes.has(d.id)" :src="vignettes.get(d.id)" alt="">
          <span>
            <b><span class="code">{{ nomDossier(d.cert.dossier, d.cert.plateforme) }}</span> · {{ d.cert.role === 'vendeur' ? 'Vendeur' : 'Acheteur' }}</b>
            <small>{{ date(d.cert.debut) }} · {{ d.cert.photos.length }} photo{{ d.cert.photos.length > 1 ? 's' : '' }}</small>
            <small class="niveau" :class="d.cert.conformite.niveau">{{ NIVEAU[d.cert.conformite.niveau] }}</small>
          </span>
        </button>
      </li>
    </ul>
  </template>
</template>

<style scoped>
.liste{list-style:none;padding:0;display:grid;gap:10px;margin:20px 0}
.liste button{width:100%;display:flex;gap:14px;align-items:center;justify-content:flex-start;text-align:left;padding:10px;background:var(--slate);border:1px solid var(--rule);color:var(--ink);font-weight:400}
.liste img{flex:none;width:72px;height:72px;object-fit:cover;border-radius:8px;background:#fff}
.liste b{display:block;color:var(--navy)}
.liste small{display:block;font-size:14px;color:var(--mute)}
.niveau.complet{color:var(--green-ink)}
.niveau.partiel,.niveau.faible{color:var(--warn)}
.danger{color:#C93C3C}
</style>
