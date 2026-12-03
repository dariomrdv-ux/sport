// Serveur de rappels pour l'appli Sport maison (Cloudflare Worker).
// - POST /abonner     { abonnement, jours, heure, fuseau, relance }
// - POST /desabonner  { endpoint }
// - POST /fait        { endpoint }   seance faite : pas de rappel aujourd'hui
// - POST /test        { endpoint }   envoie un rappel tout de suite
// - cron toutes les 5 min : envoie les rappels et relances dus.

import { doitEnvoyer, doitRelancer, heureLocale } from './regles.js';
import { envoyerPush } from './vapid.js';

const ORIGINES = ['https://dariomrdv-ux.github.io', 'http://localhost:8791'];

function cors(req) {
  const o = req.headers.get('Origin');
  return {
    'Access-Control-Allow-Origin': ORIGINES.includes(o) ? o : ORIGINES[0],
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Vary': 'Origin',
  };
}

function json(req, data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', ...cors(req) } });
}

async function cleDe(endpoint) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(endpoint));
  return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join('');
}

function config(env) {
  return { clePrivee: JSON.parse(env.VAPID_PRIVEE), clePublique: env.VAPID_PUBLIQUE, contact: env.VAPID_CONTACT };
}

const HEURE_OK = /^([01]\d|2[0-3]):[0-5]\d$/;

function valide(c) {
  try { new Intl.DateTimeFormat('fr', { timeZone: c.fuseau }); } catch { return false; }
  return c?.abonnement?.endpoint?.startsWith('https://')
    && Array.isArray(c.jours) && c.jours.every(j => Number.isInteger(j) && j >= 0 && j <= 6)
    && HEURE_OK.test(c.heure);
}

async function envoyer(env, cle, abo) {
  const status = await envoyerPush(abo.abonnement.endpoint, config(env));
  if (status === 404 || status === 410) await env.ABOS.delete(cle); // abonnement mort
  return status;
}

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors(req) });
    if (req.method !== 'POST') return json(req, { ok: true, service: 'sport-notifs' });

    const chemin = new URL(req.url).pathname;
    let c;
    try { c = await req.json(); } catch { return json(req, { erreur: 'json' }, 400); }

    if (chemin === '/abonner') {
      if (!valide(c)) return json(req, { erreur: 'donnees' }, 400);
      const cle = await cleDe(c.abonnement.endpoint);
      const avant = await env.ABOS.get(cle, 'json');
      await env.ABOS.put(cle, JSON.stringify({
        abonnement: c.abonnement, jours: c.jours, heure: c.heure, fuseau: c.fuseau,
        relance: c.relance !== false,
        dernierRappel: avant?.dernierRappel ?? avant?.dernier ?? null,
        dernierFait: avant?.dernierFait ?? null,
        dernierRelance: avant?.dernierRelance ?? null,
      }));
      return json(req, { ok: true });
    }

    if (typeof c.endpoint !== 'string') return json(req, { erreur: 'endpoint' }, 400);
    const cle = await cleDe(c.endpoint);
    const abo = await env.ABOS.get(cle, 'json');

    if (chemin === '/desabonner') {
      await env.ABOS.delete(cle);
      return json(req, { ok: true });
    }
    if (!abo) return json(req, { erreur: 'inconnu' }, 404);

    if (chemin === '/fait') {
      abo.dernierFait = heureLocale(new Date(), abo.fuseau).date;
      await env.ABOS.put(cle, JSON.stringify(abo));
      return json(req, { ok: true });
    }
    if (chemin === '/test') {
      const status = await envoyer(env, cle, abo);
      return json(req, { ok: status < 300, status }, status < 300 ? 200 : 502);
    }
    return json(req, { erreur: 'chemin' }, 404);
  },

  async scheduled(_evt, env, ctx) {
    ctx.waitUntil((async () => {
      const maintenant = new Date();
      const { keys } = await env.ABOS.list();
      for (const { name } of keys) {
        const abo = await env.ABOS.get(name, 'json');
        if (!abo) continue;
        const champ = doitEnvoyer(abo, maintenant) ? 'dernierRappel' : doitRelancer(abo, maintenant) ? 'dernierRelance' : null;
        if (!champ) continue;
        const status = await envoyer(env, name, abo);
        if (status < 300) {
          abo[champ] = heureLocale(maintenant, abo.fuseau).date;
          await env.ABOS.put(name, JSON.stringify(abo));
        }
      }
    })());
  },
};
