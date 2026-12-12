<script setup lang="ts">
import { ref } from 'vue'
import QRCode from 'qrcode'
import { newCode } from '../lib/preuve'
import badge from '../assets/qr-badge.svg?raw'

// Badge de la charte au centre du QR (24 % de côté) : la correction d'erreur H (30 %) le rend lisible quand même.
function avecBadge(qr: string): string {
  const n = Number(/viewBox="0 0 (\d+) \d+"/.exec(qr)?.[1])
  if (!n) return qr
  const t = n * 0.24, xy = (n - t) / 2
  const logo = badge.replace(/\s(width|height)="512"/g, '').replace('<svg ', `<svg x="${xy}" y="${xy}" width="${t}" height="${t}" `)
  return qr.replace('</svg>', logo + '</svg>')
}

const cases = ref<{ code: string; svg: string }[]>([])

async function generer() {
  cases.value = await Promise.all(Array.from({ length: 12 }, async () => {
    const code = newCode()
    // URL de l'app avec ?c= : le scan ouvre directement le dossier (voir main.ts).
    const url = new URL('./?c=' + code, location.href.split('#')[0]).href
    return { code, svg: avecBadge(await QRCode.toString(url, { type: 'svg', errorCorrectionLevel: 'H', margin: 2 })) }
  }))
}
generer()
const imprimer = () => window.print()
</script>

<template>
  <div class="noprint">
    <h1>Planche de 12 QR</h1>
    <p>Imprimez-la, découpez, et collez un QR sur le rabat de fermeture de chaque colis, comme un scellé. Jamais sur le bordereau.</p>
    <div class="row">
      <button type="button" @click="imprimer">Imprimer</button>
      <button type="button" class="alt" @click="generer">Nouveaux codes</button>
    </div>
  </div>
  <div class="sheet">
    <div v-for="c in cases" :key="c.code">
      <!-- SVG produit par la bibliothèque qrcode à partir de notre propre URL : pas de contenu externe -->
      <span v-html="c.svg" role="img" :aria-label="'QR du dossier ' + c.code"></span>
      <b>{{ c.code }}</b>Photographiez l'ouverture,<br>c'est gratuit et ça vous protège<br>LibelCheck
    </div>
  </div>
</template>
