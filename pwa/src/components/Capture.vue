<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'
import { BORNES, ETAPES } from '../lib/etapes'
import { conformite, linkHash, nomDossier, randomHex, sha256Hex, signLink, type Certificat, type Maillon, type PhotoCertifiee, type Plateforme, type Role } from '../lib/preuve'
import { cleInstallation, lireQR, stockagePersistant, type CleInstallation, type ResultatCapture } from '../lib/navigateur'

const props = defineProps<{ code: string; plateforme: Plateforme; role: Role }>()
const emit = defineEmits<{ fin: [ResultatCapture] }>()

type Prise = PhotoCertifiee & { blob: Blob; url: string }
const etapes = ETAPES[props.role]
const video = ref<HTMLVideoElement>()
const facing = ref<'environment' | 'user'>('environment')
const erreurCam = ref('')
const cle = shallowRef<CleInstallation>()
const photos = shallowRef<Prise[]>([])
const idx = ref(0), reprises = ref(0), occupe = ref(false), clic = ref(false), maintenant = ref(0)
const message = ref({ texte: '', classe: 'note' })
let stream: MediaStream | undefined, tick = 0, persistant = false

// H0 : sans serveur, tiré ici. En production, le serveur l'envoie signé avec son heure au scan du QR.
const h0 = randomHex(), t0 = performance.now(), debut = new Date().toISOString()
const ms = () => Math.round(performance.now() - t0)

const etape = computed(() => etapes[idx.value])
const depuis = computed(() => {
  const last = photos.value.at(-1)
  return last ? Math.max(0, Math.round((maintenant.value - last.chrono_ms) / 1000)) : null
})
const consigne = computed(() => etape.value
  ? `${idx.value + 1}/${etapes.length} · ${etape.value.texte}${etape.value.facultatif ? ' (facultatif)' : ''}`
  : 'Toutes les photos sont prises.')

async function camera() {
  stream?.getTracks().forEach(t => t.stop())
  erreurCam.value = ''
  if (!window.isSecureContext) return void (erreurCam.value = 'Caméra indisponible : la page doit être ouverte en HTTPS.')
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing.value, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false })
  } catch (e) {
    erreurCam.value = `Caméra inaccessible (${(e as Error).name}). Autorisez la caméra pour ce site dans les réglages du navigateur, puis rechargez la page.`
    return
  }
  video.value!.srcObject = stream
}
function basculer() { facing.value = facing.value === 'user' ? 'environment' : 'user'; camera() }

onMounted(async () => {
  camera()
  tick = window.setInterval(() => (maintenant.value = ms()), 1000)
  ;[cle.value, persistant] = await Promise.all([cleInstallation(), stockagePersistant()])
})
onBeforeUnmount(() => { clearInterval(tick); stream?.getTracks().forEach(t => t.stop()) })

async function prendre() {
  const v = video.value, e = etape.value
  if (occupe.value || !cle.value || !v?.videoWidth || !e) return
  // Heures relevées avant tout calcul : c'est l'instant de la prise.
  const chrono_ms = ms(), heure_tel = new Date().toISOString()
  const c = document.createElement('canvas')
  c.width = v.videoWidth; c.height = v.videoHeight
  c.getContext('2d')!.drawImage(v, 0, 0)
  occupe.value = clic.value = true
  setTimeout(() => (clic.value = false), 150)
  try {
    const blob = await new Promise<Blob>((ok, ko) => c.toBlob(b => (b ? ok(b) : ko(new Error('JPEG'))), 'image/jpeg', 0.85))
    const lus = await lireQR(c)
    const prev = photos.value.at(-1)
    const p: Maillon = { rang: photos.value.length + 1, etape: e.texte, sha256: await sha256Hex(blob), heure_tel, chrono_ms, qr: lus.includes(props.code) ? props.code : lus[0] ?? null }
    const maillon = await linkHash(prev?.maillon ?? h0, p)
    const signature = await signLink(cle.value.keys.privateKey, maillon)
    const fichier = `libelcheck-${nomDossier(props.code, props.plateforme)}-${props.role}-photo-${p.rang}.jpg`
    photos.value = [...photos.value, { ...p, maillon, signature, taille: blob.size, resolution: `${c.width}x${c.height}`, fichier, blob, url: URL.createObjectURL(blob) }]
    idx.value++
    maintenant.value = chrono_ms

    const msgs: string[] = []
    if (p.qr && p.qr !== props.code) msgs.push(`Attention : ce QR est celui d'un autre dossier (${p.qr}).`)
    else if (e.qr) msgs.push(p.qr ? 'QR du dossier lu ✓' : 'QR non lu : rapprochez-vous, évitez les reflets du scotch, puis « Reprendre la précédente ».')
    const ecart = prev ? Math.round((chrono_ms - prev.chrono_ms) / 1000) : null
    if (ecart !== null && ecart < BORNES.min) msgs.push(`Photo prise ${ecart} s après la précédente (minimum ${BORNES.min} s).`)
    if (ecart !== null && ecart > BORNES.max) msgs.push(`Photo prise ${ecart} s après la précédente (maximum ${BORNES.max} s).`)
    const seulOk = msgs.length === 1 && e.qr && p.qr === props.code
    message.value = { texte: msgs.join(' '), classe: seulOk ? 'ok' : msgs.length ? 'warn' : 'note' }
  } catch {
    message.value = { texte: 'La photo n\'a pas pu être enregistrée, réessayez.', classe: 'warn' }
  } finally {
    occupe.value = false
  }
}

