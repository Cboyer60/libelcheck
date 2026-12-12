<script setup lang="ts">
import { ref } from 'vue'

// shortcut: envoi en POST multipart vers un formulaire hébergé (Brevo, Tally, Formspree…), à remplacer par l'API LibelCheck quand elle existera
const url = import.meta.env.VITE_WAITLIST_URL
const etat = ref<'pret' | 'envoi' | 'ok' | 'erreur'>('pret')

async function envoyer(e: Event) {
  etat.value = 'envoi'
  try {
    const r = await fetch(url!, { method: 'POST', body: new FormData(e.target as HTMLFormElement), headers: { Accept: 'application/json' } })
    etat.value = r.ok ? 'ok' : 'erreur'
  }
  catch {
    etat.value = 'erreur'
  }
}
</script>

<template>
  <p v-if="etat === 'ok'" class="ok" role="status">C'est noté : on te prévient dès l'ouverture de la bêta.</p>
  <form v-else class="liste" @submit.prevent="envoyer">
    <label>Ton e-mail
      <input type="email" name="email" required autocomplete="email" placeholder="toi@exemple.fr">
    </label>
    <label>Tu vends surtout
      <select name="profil" required>
        <option value="" disabled selected>Choisir</option>
        <option>Sur Vinted, en particulier</option>
        <option>Sur Leboncoin, en particulier</option>
        <option>Sur les deux</option>
        <option>En pro (revendeur, boutique)</option>
      </select>
    </label>
    <label class="consent">
      <input type="checkbox" name="consentement" value="oui" required>
      <span>J'accepte de recevoir les e-mails de LibelCheck sur l'ouverture de la bêta. Désinscription en un clic. <RouterLink to="/confidentialite">Confidentialité</RouterLink></span>
    </label>
    <button class="btn" :disabled="!url || etat === 'envoi'">{{ etat === 'envoi' ? 'Envoi…' : 'Rejoindre la liste d\'attente' }}</button>
    <p v-if="!url" class="warn small">Liste d'attente pas encore branchée (VITE_WAITLIST_URL manquant).</p>
    <p v-if="etat === 'erreur'" class="warn" role="alert">L'envoi a échoué. Réessaie dans un instant.</p>
  </form>
</template>
