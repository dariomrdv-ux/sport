import { NIVEAUX, EXOS, ECHAUFFEMENT, CALME } from './programme.js';
import {
  etapesSeance, statsSemaine, prochaineSeance, peutMonter, finirSeance,
  changerNiveau, planningSemaine, changerJour, statsHistorique,
  SEANCES_POUR_MONTER, SEANCES_PAR_SEMAINE, NIVEAU_MAX,
} from './logique.js';
import { charger, sauver } from './stockage.js';
import * as notifs from './notifs.js';

const app = document.getElementById('app');
const nav = document.getElementById('nav');
let etat = charger();
let run = null;          // seance en cours
let onglet = 'accueil';  // accueil | planning | historique

const JOURS_COURTS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
const JOURS_LONGS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
const LETTRES = 'ABCD';
const SEC_PAR_REP = 3;
const PRET_SEC = 5;

// ---------- Utilitaires ----------

function seanceDe(niveau, index) {
  return NIVEAUX[niveau - 1].seances[index];
}

function texteQuantite(e) {
  if (e.duree) return `${e.duree} s`;
  return EXOS[e.exo].cote ? `${e.reps} par côté` : `${e.reps} reps`;
}

function dureeEstimee(etapes) {
  let s = PRET_SEC;
  for (const e of etapes) {
    if (e.duree) s += e.duree;
    else s += e.reps * SEC_PAR_REP * (EXOS[e.exo].cote ? 2 : 1);
  }
  return Math.round(s / 60);
}

function formatMinutes(sec) {
  return `${Math.max(1, Math.round(sec / 60))} min`;
}

