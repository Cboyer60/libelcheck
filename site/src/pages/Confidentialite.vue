<script setup lang="ts">
import { useHead } from '@unhead/vue'

useHead({
  title: 'Confidentialité · LibelCheck',
  link: [{ rel: 'canonical', href: 'https://libelcheck.app/confidentialite' }],
})
</script>

<template>
  <section class="legal">
    <div class="wrap narrow">
      <h1>Confidentialité</h1>
      <p>Cette page couvre le site vitrine et la liste d'attente. La politique du service LibelCheck (photos, certificats) sera publiée avant l'ouverture de la bêta.</p>

      <h2>Responsable du traitement</h2>
      <p><span class="todo">[Raison sociale et adresse]</span>, joignable à <span class="todo">[adresse e-mail de contact]</span>.</p>

      <h2>Données collectées</h2>
      <p>Ton adresse e-mail et ton profil de vendeur, quand tu t'inscris à la liste d'attente. Rien d'autre : ce site n'utilise ni cookie publicitaire ni traceur.</p>

      <h2>Pourquoi</h2>
      <p>Te prévenir de l'ouverture de la bêta et du lancement, et choisir les premiers testeurs. Base légale : ton consentement, que tu peux retirer à tout moment.</p>

      <h2>Durée</h2>
      <p>Jusqu'à ta désinscription, et au plus 3 ans après ton dernier contact avec nous.</p>

      <h2>Destinataires</h2>
      <p>LibelCheck seulement, et son outil d'envoi d'e-mails <span class="todo">[nom du prestataire et pays d'hébergement]</span>. Tes données ne sont ni vendues ni louées.</p>

      <h2>Tes droits</h2>
      <p>Accès, rectification, effacement, opposition, limitation et portabilité : écris à <span class="todo">[adresse e-mail de contact]</span>. Chaque e-mail contient un lien de désinscription. Tu peux aussi saisir la CNIL (cnil.fr).</p>
    </div>
  </section>
</template>