function reprendre() {
  const p = photos.value.at(-1)
  if (!p) return
  URL.revokeObjectURL(p.url)
  photos.value = photos.value.slice(0, -1)
  idx.value = etapes.findIndex(e => e.texte === p.etape)
  reprises.value++
  message.value = { texte: `Photo ${p.rang} retirée : reprenez-la.`, classe: 'note' }
}

async function terminer() {
  const k = cle.value
  if (!k) return
  const spki = await crypto.subtle.exportKey('spki', k.keys.publicKey)
  const cert: Certificat = {
    application: 'LibelCheck', version: 'prototype-2-pwa',
    avertissement: 'Prototype sans serveur : H0 et les heures viennent du téléphone, rien n\'est horodaté par un tiers.',
    dossier: props.code, plateforme: props.plateforme, role: props.role, debut, fin: new Date().toISOString(), h0,
    installation: {
      empreinte: (await sha256Hex(new Blob([spki]))).slice(0, 16),
      cle_publique: await crypto.subtle.exportKey('jwk', k.keys.publicKey),
      cle_ephemere: k.ephemere, stockage_persistant: persistant,
    },
    bornes_ecarts_s: BORNES, reprises: reprises.value,
    conformite: conformite(photos.value, etapes, props.code, BORNES),
    photos: photos.value.map(({ blob: _b, url: _u, ...p }) => p),
    appareil: { navigateur: navigator.userAgent, camera: facing.value === 'user' ? 'avant' : 'arrière' },
  }
  emit('fin', { cert, fichiers: photos.value.map(({ blob, url }) => ({ blob, url })) })
}
</script>

<template>
  <section>
    <h2>Dossier <span class="code">{{ nomDossier(code, plateforme) }}</span> · {{ role }}</h2>
    <p class="note">Téléphone en main, caméra arrière. Prenez les photos dans l'ordre, sans traîner : au-delà de {{ BORNES.max }} s entre deux photos, le dossier perd en conformité.</p>
    <p v-if="erreurCam" class="warn">{{ erreurCam }}</p>
    <div id="stage" :class="{ clic }">
      <video id="preview" ref="video" playsinline muted autoplay :class="{ mirror: facing === 'user' }"></video>
    </div>
    <p id="step" aria-live="polite">{{ consigne }}</p>
    <p :class="message.classe" aria-live="polite">{{ message.texte }}</p>
    <p v-if="depuis !== null" :class="depuis > BORNES.max ? 'warn' : 'note'">Depuis la photo précédente : {{ depuis }} s</p>
    <div class="row">
      <button v-if="etape" type="button" :disabled="occupe || !cle" @click="prendre">Prendre la photo</button>
      <button v-if="etape?.facultatif" type="button" class="alt" @click="idx++">Passer</button>
      <button v-if="photos.length" type="button" class="alt" @click="reprendre">Reprendre la précédente</button>
      <button type="button" :class="etape ? 'alt' : ''" :disabled="!cle" @click="terminer">Terminer</button>
      <button type="button" class="alt" @click="basculer">Changer de caméra</button>
    </div>
    <div class="thumbs">
      <img v-for="p in photos" :key="p.rang" :src="p.url" :alt="`Photo ${p.rang} : ${p.etape}`">
    </div>
  </section>
</template>
