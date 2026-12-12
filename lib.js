// Logique partagée, sans accès au DOM (testée avec node --test).

// Pas de 0/O, 1/I/L : le code doit pouvoir s'écrire à la main sur un colis.
const ALPHA = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
export const CODE_LEN = 6;
const CODE_RE = new RegExp(`^[${ALPHA}]{${CODE_LEN}}$`);

export function newCode() {
  return Array.from(crypto.getRandomValues(new Uint32Array(CODE_LEN)), x => ALPHA[x % ALPHA.length]).join('');
}

// Texte lu dans un QR ou tapé : une URL « ...?c=CODE » ou le code seul. Renvoie null si invalide.
export function codeFromText(text) {
  let s = String(text ?? '');
  try { s = new URL(s).searchParams.get('c') ?? s; } catch {}
  s = s.trim().toUpperCase();
  return CODE_RE.test(s) ? s : null;
}

export async function sha256Hex(blob) {
  const buf = await crypto.subtle.digest('SHA-256', await blob.arrayBuffer());
  return Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2, '0')).join('');
}

// MP4 d'abord (Safari, Chrome récent), sinon WebM.
const MIMES = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
export const pickMime = (ok = t => MediaRecorder.isTypeSupported(t)) => MIMES.find(ok) ?? '';
