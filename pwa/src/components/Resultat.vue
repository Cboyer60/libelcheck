<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import logoUrl from '../assets/logo-fond-sombre.png'
import { ETAPES } from '../lib/etapes'
import type { ResultatCapture } from '../lib/navigateur'
import { nomDossier } from '../lib/preuve'

// sauvegarde : état du rangement dans « Mes dossiers » juste après la prise ; galerie : dossier rouvert depuis la galerie.
const props = defineProps<{ resultat: ResultatCapture; sauvegarde?: 'ok' | 'echec' | null; galerie?: boolean }>()
defineEmits<{ recommencer: [] }>()

const cert = computed(() => props.resultat.cert)
const nom = computed(() => nomDossier(cert.value.dossier, cert.value.plateforme))
const photos = computed(() => cert.value.photos.map((p, i) => ({ ...p, url: props.resultat.fichiers[i].url })))
onBeforeUnmount(() => props.resultat.fichiers.forEach(f => URL.revokeObjectURL(f.url)))

const enCours = ref(false), erreur = ref('')
async function telechargerPdf() {
  enCours.value = true; erreur.value = ''
  try {
    const { creerPdf } = await import('../lib/pdf') // pdf-lib pèse lourd : chargé seulement au clic
    const [photos, logo] = await Promise.all([
      Promise.all(props.resultat.fichiers.map(async f => new Uint8Array(await f.blob.arrayBuffer()))),
      fetch(logoUrl).then(r => r.arrayBuffer()).then(b => new Uint8Array(b)).catch(() => undefined),
    ])
    const pdf = await creerPdf(cert.value, photos, { url: new URL('./', location.href.split('#')[0]).href, logo })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([pdf as BlobPart], { type: 'application/pdf' }))
    a.download = `libelcheck-${nom.value}-${cert.value.role}-certificat.pdf`
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 60_000)
  } catch (e) {
    erreur.value = 'Le PDF n\'a pas pu être créé : ' + (e as Error).message
  } finally {
    enCours.value = false
  }
}

const lignes = computed(() => {
  const c = cert.value, ph = c.photos, total = ph.reduce((s, p) => s + p.taille, 0)
  return [
    ['Photos', `${ph.length}, dont ${c.reprises} reprise${c.reprises > 1 ? 's' : ''}`],
    ['Taille', `${(total / 1e6).toLocaleString('fr-FR', { maximumFractionDigits: 2 })} Mo en tout, ${ph.length ? Math.round(total / ph.length / 1e3) : 0} Ko par photo`],
    ['Résolution', ph[0]?.resolution ?? '–'],
    ['Envoi estimé en 4G', `≈ ${Math.ceil(total * 8 / 5e6)} s à 5 Mbit/s montants`],
    ['Durée', ph.length > 1 ? `${Math.round((ph.at(-1)!.chrono_ms - ph[0].chrono_ms) / 1000)} s de la première à la dernière photo` : '–'],
    ['Installation', c.installation.empreinte + (c.installation.cle_ephemere ? ' (clé jetable : IndexedDB indisponible)' : '')],
    ['Stockage persistant', c.installation.stockage_persistant ? 'accordé' : 'refusé : Safari peut effacer la clé après 7 jours sans visite'],
  ]
})

function legende(i: number) {
  const p = photos.value[i], prev = photos.value[i - 1]
  const ecart = prev ? ` · +${Math.round((p.chrono_ms - prev.chrono_ms) / 1000)} s` : ''
  const avecQr = ETAPES[cert.value.role].find(e => e.texte === p.etape)?.qr
  const qr = avecQr ? (p.qr === cert.value.dossier ? ' · QR ✓' : ' · QR non lu') : ''
  return `${p.rang}. ${p.etape}${ecart}${qr} · ${Math.round(p.taille / 1e3)} Ko `
}
</script>

<template>
  <section>
    <h2>Dossier <span class="code">{{ nom }}</span> · résultat</h2>
    <p :class="cert.conformite.niveau === 'complet' ? 'ok' : 'warn'" aria-live="polite">Conformité : {{ cert.conformite.niveau }}</p>
    <ul v-if="cert.conformite.raisons.length"><li v-for="r in cert.conformite.raisons" :key="r">{{ r }}</li></ul>
    <p v-if="sauvegarde === 'ok'" class="ok">✓ Rangé dans <RouterLink to="/dossiers">Mes dossiers</RouterLink> sur ce téléphone.</p>
    <p v-else-if="sauvegarde === 'echec'" class="warn" role="alert">Non rangé sur ce téléphone (navigation privée ?) : téléchargez le PDF maintenant.</p>
    <dl>
      <template v-for="[k, v] in lignes" :key="k">
        <dt>{{ k }}</dt><dd :class="{ hash: k === 'Installation' }">{{ v }}</dd>
      </template>
    </dl>
    <div class="row">
      <button type="button" :disabled="enCours" @click="telechargerPdf">{{ enCours ? 'Création du PDF…' : 'Télécharger le certificat (PDF)' }}</button>
    </div>
    <p v-if="erreur" class="warn" role="alert">{{ erreur }}</p>
    <p class="note">Un seul fichier à joindre au litige : les photos, leurs heures et la conformité. La page « Vérifier » le contrôle.</p>
    <h2>Photos</h2>
    <div class="imgs">
      <figure v-for="(p, i) in photos" :key="p.rang">
        <img :src="p.url" :alt="p.etape">
        <figcaption>{{ legende(i) }}<a :href="p.url" :download="p.fichier">télécharger</a></figcaption>
      </figure>
    </div>
    <p class="note">Les photos se téléchargent aussi une à une, pour les formulaires qui n'acceptent que des images. Prototype : rien n'a été envoyé sur un serveur.</p>
    <div class="row">
      <button v-if="!galerie" type="button" class="alt" @click="$emit('recommencer')">Refaire les photos</button>
      <RouterLink class="btn alt" to="/verifier">Vérifier un fichier</RouterLink>
    </div>
  </section>
</template>
