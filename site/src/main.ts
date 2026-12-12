import { ViteSSG } from 'vite-ssg'
import App from './App.vue'
import './style.css'

const routes = [
  { path: '/', component: () => import('./pages/Accueil.vue') },
  { path: '/mentions-legales', component: () => import('./pages/MentionsLegales.vue') },
  { path: '/confidentialite', component: () => import('./pages/Confidentialite.vue') },
]

export const createApp = ViteSSG(App, {
  routes,
  // Appelé seulement dans le navigateur : matchMedia existe
  scrollBehavior: to => (to.hash ? { el: to.hash, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' } : { top: 0 }),
})
