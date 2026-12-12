<script setup lang="ts">
import { useHead } from '@unhead/vue'

useHead({
  title: 'Mentions légales · LibelCheck',
  link: [{ rel: 'canonical', href: 'https://libelcheck.app/mentions-legales' }],
})
</script>

<template>
  <section class="legal">
    <div class="wrap narrow">
      <h1>Mentions légales</h1>
      <!-- Les champs .todo sont à remplir une fois la société créée (LCEN art. 6) -->
      <h2>Éditeur</h2>
      <p><span class="todo">[Raison sociale, forme juridique, capital]</span><br>
        <span class="todo">[Adresse du siège]</span><br>
        SIREN <span class="todo">[numéro]</span>, RCS <span class="todo">[ville]</span><br>
        TVA intracommunautaire <span class="todo">[numéro, ou mention de la franchise]</span><br>
        Contact : <span class="todo">[adresse e-mail de contact]</span></p>
      <p>Directeur de la publication : <span class="todo">[nom]</span></p>

      <h2>Hébergement</h2>
      <p>OVH SAS, 2 rue Kellermann, 59100 Roubaix, France.</p>

      <h2>Marques</h2>
      <p>Vinted et Leboncoin sont des marques de leurs propriétaires respectifs, citées à titre d'information. LibelCheck n'est ni affilié ni approuvé par ces plateformes.</p>
    </div>
  </section>
</template>
