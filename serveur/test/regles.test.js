import { test } from 'node:test';
import assert from 'node:assert/strict';
import { heureLocale, doitEnvoyer } from '../src/regles.js';

// Jeudi 3 dec 2026, 17:05 UTC = 18:05 a Paris (hiver, UTC+1)
const T = new Date(Date.UTC(2026, 11, 3, 17, 5));

test('heureLocale : jour, date et minutes dans le fuseau', () => {
  assert.deepEqual(heureLocale(T, 'Europe/Paris'), { jour: 3, date: '2026-12-03', minutes: 18 * 60 + 5 });
});

test('heureLocale : minuit passe change la date', () => {
  const t = new Date(Date.UTC(2026, 11, 6, 23, 30)); // dim 23:30 UTC = lun 00:30 Paris
  assert.deepEqual(heureLocale(t, 'Europe/Paris'), { jour: 0, date: '2026-12-07', minutes: 30 });
});

const abo = { jours: [0, 1, 3, 4], heure: '18:00', fuseau: 'Europe/Paris', dernier: null };

test('doitEnvoyer : jour prevu, heure passee de peu', () => {
  assert.equal(doitEnvoyer(abo, T), true);
});

test('doitEnvoyer : pas deux fois le meme jour', () => {
  assert.equal(doitEnvoyer({ ...abo, dernier: '2026-12-03' }, T), false);
});

test('doitEnvoyer : pas avant l heure', () => {
  assert.equal(doitEnvoyer({ ...abo, heure: '18:30' }, T), false);
});

test('doitEnvoyer : pas plus d une heure apres', () => {
  assert.equal(doitEnvoyer({ ...abo, heure: '17:00' }, T), false);
  assert.equal(doitEnvoyer({ ...abo, heure: '17:06' }, T), true);
});

test('doitEnvoyer : jour de repos', () => {
  assert.equal(doitEnvoyer({ ...abo, jours: [0, 1, 4] }, T), false);
});