function formatDuree(sec) {
  const m = Math.round(sec / 60);
  if (m < 60) return `${m} min`;
  return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`;
}

function formatDate(d, opts = { weekday: 'short', day: 'numeric', month: 'short' }) {
  return new Date(d).toLocaleDateString('fr-FR', opts);
}

function sauverEtat() {
  sauver(etat);
  memoriserProchaine();
}

function memoriserProchaine() {
  const { index } = prochaineSeance(etat);
  const s = seanceDe(etat.niveau, index);
  const min = dureeEstimee(etapesSeance(s, ECHAUFFEMENT, CALME));
  notifs.memoriserProchaine(`Séance ${LETTRES[index]} : ${s.nom}. Environ ${min} min.`);
}

const ICONES = {
  accueil: '<svg viewBox="0 0 24 24"><path d="M3 11 12 4l9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>',
  planning: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
  historique: '<svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h10"/></svg>',
};

// ---------- Son, vibration, ecran allume ----------

let audio = null;
function initAudio() {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume();
  } catch { audio = null; }
}

function bip(freq = 880, duree = 0.12) {
  if (!audio) return;
  const o = audio.createOscillator();
  const g = audio.createGain();
  o.frequency.value = freq;
  o.type = 'sine';
  g.gain.setValueAtTime(0.0001, audio.currentTime);
  g.gain.exponentialRampToValueAtTime(0.4, audio.currentTime + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + duree);
  o.connect(g).connect(audio.destination);
  o.start();
  o.stop(audio.currentTime + duree + 0.02);
}

function vibrer(motif) {
  if (navigator.vibrate) navigator.vibrate(motif);
}

let verrou = null;
async function garderEcran() {
  try { verrou = await navigator.wakeLock?.request('screen'); } catch { verrou = null; }
}
function libererEcran() {
  try { verrou?.release(); } catch { /* rien */ }
  verrou = null;
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && run) garderEcran();
});

// ---------- Navigation ----------

function allerVers(ecran) {
  history.pushState({ ecran }, '');
}

window.addEventListener('popstate', () => {
  if (run) {
    if (confirm('Quitter la séance ? Elle ne sera pas comptée.')) {
      arreterSeance();
      afficherOnglet();
    } else {
      allerVers('seance');
    }
    return;
  }
  afficherOnglet();
});

function afficherNav(visible) {
  nav.hidden = !visible;
  if (!visible) return;
  nav.innerHTML = ['accueil', 'planning', 'historique'].map(o => `
    <button data-onglet="${o}" class="${o === onglet ? 'actif' : ''}" aria-label="${o}">
      ${ICONES[o]}<span>${o === 'accueil' ? 'Accueil' : o === 'planning' ? 'Planning' : 'Historique'}</span>
    </button>`).join('');
  nav.querySelectorAll('[data-onglet]').forEach(b => {
    b.onclick = () => { onglet = b.dataset.onglet; afficherOnglet(); window.scrollTo(0, 0); };
  });
}

function afficherOnglet() {
  if (onglet === 'planning') planning();
  else if (onglet === 'historique') historique();
  else accueil();
  afficherNav(true);
}

function puces(semaine) {
  return `<div class="semaine">
    ${semaine.map(j => `
      <div class="jour ${j.statut} ${j.aujourdhui ? 'auj' : ''}">
        <div class="pastille">${j.seance !== null && j.statut !== 'repos' ? LETTRES[j.seance] : ''}</div>${JOURS_COURTS[j.jour]}
      </div>`).join('')}
  </div>`;
}

// ---------- Accueil ----------

function accueil() {
  const niveau = NIVEAUX[etat.niveau - 1];
  const maintenant = new Date();
  const sem = statsSemaine(etat.historique, maintenant);
  const semaine = planningSemaine(etat, maintenant);
  const auj = semaine.find(j => j.aujourdhui);
  const { index } = prochaineSeance(etat);
  const seance = seanceDe(etat.niveau, index);
  const etapes = etapesSeance(seance, ECHAUFFEMENT, CALME);

  let message, repos = false;
  if (auj.statut === 'fait') { message = 'Séance faite aujourd\'hui. Repos.'; repos = true; }
  else if (auj.statut === 'prevu') message = `Séance prévue aujourd'hui à ${etat.planning.heure}.`;
  else { message = 'Jour de repos.'; repos = true; }

  const montee = peutMonter(etat) && etat.monteeIgnoree !== etat.faitesNiveau;
  const pct = Math.min(100, (etat.faitesNiveau / SEANCES_POUR_MONTER) * 100);

  app.className = 'avec-nav';
  app.innerHTML = `
    <header>
      <p class="petit">Niveau ${niveau.numero} / ${NIVEAU_MAX}</p>
      <h1 class="titre-niveau">${niveau.nom}</h1>
    </header>

    <section class="carte">
      <div class="ligne-stat">
        <span class="petit">Cette semaine</span>
        <span class="gros">${sem.faites} / ${SEANCES_PAR_SEMAINE}</span>
      </div>
      ${puces(semaine)}
      <p class="${repos ? 'repos-jour' : 'petit'}">${message}</p>
    </section>

    ${montee ? `
    <section class="carte bandeau">
      <p class="gros">Niveau ${niveau.numero} terminé</p>
      <p class="petit">Tu as fait ${etat.faitesNiveau} séances. Prêt pour le niveau ${niveau.numero + 1} (${NIVEAUX[niveau.numero].nom}) ?</p>
      <div class="rangee">
        <button id="monter" class="principal moyen">Monter</button>
        <button id="rester">Rester</button>
      </div>
    </section>` : ''}

    <section class="carte">
      <p class="petit">Prochaine séance ${LETTRES[index]} &middot; environ ${dureeEstimee(etapes)} min &middot; ${seance.tours} tours</p>
      <h2>${seance.nom}</h2>
      <ul class="liste-exos">
        ${seance.exos.map(e => `<li><span>${EXOS[e.exo].nom}</span><span>${texteQuantite(e)}</span></li>`).join('')}
      </ul>
    </section>

    <button id="go" class="principal">${repos ? 'Commencer quand même' : 'Commencer'}</button>

    <section class="carte">
      <div class="ligne-stat">
        <span class="petit">Progression du niveau</span>
        <span class="petit">${Math.min(etat.faitesNiveau, SEANCES_POUR_MONTER)} / ${SEANCES_POUR_MONTER} séances</span>
      </div>
      <div class="barre"><div style="width:${pct}%"></div></div>
      <button id="niveaux" class="lien gauche">Changer de niveau</button>
    </section>
  `;

  document.getElementById('go').onclick = () => lancerSeance(etat.niveau, index);
  document.getElementById('niveaux').onclick = () => { allerVers('niveaux'); choixNiveau(); };
  if (montee) {
    document.getElementById('monter').onclick = () => { etat = changerNiveau(etat, 1); sauverEtat(); accueil(); };
    document.getElementById('rester').onclick = () => { etat = { ...etat, monteeIgnoree: etat.faitesNiveau }; sauverEtat(); accueil(); };
  }
}

// ---------- Planning ----------

