<script setup lang="ts">
import { useRoute } from 'vue-router'
// Importé (et non pris dans public/) pour que le chemin suive la base relative du build.
import logo from './assets/logo-fond-sombre.png'
const route = useRoute()
</script>

<template>
  <header class="top noprint">
    <div class="wrap">
      <RouterLink to="/" class="logo"><img :src="logo" alt="LibelCheck, accueil" width="533" height="96"></RouterLink>
      <RouterLink v-if="route.path !== '/'" to="/" class="retour">Accueil</RouterLink>
    </div>
  </header>
  <main class="wrap">
    <RouterView />
  </main>
</template>
