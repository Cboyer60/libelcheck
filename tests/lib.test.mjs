import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newCode, codeFromText, sha256Hex, pickMime } from '../lib.js';

test('newCode : 6 caractères lisibles, différents à chaque appel', () => {
  const codes = new Set(Array.from({ length: 500 }, newCode));
  assert.equal(codes.size, 500);
  for (const c of codes) assert.match(c, /^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{6}$/);
});

test('codeFromText : URL du QR, code tapé, ou rejet', () => {
  assert.equal(codeFromText('https://cboyer60.github.io/libelcheck/d.html?c=AB23CD'), 'AB23CD');
  assert.equal(codeFromText(' ab23cd '), 'AB23CD');
  assert.equal(codeFromText('AB23C0'), null); // 0 exclu
  assert.equal(codeFromText('https://exemple.fr/'), null);
  assert.equal(codeFromText('<img src=x>'), null);
  assert.equal(codeFromText(null), null);
});

test('sha256Hex : empreinte connue de « abc »', async () => {
  assert.equal(await sha256Hex(new Blob(['abc'])), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
});

test('pickMime : MP4 préféré, WebM sinon', () => {
  assert.equal(pickMime(() => true), 'video/mp4;codecs=avc1');
  assert.equal(pickMime(t => t.startsWith('video/webm')), 'video/webm;codecs=vp9');
  assert.equal(pickMime(() => false), '');
});