function planning() {
  const semaine = planningSemaine(etat, new Date());
  const nbJours = etat.planning.jours.length;
  const possibles = notifs.notifsPossibles();
  const actives = Boolean(etat.notifsActives);
  const refus = 'Notification' in window && Notification.permission === 'denied';

  const statutTexte = j => {
    if (j.statut === 'fait') return `<span class="tag fait">Fait</span>`;
    if (j.statut === 'prevu') return `<span class="tag prevu">${etat.planning.heure}</span>`;
    if (j.statut === 'manque') return `<span class="tag manque">Manqué</span>`;
    return `<span class="tag">Repos</span>`;
  };
  const nomSeance = j => (j.seance === null || j.statut === 'repos' || j.statut === 'manque')
    ? ''
    : `<span class="petit">Séance ${LETTRES[j.seance]} &middot; ${seanceDe(etat.niveau, j.seance).nom}</span>`;

  app.className = 'avec-nav';
  app.innerHTML = `
    <header><h1 class="titre-niveau">Planning</h1></header>

    <section class="carte">
      <h2>Mes jours de séance</h2>
      <div class="choix-jours">
        ${JOURS_COURTS.map((j, i) => `
          <button data-jour="${i}" class="${etat.planning.jours.includes(i) ? 'actif' : ''}" aria-label="${JOURS_LONGS[i]}">${j}</button>`).join('')}
      </div>
      <p class="petit">${nbJours} jour${nbJours > 1 ? 's' : ''} choisi${nbJours > 1 ? 's' : ''}.
        ${nbJours !== SEANCES_PAR_SEMAINE ? `Conseillé : ${SEANCES_PAR_SEMAINE} jours, avec du repos entre.` : 'Parfait.'}</p>
    </section>

    <section class="carte">
      <h2>Cette semaine</h2>
      <ul class="jours-liste">
        ${semaine.map(j => `
          <li class="${j.aujourdhui ? 'auj' : ''}">
            <div>
              <b>${JOURS_LONGS[j.jour]}</b> <span class="petit">${formatDate(j.date, { day: 'numeric', month: 'short' })}</span>
              ${nomSeance(j)}
            </div>
            ${statutTexte(j)}
          </li>`).join('')}
      </ul>
    </section>

    <section class="carte">
      <h2>Rappels</h2>
      <label class="ligne-stat">
        <span>Heure du rappel</span>
        <input id="heure" type="time" value="${etat.planning.heure}">
      </label>
      ${!possibles
        ? '<p class="petit">Les rappels arrivent bientôt.</p>'
        : refus
          ? '<p class="petit">Les notifications sont bloquées. Autorise-les dans les réglages de Chrome pour ce site.</p>'
          : actives
            ? `<p class="repos-jour">Rappels activés. Notification les jours de séance à ${etat.planning.heure}.</p>
               <div class="rangee">
                 <button id="test-notif">Tester</button>
                 <button id="couper-notif">Désactiver</button>
               </div>`
            : '<button id="activer-notif" class="principal moyen">Activer les rappels</button>'}
      <p id="notif-msg" class="petit"></p>
    </section>
  `;

  app.querySelectorAll('[data-jour]').forEach(b => {
    b.onclick = () => {
      etat = changerJour(etat, Number(b.dataset.jour));
      sauverEtat();
      planning();
      synchroniserNotifs();
    };
  });
  document.getElementById('heure').onchange = e => {
    if (!e.target.value) return;
    etat = { ...etat, planning: { ...etat.planning, heure: e.target.value } };
    sauverEtat();
    planning();
    synchroniserNotifs();
  };

  const msg = t => { const el = document.getElementById('notif-msg'); if (el) el.textContent = t; };
  const activerBtn = document.getElementById('activer-notif');
  if (activerBtn) activerBtn.onclick = async () => {
    activerBtn.disabled = true;
    msg('Activation...');
    try {
      await notifs.activer(etat.planning);
      etat = { ...etat, notifsActives: true };
      sauverEtat();
      planning();
    } catch (err) {
      activerBtn.disabled = false;
      msg(err.message === 'refus' ? 'Tu as refusé les notifications.' : 'Impossible de joindre le serveur. Réessaie plus tard.');
    }
  };
  const testBtn = document.getElementById('test-notif');
  if (testBtn) testBtn.onclick = async () => {
    msg('Envoi...');
    try { await notifs.tester(); msg('Notification envoyée. Elle arrive dans quelques secondes.'); }
    catch { msg('Échec de l\'envoi. Réessaie.'); }
  };
  const couperBtn = document.getElementById('couper-notif');
  if (couperBtn) couperBtn.onclick = async () => {
    await notifs.desactiver().catch(() => {});
    etat = { ...etat, notifsActives: false };
    sauverEtat();
    planning();
  };
}

function synchroniserNotifs() {
  if (etat.notifsActives && notifs.notifsPossibles()) notifs.majPlanning(etat.planning).catch(() => {});
}

// ---------- Historique ----------

