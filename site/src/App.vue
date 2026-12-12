<script setup lang="ts">
import { onMounted, ref } from 'vue'

// Le mode est posé sur <html> par le script d'index.html ; ici on ne fait que l'inverser
const clair = ref(false)
// La balise theme-color arrive après le script d'index.html : on la règle ici, page chargée
const barre = () => document.querySelector('meta[name=theme-color]')?.setAttribute('content', clair.value ? '#ffffff' : '#0B192C')
onMounted(() => { clair.value = document.documentElement.dataset.theme === 'light'; barre() })
function basculer() {
  clair.value = !clair.value
  const theme = clair.value ? 'light' : 'dark'
  document.documentElement.dataset.theme = theme
  barre()
  try { localStorage.setItem('theme', theme) } catch {}
}
</script>

<template>
  <header class="top">
    <div class="wrap">
      <RouterLink to="/" class="logo">
        <img class="logo-sombre" src="/logo-fond-sombre.png" alt="LibelCheck, accueil" width="533" height="96">
        <img class="logo-clair" src="/logo-fond-clair.png" alt="LibelCheck, accueil" width="533" height="96">
      </RouterLink>
      <nav aria-label="Navigation principale">
        <RouterLink to="/#comment">Comment ça marche</RouterLink>
        <RouterLink to="/#tarifs">Tarifs</RouterLink>
        <RouterLink to="/#faq">Questions</RouterLink>
        <button type="button" class="theme" :aria-label="clair ? 'Passer en mode sombre' : 'Passer en mode clair'" @click="basculer">
          <!-- Icônes Lucide (licence ISC), en ligne pour éviter une dépendance -->
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path v-if="clair" d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
            <template v-else>
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
            </template>
          </svg>
        </button>
        <RouterLink to="/#liste" class="btn sm">Liste d'attente</RouterLink>
      </nav>
    </div>
  </header>
  <main><RouterView /></main>
  <footer>
    <div class="wrap">
      <img class="logo-sombre" src="/logo-fond-sombre.png" alt="LibelCheck" width="533" height="96" loading="lazy">
      <img class="logo-clair" src="/logo-fond-clair.png" alt="LibelCheck" width="533" height="96" loading="lazy">
      <nav aria-label="Pages légales">
        <RouterLink to="/mentions-legales">Mentions légales</RouterLink>
        <RouterLink to="/confidentialite">Confidentialité</RouterLink>
      </nav>
      <!-- CGU Leboncoin art. 10.3.2 : marques citées en texte seulement, ni logo ni lien -->
      <p>Vinted et Leboncoin sont des marques de leurs propriétaires respectifs. LibelCheck est un service indépendant, sans lien avec ces plateformes.</p>
    </div>
  </footer>
</template>
