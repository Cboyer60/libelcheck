import { codeFromText, sha256Hex, pickMime } from './lib.js';

const $ = id => document.getElementById(id);
const STEPS = {
  vendeur: [
    "Montrez l'article face à la caméra",
    'Montrez le calage à l\'intérieur du colis',
    "Placez l'article et fermez le colis",
    'Collez le QR LibelCheck sur la fermeture et montrez-le à la caméra',
    "Montrez le bordereau d'envoi",
    'Posez le colis sur la balance et montrez le poids',
  ],
  acheteur: [
    'Montrez le colis fermé et le QR LibelCheck intact',
    'Ouvrez le colis sans couper la vidéo',
    "Sortez l'article et montrez-le sous tous les angles",
    "Montrez le calage et l'intérieur du colis",
  ],
};
const INTRO = {
  vendeur: 'Posez le téléphone face à vous. Une voix vous guide, une étape toutes les 12 secondes (ou touchez « Étape suivante »). L\'écran change de couleur pendant la vidéo : c\'est voulu.',
  acheteur: 'Filmez d\'une seule traite, sans couper. Une voix vous guide, une étape toutes les 12 secondes (ou touchez « Étape suivante »).',
};
const STEP_MS = 12000, FLASH_MS = 700, SCAN_MS = 400;
const COLORS = ['#ff2d2d', '#22d34a', '#2d6bff', '#ffd400', '#ff2dd2', '#00e5ff', '#ffffff'];

let code = codeFromText(new URLSearchParams(location.search).get('c'));
let role, facing, stream, rec, chunks, t0, step, log, wake, timers = [];
const pending = [];
const now = () => Math.round(performance.now() - t0);

function show(id) { for (const s of ['ask', 'role', 'cap', 'res']) $(s).hidden = s !== id; }
function openDossier() {
  for (const el of document.querySelectorAll('.code')) el.textContent = code;
  show('role');
}

if (code) openDossier(); else show('ask');
$('ask-form').onsubmit = e => {
  e.preventDefault();
  const c = codeFromText($('ask-code').value);
  $('ask-err').hidden = !!c;
  if (!c) return;
  code = c;
  history.replaceState(null, '', '?c=' + c);
  openDossier();
};

for (const b of document.querySelectorAll('[data-role]')) b.onclick = () => {
  role = b.dataset.role;
  facing = role === 'vendeur' ? 'user' : 'environment';
  $('cap-role').textContent = role;
  $('intro').textContent = INTRO[role];
  show('cap');
  startPreview();
};

async function startPreview() {
  stream?.getTracks().forEach(t => t.stop());
  $('cam-err').hidden = true;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
  } catch (e) {
    $('cam-err').textContent = `Caméra inaccessible (${e.name}). Autorisez la caméra pour ce site dans les réglages du navigateur, puis rechargez la page.`;
    $('cam-err').hidden = false;
    $('start').disabled = true;
    return;
  }
  $('start').disabled = false;
  $('preview').srcObject = stream;
  $('preview').classList.toggle('mirror', facing === 'user');
}
$('flip').onclick = () => { facing = facing === 'user' ? 'environment' : 'user'; startPreview(); };

// Reste synchrone : iOS n'autorise la voix que pendant le geste de l'utilisateur.
$('start').onclick = () => {
  const mimeType = pickMime();
  chunks = [];
  rec = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 1_000_000 });
  rec.ondataavailable = e => e.data.size && chunks.push(e.data);
  rec.onstop = finish;
  const v = $('preview');
  log = { debut: new Date().toISOString(), resolution: `${v.videoWidth}x${v.videoHeight}`, camera: facing === 'user' ? 'avant' : 'arrière', flash: [], etapes: [], qr: null, autreQr: null };
  t0 = performance.now();
  rec.start(1000);
  navigator.wakeLock?.request('screen').then(w => { wake = w; }, () => {});
  timers.push(setInterval(flash, FLASH_MS), setInterval(scanQR, SCAN_MS));
  flash();
  for (const id of ['start', 'flip']) $(id).hidden = true;
  for (const id of ['next', 'stop']) $(id).hidden = false;
  step = -1;
  next();
};
$('next').onclick = () => next();
$('stop').onclick = () => { snap(STEPS[role][step]); stop(); };

function next() {
  clearTimeout(timers.step);
  if (step >= 0) snap(STEPS[role][step]); // image clé en fin d'étape
  const steps = STEPS[role];
  if (++step >= steps.length) return stop();
  log.etapes.push({ t: now(), texte: steps[step] });
  $('step').textContent = `${step + 1}/${steps.length} · ${steps[step]}`;
  say(steps[step]);
  timers.step = setTimeout(next, STEP_MS);
}

function stop() {
  clearTimeout(timers.step);
  timers.forEach(clearInterval);
  if (rec?.state === 'recording') rec.stop();
  wake?.release();
  window.speechSynthesis?.cancel();
}

function flash() {
  const c = COLORS[crypto.getRandomValues(new Uint8Array(1))[0] % COLORS.length];
  $('stage').style.background = c;
  log.flash.push({ t: now(), c });
}

function say(text) {
  if (!window.speechSynthesis) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'fr-FR';
  speechSynthesis.speak(u);
}

