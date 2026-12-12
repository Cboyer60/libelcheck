<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { codeFromText, nomDossier, plateformeDuTexte, PLATEFORMES, type Plateforme, type Role } from '../lib/preuve'
import Capture from '../components/Capture.vue'
import type { ResultatCapture } from '../lib/navigateur'
import Resultat from '../components/Resultat.vue'
import { enregistrer } from '../lib/galerie'

const route = useRoute(), router = useRouter()
const code = computed(() => codeFromText(route.params.code))
const saisie = ref(''), erreur = ref(false)
const plateforme = ref<Plateforme | null>(null)
const role = ref<Role | null>(null)
const resultat = shallowRef<ResultatCapture | null>(null)
const sauvegarde = ref<'ok' | 'echec' | null>(null)

// Autre dossier : on repart de zéro (synchrone, pour que ouvrir() puisse ensuite poser la plateforme tapée)
watch(code, () => { plateforme.value = null; role.value = null; resultat.value = null }, { flush: 'sync' })

async function ouvrir() {
  const c = codeFromText(saisie.value)
  erreur.value = !c
  if (!c) return
  await router.replace('/d/' + c)
  plateforme.value = plateformeDuTexte(saisie.value)
}
function recommencer() { resultat.value = null; role.value = null }
// Rangée dans la galerie dès la fin : un onglet fermé ne perd plus la prise. Un échec ne bloque pas le résultat.
function fin(r: ResultatCapture) {
  resultat.value = r
  sauvegarde.value = null
  enregistrer(r.cert, r.fichiers.map(f => f.blob)).then(() => (sauvegarde.value = 'ok'), () => (sauvegarde.value = 'echec'))
}
</script>

<template>
  <section v-if="!code">
    <h1>Photographier un colis</h1>
    <p>Scannez le QR LibelCheck du colis avec l'appareil photo du téléphone, ou tapez le code écrit dessous.</p>
    <form class="row" @submit.prevent="ouvrir">
      <label for="code">Code du colis</label>
      <input id="code" v-model="saisie" type="text" maxlength="10" autocomplete="off" autocapitalize="characters" spellcheck="false">
      <button>Ouvrir</button>
    </form>
    <p v-if="erreur" class="warn">Code invalide : 6 caractères (ex. K7MX4P ou VIN-K7MX4P), sans 0, O, 1, I ni L.</p>
  </section>

  <section v-else-if="!plateforme">
    <h1>Dossier <span class="code">{{ code }}</span></h1>
    <p>Sur quelle plateforme a eu lieu la vente ?</p>
    <div class="big">
      <button v-for="id in (Object.keys(PLATEFORMES) as Plateforme[])" :key="id" type="button" @click="plateforme = id">{{ PLATEFORMES[id].nom }}</button>
    </div>
  </section>

  <section v-else-if="!role">
    <h1>Dossier <span class="code">{{ nomDossier(code, plateforme) }}</span></h1>
    <p>Qui êtes-vous ?</p>
    <div class="big">
      <button type="button" @click="role = 'vendeur'">J'emballe ce colis (vendeur)</button>
      <button type="button" class="alt" @click="role = 'acheteur'">Je reçois ce colis (acheteur) : je photographie l'ouverture</button>
    </div>
    <p class="note">L'acheteur ne paie rien et n'a pas besoin de compte. Ses photos le protègent contre un colis vide ou un mauvais article.</p>
  </section>

  <Capture v-else-if="!resultat" :code="code" :plateforme="plateforme" :role="role" @fin="fin" />
  <Resultat v-else :resultat="resultat" :sauvegarde="sauvegarde" @recommencer="recommencer" />
</template>
