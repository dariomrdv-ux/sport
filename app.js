import { NIVEAUX, EXOS, ECHAUFFEMENT, CALME } from './programme.js';
import {
  etapesSeance, statsSemaine, prochaineSeance, peutMonter, finirSeance,
  changerNiveau, SEANCES_POUR_MONTER, SEANCES_PAR_SEMAINE, NIVEAU_MAX,
} from './logique.js';
import { charger, sauver } from './stockage.js';

const app = document.getElementById('app');
let etat = charger();
let run = null; // seance en cours

const JOURS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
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
  const m = Math.round(sec / 60);
  return `${m} min`;
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
}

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

// ---------- Navigation (bouton retour Android) ----------

function allerVers(ecran) {
  history.pushState({ ecran }, '');
}

window.addEventListener('popstate', () => {
  if (run) {
    if (confirm('Quitter la séance ? Elle ne sera pas comptée.')) {
      arreterSeance();
      accueil();
    } else {
      allerVers('seance');
    }
    return;
  }
  accueil();
});

// ---------- Accueil ----------

function accueil() {
  const niveau = NIVEAUX[etat.niveau - 1];
  const sem = statsSemaine(etat.historique, new Date());
  const { index } = prochaineSeance(etat);
  const seance = seanceDe(etat.niveau, index);
  const etapes = etapesSeance(seance, ECHAUFFEMENT, CALME);
  const auj = (new Date().getDay() + 6) % 7;

  let message;
  let repos = false;
  if (sem.faiteAujourdhui) { message = 'Séance faite aujourd\'hui. Repos.'; repos = true; }
  else if (sem.faites >= SEANCES_PAR_SEMAINE) { message = 'Semaine complète. Repos jusqu\'à lundi.'; repos = true; }
  else message = `Encore ${SEANCES_PAR_SEMAINE - sem.faites} séance${SEANCES_PAR_SEMAINE - sem.faites > 1 ? 's' : ''} cette semaine.`;

  const montee = peutMonter(etat) && etat.monteeIgnoree !== etat.faitesNiveau;
  const pct = Math.min(100, (etat.faitesNiveau / SEANCES_POUR_MONTER) * 100);

  app.className = '';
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
      <div class="semaine">
        ${JOURS.map((j, i) => `
          <div class="jour ${sem.jours[i] ? 'fait' : ''} ${i === auj ? 'auj' : ''}">
            <div class="pastille"></div>${j}
          </div>`).join('')}
      </div>
      <p class="${repos ? 'repos-jour' : 'petit'}">${message}</p>
    </section>

    ${montee ? `
    <section class="carte bandeau">
      <p class="gros">Niveau ${niveau.numero} terminé</p>
      <p class="petit">Tu as fait ${etat.faitesNiveau} séances. Prêt pour le niveau ${niveau.numero + 1} (${NIVEAUX[niveau.numero].nom}) ?</p>
      <div class="rangee">
        <button id="monter" class="principal" style="font-size:17px;padding:14px">Monter</button>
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
    </section>

    <div class="rangee">
      <button id="histo" class="lien">Historique</button>
      <button id="niveaux" class="lien">Changer de niveau</button>
    </div>
  `;

  document.getElementById('go').onclick = () => lancerSeance(etat.niveau, index);
  document.getElementById('histo').onclick = () => { allerVers('histo'); historique(); };
  document.getElementById('niveaux').onclick = () => { allerVers('niveaux'); choixNiveau(); };
  if (montee) {
    document.getElementById('monter').onclick = () => { etat = changerNiveau(etat, 1); sauver(etat); accueil(); };
    document.getElementById('rester').onclick = () => { etat = { ...etat, monteeIgnoree: etat.faitesNiveau }; sauver(etat); accueil(); };
  }
}

// ---------- Historique ----------

function historique() {
  const liste = [...etat.historique].reverse();
  app.className = '';
  app.innerHTML = `
    <header class="ligne-stat">
      <h1 class="titre-niveau">Historique</h1>
      <button id="retour" class="lien">Retour</button>
    </header>
    <section class="carte">
      <p class="petit">${liste.length} séance${liste.length > 1 ? 's' : ''} au total</p>
      ${liste.length === 0 ? '<p class="vide">Pas encore de séance.</p>' : `
      <ul class="liste-exos histo">
        ${liste.map(h => `
          <li>
            <span>${formatDate(h.date)}<br><span class="petit">Niveau ${h.niveau} &middot; ${seanceDe(h.niveau, h.index).nom}</span></span>
            <span>${formatMinutes(h.duree)}</span>
          </li>`).join('')}
      </ul>`}
    </section>
  `;
  document.getElementById('retour').onclick = () => history.back();
}

// ---------- Choix du niveau ----------

function choixNiveau() {
  app.className = '';
  app.innerHTML = `
    <header class="ligne-stat">
      <h1 class="titre-niveau">Niveau</h1>
      <button id="retour" class="lien">Retour</button>
    </header>
    <p class="petit">Changer de niveau remet le compteur du niveau à zéro.</p>
    ${NIVEAUX.map(n => `
      <button class="carte" data-n="${n.numero}" style="text-align:left;${n.numero === etat.niveau ? 'border-color:var(--accent)' : ''}">
        <span class="gros">${n.numero}. ${n.nom}</span>
        <span class="petit">${n.seances[0].tours} tours &middot; repos ${n.seances[0].reposExo} s</span>
      </button>`).join('')}
  `;
  document.getElementById('retour').onclick = () => history.back();
  app.querySelectorAll('[data-n]').forEach(b => {
    b.onclick = () => {
      const n = Number(b.dataset.n);
      if (n !== etat.niveau) { etat = changerNiveau(etat, n - etat.niveau); sauver(etat); }
      history.back();
    };
  });
}

// ---------- Seance guidee ----------

function lancerSeance(niveau, index) {
  initAudio();
  garderEcran();
  const seance = seanceDe(niveau, index);
  const etapes = [{ type: 'pret', duree: PRET_SEC, exo: seance.exos[0].exo }, ...etapesSeance(seance, ECHAUFFEMENT, CALME)];
  // L'echauffement commence par son propre exo, pas le premier du circuit.
  if (etapes[1]) etapes[0].exo = etapes[1].exo;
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
  const total = run.etapes.length;
  const pct = (run.i / total) * 100;
  const infoExo = e.exo ? EXOS[e.exo] : null;

  let titre, consigne, centre, sousTitre = '';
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
  if (e.type === 'exo') sousTitre = `Tour ${e.tour} / ${e.toursTotal}`;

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
  sauver(etat);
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
      ${peutMonter(etat) ? '<p class="consigne" style="color:var(--accent)">Niveau terminé. Tu peux passer au suivant.</p>' : ''}
    </div>
    <button id="fini" class="principal">Retour à l'accueil</button>
  `;
  document.getElementById('fini').onclick = () => history.back();
}

// ---------- Demarrage ----------

history.replaceState({ ecran: 'accueil' }, '');
accueil();

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
