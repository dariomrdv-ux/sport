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

// ---- Relance ----
import { doitRelancer, DELAI_RELANCE_MIN } from '../src/regles.js';

const tPlus = min => new Date(T.getTime() + (min - 5) * 60000); // T = 18:05 Paris
const aboR = { ...abo, relance: true, dernierRappel: '2026-12-03' };

test('doitRelancer : 3 h apres, seance pas faite', () => {
  assert.equal(DELAI_RELANCE_MIN, 180);
  assert.equal(doitRelancer(aboR, tPlus(180)), true);
  assert.equal(doitRelancer(aboR, tPlus(170)), false);
  assert.equal(doitRelancer(aboR, tPlus(250)), false, 'trop tard');
});

test('doitRelancer : pas si faite, deja relance, desactivee ou jour de repos', () => {
  assert.equal(doitRelancer({ ...aboR, dernierFait: '2026-12-03' }, tPlus(180)), false);
  assert.equal(doitRelancer({ ...aboR, dernierRelance: '2026-12-03' }, tPlus(180)), false);
  assert.equal(doitRelancer({ ...aboR, relance: false }, tPlus(180)), false);
  assert.equal(doitRelancer({ ...aboR, jours: [0] }, tPlus(180)), false);
});

test('doitRelancer : jamais apres 23 h', () => {
  const tard = { ...aboR, heure: '21:00' };
  const t = new Date(Date.UTC(2026, 11, 3, 23, 5)); // 00:05 Paris le 4
  assert.equal(doitRelancer(tard, t), false);
});

test('doitEnvoyer : pas de rappel si la seance est deja faite', () => {
  assert.equal(doitEnvoyer({ ...abo, dernierFait: '2026-12-03' }, T), false);
});

test('doitEnvoyer : ancien champ dernier toujours compris', () => {
  assert.equal(doitEnvoyer({ ...abo, dernier: '2026-12-03' }, T), false);
});