function historique() {
  const s = statsHistorique(etat.historique, new Date());
  app.className = 'avec-nav';
  app.innerHTML = `
    <header><h1 class="titre-niveau">Historique</h1></header>

    <section class="tuiles">
      <div class="tuile"><span class="gros">${s.total}</span><span class="petit">séances</span></div>
      <div class="tuile"><span class="gros">${formatDuree(s.dureeTotale)}</span><span class="petit">au total</span></div>
      <div class="tuile"><span class="gros">${s.serie}</span><span class="petit">semaine${s.serie > 1 ? 's' : ''} de suite</span></div>
    </section>

    ${s.semaines.length === 0
      ? '<section class="carte"><p class="vide">Pas encore de séance. La première t\'attend.</p></section>'
      : s.semaines.map(w => {
          const n = w.seances.length;
          const pct = Math.min(100, (n / SEANCES_PAR_SEMAINE) * 100);
          return `
          <section class="carte">
            <div class="ligne-stat">
              <h2 class="h-semaine">Semaine du ${formatDate(w.debut, { day: 'numeric', month: 'short' })}</h2>
              <span class="petit">${n} / ${SEANCES_PAR_SEMAINE}</span>
            </div>
            <div class="barre"><div style="width:${pct}%"></div></div>
            <ul class="histo">
              ${w.seances.map(h => {
                const nom = h.index !== undefined ? seanceDe(h.niveau, h.index).nom : 'Séance';
                const lettre = h.index !== undefined ? LETTRES[h.index] : '';
                return `
                <li>
                  <span class="lettre">${lettre}</span>
                  <span class="histo-info">
                    <b>${nom}</b>
                    <span class="petit">${formatDate(h.date, { weekday: 'long', day: 'numeric', month: 'short' })} &middot; niveau ${h.niveau}</span>
                  </span>
                  <span class="petit">${formatMinutes(h.duree)}</span>
                </li>`;
              }).join('')}
            </ul>
          </section>`;
        }).join('')}
  `;
}

// ---------- Choix du niveau ----------

function choixNiveau() {
  afficherNav(false);
  app.className = '';
  app.innerHTML = `
    <header class="ligne-stat">
      <h1 class="titre-niveau">Niveau</h1>
      <button id="retour" class="lien">Retour</button>
    </header>
    <p class="petit">Changer de niveau remet le compteur du niveau à zéro.</p>
    ${NIVEAUX.map(n => `
      <button class="carte gauche ${n.numero === etat.niveau ? 'choisi' : ''}" data-n="${n.numero}">
        <span class="gros">${n.numero}. ${n.nom}</span>
        <span class="petit">${n.seances[0].tours} tours &middot; repos ${n.seances[0].reposExo} s</span>
      </button>`).join('')}
  `;
  document.getElementById('retour').onclick = () => history.back();
  app.querySelectorAll('[data-n]').forEach(b => {
    b.onclick = () => {
      const n = Number(b.dataset.n);
      if (n !== etat.niveau) { etat = changerNiveau(etat, n - etat.niveau); sauverEtat(); }
      history.back();
    };
  });
}

// ---------- Seance guidee ----------

function lancerSeance(niveau, index) {
  initAudio();
  garderEcran();
  afficherNav(false);
  const seance = seanceDe(niveau, index);
  const corps = etapesSeance(seance, ECHAUFFEMENT, CALME);
  const etapes = [{ type: 'pret', duree: PRET_SEC, exo: corps[0].exo }, ...corps];
  run = { seance, etapes, i: 0, debut: Date.now(), fin: 0, restant: 0, pause: false, dernierBip: null, timer: null };
  allerVers('seance');
  demarrerEtape();
  run.timer = setInterval(tic, 200);
}

function arreterSeance() {
  if (!run) return;
  clearInterval(run.timer);
  run = null;
  libererEcran();
}

function demarrerEtape() {
  const e = run.etapes[run.i];
  run.fin = e.duree ? Date.now() + e.duree * 1000 : 0;
  run.dernierBip = null;
  afficherEtape();
}

function etapeSuivante() {
  run.i++;
  if (run.i >= run.etapes.length) return terminerSeance();
  const e = run.etapes[run.i];
  bip(e.type === 'repos' ? 520 : 1040, 0.35);
  vibrer(e.type === 'repos' ? 200 : [150, 80, 150]);
  run.pause = false;
  demarrerEtape();
}

