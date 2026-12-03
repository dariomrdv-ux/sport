// Signature VAPID (JWT ES256) pour envoyer un push vide. WebCrypto seulement.

const enc = new TextEncoder();

export function b64url(octets) {
  let s = '';
  for (const b of new Uint8Array(octets)) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

// clePrivee : JWK (objet) de la cle ECDSA P-256.
export async function jetonVapid(endpoint, clePrivee, contact, maintenant = Date.now()) {
  const aud = new URL(endpoint).origin;
  const entete = b64url(enc.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const corps = b64url(enc.encode(JSON.stringify({
    aud, exp: Math.floor(maintenant / 1000) + 12 * 3600, sub: contact,
  })));
  const cle = await crypto.subtle.importKey('jwk', clePrivee, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, cle, enc.encode(`${entete}.${corps}`));
  return `${entete}.${corps}.${b64url(sig)}`;
}

// Envoie un push sans contenu. Renvoie le code HTTP du service push.
export async function envoyerPush(endpoint, { clePrivee, clePublique, contact }) {
  const jeton = await jetonVapid(endpoint, clePrivee, contact);
  const rep = await fetch(endpoint, {
    method: 'POST',
    headers: {
      TTL: '14400',
      Urgency: 'high',
      Authorization: `vapid t=${jeton}, k=${clePublique}`,
    },
  });
  return rep.status;
}
