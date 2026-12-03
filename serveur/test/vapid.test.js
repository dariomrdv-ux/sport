import { test } from 'node:test';
import assert from 'node:assert/strict';
import { jetonVapid, b64url } from '../src/vapid.js';

function deB64url(s) {
  return Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - s.length % 4) % 4)), c => c.charCodeAt(0));
}

test('jetonVapid : JWT ES256 valide, bon public et expiration', async () => {
  const paire = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const jwk = await crypto.subtle.exportKey('jwk', paire.privateKey);
  const maintenant = Date.UTC(2026, 11, 3);
  const jeton = await jetonVapid('https://fcm.googleapis.com/fcm/send/abc', jwk, 'https://exemple.test/', maintenant);

  const [h, c, s] = jeton.split('.');
  assert.deepEqual(JSON.parse(new TextDecoder().decode(deB64url(h))), { typ: 'JWT', alg: 'ES256' });
  const corps = JSON.parse(new TextDecoder().decode(deB64url(c)));
  assert.equal(corps.aud, 'https://fcm.googleapis.com');
  assert.equal(corps.exp, maintenant / 1000 + 12 * 3600);
  assert.equal(corps.sub, 'https://exemple.test/');

  const ok = await crypto.subtle.verify(
    { name: 'ECDSA', hash: 'SHA-256' }, paire.publicKey, deB64url(s), new TextEncoder().encode(`${h}.${c}`));
  assert.equal(ok, true);
});

test('b64url : sans padding ni + /', () => {
  assert.equal(b64url(new Uint8Array([251, 255, 191])), '-_-_');
});
