import { createApp } from 'vue'
import { createRouter, createWebHashHistory } from 'vue-router'
import App from './App.vue'
import Accueil from './views/Accueil.vue'
import { codeFromText } from './lib/preuve'
import './style.css'

// Le QR imprimé pointe vers « …/?c=CODE » : on réécrit l'URL en « …/#/d/CODE » avant que le routeur ne la lise.
const c = codeFromText(new URLSearchParams(location.search).get('c'))
if (c) history.replaceState(null, '', location.pathname + '#/d/' + c)

const router = createRouter({
  // Historique par « # » : marche sur GitHub Pages sans réglage serveur.
  history: createWebHashHistory(),
  routes: [
    { path: '/', component: Accueil },
    { path: '/planche', component: () => import('./views/Planche.vue') },
    { path: '/d/:code?', component: () => import('./views/Dossier.vue') },
    { path: '/verifier', component: () => import('./views/Verifier.vue') },
    { path: '/dossiers', component: () => import('./views/MesDossiers.vue') },
  ],
  scrollBehavior: () => ({ top: 0 }),
})

createApp(App).use(router).mount('#app')
