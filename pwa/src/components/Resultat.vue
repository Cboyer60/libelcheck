<script setup lang="ts">
import { computed, onBeforeUnmount } from 'vue'
import { ETAPES } from '../lib/etapes'
import type { ResultatCapture } from '../lib/navigateur'
import { nomDossier } from '../lib/preuve'

const props = defineProps<{ resultat: ResultatCapture }>()
defineEmits<{ recommencer: [] }>()

const cert = computed(() => props.resultat.cert)
const nom = computed(() => nomDossier(cert.value.dossier, cert.value.plateforme))
const photos = computed(() => cert.value.photos.map((p, i) => ({ ...p, url: props.resultat.fichiers[i].url })))
const certUrl = URL.createObjectURL(new Blob([JSON.stringify(props.resultat.cert, null, 2)], { type: 'application/json' }))
onBeforeUnmount(() => [certUrl, ...props.resultat.fichiers.map(f => f.url)].forEach(u => URL.revokeObjectURL(u)))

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
    <dl>
      <template v-for="[k, v] in lignes" :key="k">
        <dt>{{ k }}</dt><dd :class="{ hash: k === 'Installation' }">{{ v }}</dd>
      </template>
    </dl>
    <div class="row">
      <a class="btn" :href="certUrl" :download="`libelcheck-${nom}-${cert.role}-certificat.json`">Télécharger le certificat</a>
    </div>
    <h2>Photos</h2>
    <div class="imgs">
      <figure v-for="(p, i) in photos" :key="p.rang">
        <img :src="p.url" :alt="p.etape">
        <figcaption>{{ legende(i) }}<a :href="p.url" :download="p.fichier">télécharger</a></figcaption>
      </figure>
    </div>
    <p class="note">Gardez les photos et le certificat ensemble : la page « Vérifier » les compare et contrôle la chaîne. Prototype : rien n'a été envoyé sur un serveur.</p>
    <div class="row">
      <button type="button" class="alt" @click="$emit('recommencer')">Refaire les photos</button>
      <RouterLink class="btn alt" to="/verifier">Vérifier un fichier</RouterLink>
    </div>
  </section>
</template>