// Copie l'image tout de suite (synchrone), l'encodage JPEG suit en arrière-plan.
function snap(etape) {
  const v = $('preview'), c = document.createElement('canvas');
  if (!v.videoWidth) return;
  c.width = v.videoWidth; c.height = v.videoHeight;
  c.getContext('2d').drawImage(v, 0, 0);
  const t = now();
  pending.push(new Promise(r => c.toBlob(blob => r({ etape, t, blob }), 'image/jpeg', 0.85)));
}

let detector = 'BarcodeDetector' in window ? new BarcodeDetector({ formats: ['qr_code'] }) : null;
const scanCanvas = document.createElement('canvas');
let scanning = false;
async function scanQR() {
  const v = $('preview');
  if (log.qr || scanning || !v.videoWidth) return;
  scanning = true;
  try {
    const w = 640, h = Math.round(v.videoHeight * w / v.videoWidth);
    scanCanvas.width = w; scanCanvas.height = h;
    const ctx = scanCanvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(v, 0, 0, w, h);
    let texts = [];
    // Certains navigateurs ont BarcodeDetector sans le QR : on bascule alors sur jsQR (cas de Safari iOS).
    if (detector) texts = (await detector.detect(scanCanvas).catch(() => { detector = null; return []; })).map(b => b.rawValue);
    else { const r = window.jsQR?.(ctx.getImageData(0, 0, w, h).data, w, h); if (r) texts = [r.data]; }
    const codes = texts.map(codeFromText).filter(Boolean);
    if (codes.includes(code)) {
      log.qr = { t: now() };
      $('qr').textContent = 'QR du dossier vu ✓';
      $('qr').className = 'ok';
      snap('QR du dossier lu');
    } else if (codes.length && !log.autreQr) {
      log.autreQr = { t: now(), code: codes[0] };
      $('qr').textContent = `Attention : ce QR est celui d'un autre dossier (${codes[0]})`;
      $('qr').className = 'warn';
    }
  } catch { /* image non lisible : on réessaie au prochain tour */ }
  finally { scanning = false; }
}

async function finish() {
  const fin = new Date().toISOString(), duree = now() / 1000;
  stream.getTracks().forEach(t => t.stop());
  const type = (rec.mimeType || chunks[0]?.type || 'video/webm').split(';')[0];
  const video = new Blob(chunks, { type });
  const base = `libelcheck-${code}-${role}`;
  const fichier = `${base}.${type.includes('mp4') ? 'mp4' : 'webm'}`;
  show('res');
  $('res-status').textContent = 'Calcul des empreintes…';
  const sha256 = await sha256Hex(video);
  const images = (await Promise.all(pending)).filter(i => i.blob);
  for (const im of images) im.sha256 = await sha256Hex(im.blob);

  const cert = {
    application: 'LibelCheck', version: 'prototype-0',
    avertissement: 'Prototype : certificat ni signé ni horodaté par un tiers.',
    dossier: code, role, debut: log.debut, fin, duree_s: +duree.toFixed(1),
    video: { fichier, type, taille: video.size, sha256 },
    qr_du_dossier_vu: log.qr, qr_autre_dossier: log.autreQr,
    etapes: log.etapes, flash: log.flash,
    images: images.map(({ etape, t, sha256 }) => ({ etape, t, sha256 })),
    appareil: { navigateur: navigator.userAgent, camera: log.camera, resolution: log.resolution },
  };

  const mo = video.size / 1e6, mbits = video.size * 8 / duree / 1e6;
  $('res-status').textContent = log.qr ? 'Vidéo terminée, QR du dossier lu dans la vidéo.' : 'Vidéo terminée, mais le QR du dossier n\'a pas été lu : montrez-le plus près et bien éclairé la prochaine fois.';
  $('res-status').className = log.qr ? 'ok' : 'warn';
  const rows = [
    ['Durée', `${duree.toFixed(0)} s`],
    ['Taille', `${mo.toFixed(1)} Mo (${mbits.toFixed(2)} Mbit/s)`],
    ['Format', `${type}, ${log.resolution}, caméra ${log.camera}`],
    ['Envoi estimé en 4G', `≈ ${Math.ceil(video.size * 8 / 5e6)} s à 5 Mbit/s montants`],
    ['Empreinte SHA-256', sha256],
  ];
  for (const [k, v] of rows) {
    const dt = document.createElement('dt'), dd = document.createElement('dd');
    dt.textContent = k; dd.textContent = v;
    if (k.startsWith('Empreinte')) dd.className = 'hash';
    $('res-list').append(dt, dd);
  }
  $('res-dl').append(
    dl(video, fichier, 'Télécharger la vidéo'),
    dl(new Blob([JSON.stringify(cert, null, 2)], { type: 'application/json' }), `${base}-certificat.json`, 'Télécharger le certificat', true),
  );
  images.forEach((im, i) => {
    const fig = document.createElement('figure'), img = document.createElement('img'), cap = document.createElement('figcaption');
    img.src = URL.createObjectURL(im.blob);
    img.alt = im.etape;
    cap.textContent = `${(im.t / 1000).toFixed(0)} s · ${im.etape} `;
    cap.append(dl(im.blob, `${base}-image-${i + 1}.jpg`, 'télécharger'));
    fig.append(img, cap);
    $('res-imgs').append(fig);
  });
}

function dl(blob, name, label, alt) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.textContent = label;
  if (label !== 'télécharger') a.className = alt ? 'btn alt' : 'btn';
  return a;
}