function tic() {
  if (!run || run.pause) return;
  const e = run.etapes[run.i];
  if (!e.duree) return;
  const reste = Math.ceil((run.fin - Date.now()) / 1000);
  if (reste <= 0) return etapeSuivante();
  if (reste <= 3 && run.dernierBip !== reste) {
    run.dernierBip = reste;
    bip(660, 0.1);
    vibrer(60);
  }
  const el = document.getElementById('chrono');
  if (el) {
    el.textContent = reste;
    el.classList.toggle('fin', reste <= 3);
  }
}

const ETIQUETTES = { pret: 'Prêt ?', echauffement: 'Échauffement', exo: 'Exercice', repos: 'Repos', calme: 'Retour au calme' };

function afficherEtape() {
  const e = run.etapes[run.i];
  const pct = (run.i / run.etapes.length) * 100;
  const infoExo = e.exo ? EXOS[e.exo] : null;

  let titre, consigne, centre;
  if (e.type === 'repos') {
    titre = 'Repos';
    consigne = '';
    centre = `<div id="chrono" class="minuteur">${e.duree}</div>
      <p class="suivant">Ensuite : <b>${EXOS[e.suivant].nom}</b></p>`;
  } else if (e.type === 'pret') {
    titre = 'On commence';
    consigne = `Premier exercice : ${infoExo.nom}`;
    centre = `<div id="chrono" class="minuteur">${e.duree}</div>`;
  } else {
    titre = infoExo.nom;
    consigne = infoExo.consigne;
    centre = e.duree
      ? `<div id="chrono" class="minuteur">${e.duree}</div>`
      : `<div class="reps">${e.reps}<small>${infoExo.cote ? 'par côté' : 'répétitions'}</small></div>`;
  }
  const sousTitre = e.type === 'exo' ? `Tour ${e.tour} / ${e.toursTotal}` : '';

  app.className = 'seance' + (run.pause ? ' en-pause' : '');
  app.innerHTML = `
    <div class="seance-haut">
      <div class="barre"><div style="width:${pct}%"></div></div>
      <div class="ligne-stat">
        <span class="etiquette ${e.type}">${ETIQUETTES[e.type]}</span>
        <span class="petit">${sousTitre}</span>
      </div>
    </div>
    <div class="seance-centre">
      <h1 class="nom-exo">${titre}</h1>
      ${consigne ? `<p class="consigne">${consigne}</p>` : ''}
      ${centre}
    </div>
    <div class="seance-bas">
      ${e.duree
        ? `<button id="pause" class="principal">${run.pause ? 'Reprendre' : 'Pause'}</button>`
        : `<button id="fait" class="principal">Fait</button>`}
      <div class="rangee">
        <button id="quitter">Quitter</button>
        <button id="passer">Passer</button>
      </div>
    </div>
  `;

  if (e.duree) {
    document.getElementById('pause').onclick = basculerPause;
    if (run.pause) document.getElementById('chrono').textContent = Math.ceil(run.restant / 1000);
  } else {
    document.getElementById('fait').onclick = etapeSuivante;
  }
  document.getElementById('passer').onclick = etapeSuivante;
  document.getElementById('quitter').onclick = () => history.back();
}

function basculerPause() {
  if (run.pause) {
    run.fin = Date.now() + run.restant;
    run.pause = false;
  } else {
    run.restant = Math.max(0, run.fin - Date.now());
    run.pause = true;
  }
  afficherEtape();
}

function terminerSeance() {
  const duree = Math.round((Date.now() - run.debut) / 1000);
  const seance = run.seance;
  arreterSeance();
  etat = finirSeance(etat, new Date(), duree);
  sauverEtat();
  if (etat.notifsActives && notifs.notifsPossibles()) notifs.signalerSeanceFaite().catch(() => {});
  bip(1040, 0.2); setTimeout(() => bip(1320, 0.4), 220);
  vibrer([200, 100, 200, 100, 400]);

  const sem = statsSemaine(etat.historique, new Date());
  app.className = 'seance';
  app.innerHTML = `
    <div></div>
    <div class="seance-centre">
      <span class="etiquette">Terminé</span>
      <h1 class="nom-exo">Bravo</h1>
      <p class="consigne">${seance.nom} &middot; ${formatMinutes(duree)}</p>
      <p class="consigne">Cette semaine : ${sem.faites} / ${SEANCES_PAR_SEMAINE}</p>
      ${peutMonter(etat) ? '<p class="consigne accent">Niveau terminé. Tu peux passer au suivant.</p>' : ''}
    </div>
    <button id="fini" class="principal">Retour à l'accueil</button>
  `;
  document.getElementById('fini').onclick = () => { onglet = 'accueil'; history.back(); };
}

// ---------- Demarrage ----------

history.replaceState({ ecran: 'accueil' }, '');
afficherOnglet();
memoriserProchaine();

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
