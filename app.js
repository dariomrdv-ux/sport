import { NIVEAUX, EXOS, ECHAUFFEMENT, CALME, seancesBonus, TEST_RECORDS, alternatives, estTemps, finisherDe, NOMS_MUSCLES, MUSCLES, FICHES, DOULEURS, SANS_SAUT } from './programme.js';
import {
  etapesSeance, statsSemaine, prochaineSeance, peutMonter, finirSeance,
  changerNiveau, planningSemaine, changerJour, statsHistorique,
  ajusterSeance, donnerRessenti, enregistrerBonus, compte,
  listeBadges, nouveauxBadges, meilleursRecords, testDu, ajouterRecord,
  semainesGraphique, exporter, importer,
  remplacer, appliquerRemplacements, xpTotal, xpSeance, rangDe, calendrier,
  calories, poidsActuel, conseilRepos, ajouterMesure, donnerEffort,
  semaineRecup, alleger, enregistrerFinisher, meilleurFinisher, debutSemaine, CYCLE_RECUP,
  niveauDepuisTest, progressionExos, appliquerBonusExo, compterMuscles, musclesSemaine,
  bilans, progressionObjectif, ajouterObjectif, supprimerObjectif, TYPES_OBJECTIF,
  DEFIS, cibleDefi, jourDefi, validerDefi, DUREE_DEFI, repriseValide,
  SEANCES_POUR_MONTER, SEANCES_PAR_SEMAINE, NIVEAU_MAX,
} from './logique.js';
import { charger, sauver } from './stockage.js';
import * as notifs from './notifs.js';
import { figure } from './figures.js';
import * as voix from './voix.js';
import { carteMuscles } from './corps.js';

const app = document.getElementById('app');
const nav = document.getElementById('nav');
let etat = charger();
let run = null;          // seance en cours
let test = null;         // test de records en cours
let onglet = 'accueil';  // accueil | planning | progres | historique

const JOURS_COURTS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
const JOURS_LONGS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
const LETTRES = 'ABCD';
const SEC_PAR_REP = 3;
const PRET_SEC = 5;
const ONGLETS = [['accueil', 'Accueil'], ['planning', 'Planning'], ['progres', 'Progrès'], ['historique', 'Historique']];

// ---------- Utilitaires ----------

const reglages = () => ({ voix: true, bips: true, relance: true, hydratation: true, theme: 'sombre', couleur: 'orange', tempo: false, pauseAuto: true, sansSaut: false, douleurs: [], ...(etat.reglages || {}) });

function seanceDe(niveau, index) {
  return NIVEAUX[niveau - 1].seances[index];
}

// Seance du programme avec ajustement (ressenti) et exos remplaces.
function seanceProgramme(index) {
  const s = personnaliser(seanceDe(etat.niveau, index));
  return enRecup() ? alleger(s) : s;
}

function enRecup() {
  return semaineRecup(etat.historique, new Date(), etat.recupIgnoree ?? null);
}

const etapesDe = s => etapesSeance(s, s.echauffement || ECHAUFFEMENT, s.calme || CALME);
const listeMuscles = s => (s.muscles || []).map(m => NOMS_MUSCLES[m]).join(', ');

// Remplacements automatiques : zones sensibles puis mode sans saut.
function remplacementsAuto() {
  const r = reglages();
  const map = {};
  for (const z of r.douleurs) Object.assign(map, DOULEURS[z]?.remplacements || {});
  if (r.sansSaut) for (const [a, b] of Object.entries(SANS_SAUT)) if (!map[a]) map[a] = b;
  // Enchainements : si le remplacant est lui-meme a eviter, on suit la chaine.
  for (const a of Object.keys(map)) { let b = map[a], n = 0; while (map[b] && n++ < 5) b = map[b]; map[a] = b; }
  return map;
}

const remplacerListe = (liste, map) => (liste || []).map(e => map[e.exo] ? { ...e, exo: map[e.exo] } : e);

// Seance personnalisee : remplacements choisis, zones sensibles, sans saut,
// ressenti (pourcentage) puis progression par exercice.
function personnaliser(seance) {
  const auto = remplacementsAuto();
  let s = appliquerRemplacements(seance, etat.remplacements, estTemps);
  s = appliquerRemplacements(s, auto, estTemps);
  s = { ...s, echauffement: remplacerListe(s.echauffement, auto), calme: remplacerListe(s.calme, auto) };
  s = ajusterSeance(s, etat.ajust || 0);
  return appliquerBonusExo(s, etat.bonusExo);
}

function echapper(t) {
  return String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

function nomHisto(h) {
  if (h.nom) return h.nom;
  if (h.index !== undefined) return seanceDe(h.niveau, h.index).nom;
  return 'Séance';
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
  memoriserInfosNotif();
}

function memoriserInfosNotif() {
  const { index } = prochaineSeance(etat);
  const s = seanceProgramme(index);
  const min = dureeEstimee(etapesDe(s));
  notifs.memoriserProchaine(`Séance ${LETTRES[index]} : ${s.nom}. Environ ${min} min.`, etat.planning.heure);
}

const ICONES = {
  accueil: '<svg viewBox="0 0 24 24"><path d="M3 11 12 4l9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>',
  planning: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
  progres: '<svg viewBox="0 0 24 24"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
  historique: '<svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h10"/></svg>',
  reglages: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  badge: '<svg viewBox="0 0 24 24"><circle cx="12" cy="9" r="6"/><path d="M8.5 14 7 22l5-3 5 3-1.5-8"/></svg>',
};

// ---------- Theme ----------

const COULEURS = { orange: '#ff7a1a', bleu: '#3d8bfd', vert: '#2fbf71', violet: '#9b6dff', rose: '#ff5c8a', rouge: '#f04848' };
const sombreSysteme = window.matchMedia('(prefers-color-scheme: dark)');

function appliquerTheme() {
  const r = reglages();
  const theme = r.theme === 'auto' ? (sombreSysteme.matches ? 'sombre' : 'clair') : r.theme;
  document.documentElement.dataset.theme = theme;
  document.documentElement.dataset.couleur = r.couleur;
  const meta = document.querySelector('meta[name=theme-color]');
  if (meta) meta.content = theme === 'clair' ? '#f4f5f7' : '#111418';
}
sombreSysteme.addEventListener?.('change', appliquerTheme);

// ---------- Son, vibration, ecran allume ----------

let audio = null;
function initAudio() {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume();
  } catch { audio = null; }
  voix.debloquer();
}

function bip(freq = 880, duree = 0.12) {
  if (!audio || !reglages().bips) return;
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

function dire(texte, opts) {
  if (reglages().voix) voix.parler(texte, opts);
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
  if (document.visibilityState === 'hidden' && run && !run.pause && reglages().pauseAuto) {
    const e = run.etapes[run.i];
    if (e.duree) { basculerPause(); run.pauseAuto = true; }
    arreterTempo();
    sauverRun();
  }
  if (document.visibilityState === 'visible' && (run || test)) garderEcran();
});

// ---------- Navigation ----------

function allerVers(ecran) {
  history.pushState({ ecran }, '');
}

window.addEventListener('popstate', () => {
  clearInterval(finisherTimer);
  if (run || test?.enCours) {
    const quoi = run ? 'la séance ? Elle ne sera pas comptée.' : 'le test ? Rien ne sera enregistré.';
    if (confirm(`Quitter ${quoi}`)) {
      arreterSeance();
      arreterTest();
      afficherOnglet();
    } else {
      allerVers(run ? 'seance' : 'test');
    }
    return;
  }
  arreterTest();
  // Revient a l'ecran d'ou l'on venait (reglages, liste des fiches...), sinon a l'onglet.
  const ecran = history.state?.ecran;
  if (ecran === 'reglages') ecranReglages();
  else if (ecran === 'fiches') ecranFiches();
  else if (ecran === 'programme') ecranProgramme();
  else afficherOnglet();
});

function afficherNav(visible) {
  nav.hidden = !visible;
  if (!visible) return;
  nav.innerHTML = ONGLETS.map(([o, nom]) => `
    <button data-onglet="${o}" class="${o === onglet ? 'actif' : ''}">${ICONES[o]}<span>${nom}</span></button>`).join('');
  nav.querySelectorAll('[data-onglet]').forEach(b => {
    b.onclick = () => { onglet = b.dataset.onglet; afficherOnglet(); window.scrollTo(0, 0); };
  });
}

function afficherOnglet() {
  if (onglet === 'planning') planning();
  else if (onglet === 'progres') progres();
  else if (onglet === 'historique') historique();
  else accueil();
  afficherNav(true);
}

function puces(semaine) {
  return `<div class="semaine">
    ${semaine.map(j => `
      <div class="jour ${j.statut} ${j.aujourdhui ? 'auj' : ''}">
        <div class="pastille">${j.seance !== null && j.statut !== 'repos' && j.statut !== 'manque' ? LETTRES[j.seance] : ''}</div>${JOURS_COURTS[j.jour]}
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
  const seance = seanceProgramme(index);
  const etapes = etapesDe(seance);
  const recup = enRecup();
  const ajust = etat.ajust || 0;

  let message, repos = false;
  if (auj.statut === 'fait') { message = 'Séance faite aujourd\'hui. Repos.'; repos = true; }
  else if (auj.statut === 'prevu') message = `Séance prévue aujourd'hui à ${etat.planning.heure}.`;
  else { message = 'Jour de repos. Les étirements sont parfaits aujourd\'hui.'; repos = true; }

  const montee = peutMonter(etat) && etat.monteeIgnoree !== etat.faitesNiveau;
  const pct = Math.min(100, (etat.faitesNiveau / SEANCES_POUR_MONTER) * 100);
  const bonus = seancesBonus(etat.niveau);
  const testAFaire = testDu(etat, maintenant) && etat.historique.filter(compte).length >= 3;
  const reprise = runSauvegarde();
  const bilan = bandeauBilan();
  const r = reglages();

  app.className = 'avec-nav';
  app.innerHTML = `
    <header class="ligne-stat centre-v">
      <div>
        <p class="petit">Niveau ${niveau.numero} / ${NIVEAU_MAX}</p>
        <h1 class="titre-niveau">${niveau.nom}</h1>
      </div>
      <button id="reglages" class="icone-btn" aria-label="Réglages">${ICONES.reglages}</button>
    </header>

    ${reprise ? `
    <section class="carte bandeau">
      <p class="gros">Séance interrompue</p>
      <p class="petit">${reprise.def.nom} : étape ${reprise.i + 1} sur ${reprise.etapes.length}. Tu reprends là où tu t'étais arrêté.</p>
      <div class="rangee">
        <button id="reprendre" class="principal moyen">Reprendre</button>
        <button id="abandonner">Abandonner</button>
      </div>
    </section>` : ''}

    ${bilan ? `<section class="carte bandeau-repos">${bilan.html}<button id="bilan-ok" class="lien gauche">OK</button></section>` : ''}

    ${etat.defi ? `<section class="carte">${defiHtml(false)}</section>` : ''}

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

    ${recup ? `
    <section class="carte bandeau-repos">
      <p class="gros">Semaine de récup</p>
      <p class="petit">Après ${CYCLE_RECUP - 1} semaines d'entraînement, une semaine plus légère (un tour de moins, 20 % de volume en moins) laisse ton corps se renforcer. Tu repars plus fort la semaine prochaine.</p>
      <button id="recup-non" class="lien gauche">Garder une semaine normale</button>
    </section>` : ''}

    ${conseilRepos(etat.historique) && auj.statut !== 'fait' ? `
    <section class="carte bandeau-repos">
      <p class="gros">Pense à récupérer</p>
      <p class="petit">Tes dernières séances étaient très dures. Un jour de repos en plus te fera progresser plus vite.</p>
    </section>` : ''}

    ${testAFaire ? `
    <section class="carte bandeau">
      <p class="gros">Test de records</p>
      <p class="petit">Pompes, gainage, squats : mesure tes progrès. Environ 5 min.</p>
      <button id="test-go" class="principal moyen">Faire le test</button>
    </section>` : ''}

    <section class="carte">
      <p class="petit">Prochaine séance ${LETTRES[index]} &middot; environ ${dureeEstimee(etapes)} min &middot; ${seance.tours} tours</p>
      <h2>${seance.nom}${recup ? ' <span class="tag">allégée</span>' : ''}</h2>
      ${seance.muscles ? `<p class="petit">Muscles : ${listeMuscles(seance)}</p>` : ''}
      ${r.sansSaut || r.douleurs.length ? `<p class="petit accent">Adaptée : ${[r.sansSaut ? 'sans saut' : '', ...r.douleurs.map(z => DOULEURS[z].nom.toLowerCase())].filter(Boolean).join(', ')}</p>` : ''}
      ${ajust ? `<p class="petit accent">Ajustée selon ton ressenti : ${ajust > 0 ? '+' : ''}${ajust * 10} %</p>` : ''}
      <ul class="liste-exos">
        ${seance.exos.map(e => `<li><span>${EXOS[e.exo].nom}</span><span>${texteQuantite(e)}</span></li>`).join('')}
      </ul>
      <button id="voir-prog" class="lien gauche">Comment est construit le programme</button>
    </section>

    <button id="go" class="principal">${repos ? 'Commencer quand même' : 'Commencer'}</button>

    <section class="carte">
      <h2>Autres séances</h2>
      <div class="bonus">
        ${bonus.map((b, i) => `
          <button class="bonus-btn" data-bonus="${i}">
            <b>${b.nom}</b>
            <span class="petit">${dureeEstimee(etapesSeance(b.seance, b.echauffement, b.calme))} min</span>
          </button>`).join('')}
      </div>
    </section>

    <section class="carte">
      <div class="ligne-stat">
        <span class="petit">Progression du niveau</span>
        <span class="petit">${Math.min(etat.faitesNiveau, SEANCES_POUR_MONTER)} / ${SEANCES_POUR_MONTER} séances</span>
      </div>
      <div class="barre"><div style="width:${pct}%"></div></div>
    </section>
  `;

  document.getElementById('go').onclick = () => lancerSeance({
    type: 'programme', nom: seance.nom, zone: seance.zone, index, seance, echauffement: seance.echauffement, calme: seance.calme,
  });
  app.querySelectorAll('[data-bonus]').forEach(b => {
    b.onclick = () => {
      const d = bonus[Number(b.dataset.bonus)];
      const s = d.type === 'etirements' ? d.seance : personnaliser(d.seance);
      lancerSeance({ ...d, seance: s });
    };
  });
  document.getElementById('reglages').onclick = () => { allerVers('reglages'); ecranReglages(); };
  document.getElementById('voir-prog').onclick = () => { allerVers('programme'); ecranProgramme(); };
  const recupNon = document.getElementById('recup-non');
  if (recupNon) recupNon.onclick = () => { majEtat({ ...etat, recupIgnoree: debutSemaine(new Date()).getTime() }); accueil(); };
  if (testAFaire) document.getElementById('test-go').onclick = () => lancerTest();
  const on = (id, f) => { const el = document.getElementById(id); if (el) el.onclick = f; };
  on('reprendre', () => reprendreSeance(reprise));
  on('abandonner', () => { if (confirm('Abandonner la séance interrompue ? Elle ne sera pas comptée.')) { oublierRun(); accueil(); } });
  on('bilan-ok', () => { majEtat({ ...etat, [bilan.cle]: bilan.val }); accueil(); });
  brancherDefi(accueil);
  if (montee) {
    document.getElementById('monter').onclick = () => { majEtat(changerNiveau(etat, 1)); accueil(); };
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
  const nomSeance = j => {
    if (j.statut === 'fait' && j.nom) return `<span class="petit">${j.nom}</span>`;
    if (j.seance === null || j.statut === 'repos' || j.statut === 'manque') return '';
    return `<span class="petit">Séance ${LETTRES[j.seance]} &middot; ${seanceDe(etat.niveau, j.seance).nom}</span>`;
  };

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
        ? '<p class="petit">Les rappels ne marchent pas sur cet appareil.</p>'
        : refus
          ? '<p class="petit">Les notifications sont bloquées. Autorise-les dans les réglages de Chrome pour ce site.</p>'
          : actives
            ? `<p class="repos-jour">Rappels activés. Notification les jours de séance à ${etat.planning.heure}${reglages().relance ? ', et une relance 3 h après si tu n\'as rien fait' : ''}.</p>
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
      await notifs.activer(etat.planning, reglages().relance);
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
  if (etat.notifsActives && notifs.notifsPossibles()) notifs.majPlanning(etat.planning, reglages().relance).catch(() => {});
}

// ---------- Progres ----------

function graphique(semaines, cle, objectif, unite) {
  const max = Math.max(objectif || 0, ...semaines.map(s => s[cle]), 1);
  const L = 320, H = 120, bas = 100, larg = L / semaines.length;
  const y = v => bas - (v / max) * 88;
  const barres = semaines.map((s, i) => {
    const h = bas - y(s[cle]);
    const x = i * larg + larg * 0.18;
    const der = i === semaines.length - 1;
    return `<rect x="${x}" y="${y(s[cle])}" width="${larg * 0.64}" height="${Math.max(h, s[cle] ? 2 : 0)}" rx="3" class="${der ? 'b-auj' : objectif && s[cle] >= objectif ? 'b-ok' : 'b'}"/>
      ${s[cle] ? `<text x="${x + larg * 0.32}" y="${y(s[cle]) - 4}" class="g-val">${s[cle]}</text>` : ''}`;
  }).join('');
  const ligne = objectif ? `<line x1="0" x2="${L}" y1="${y(objectif)}" y2="${y(objectif)}" class="g-obj"/>` : '';
  const premier = formatDate(semaines[0].debut, { day: 'numeric', month: 'short' });
  return `<svg class="graph" viewBox="0 0 ${L} ${H}" role="img" aria-label="${unite} par semaine">
      ${ligne}${barres}
      <text x="0" y="${H - 4}" class="g-axe">${premier}</text>
      <text x="${L}" y="${H - 4}" class="g-axe" text-anchor="end">cette semaine</text>
    </svg>`;
}

const signe = n => (n > 0 ? `+${n}` : `${n}`);
const nomMois = d => d.toLocaleDateString('fr-FR', { month: 'long' });

function bilanHtml() {
  const b = bilans(etat, new Date());
  const pl = (n, mot) => `${mot}${n > 1 ? 's' : ''}`;
  const col = (titre, x) => `<div class="bilan-col"><p class="petit">${titre}</p><p class="gros">${x.seances}</p><p class="petit">${pl(x.seances, 'séance')}</p><p class="gros">${x.minutes}</p><p class="petit">${pl(x.minutes, 'minute')}</p></div>`;
  const ecart = (a, p) => `<p class="petit">${signe(a.seances - p.seances)} séance${Math.abs(a.seances - p.seances) > 1 ? 's' : ''}, ${signe(a.minutes - p.minutes)} min</p>`;
  return `
    <div class="bilan">${col('Cette semaine', b.semaine.actuel)}${col('Semaine dernière', b.semaine.precedent)}</div>
    ${ecart(b.semaine.actuel, b.semaine.precedent)}
    <div class="bilan">${col(`En ${nomMois(b.mois.actuel.debut)}`, b.mois.actuel)}${col(`En ${nomMois(b.mois.precedent.debut)}`, b.mois.precedent)}</div>
    ${ecart(b.mois.actuel, b.mois.precedent)}`;
}

// Bandeau "bilan" sur l'accueil : semaine passee (une fois par semaine), mois passe (debut de mois).
function bandeauBilan() {
  const maintenant = new Date();
  const s0 = debutSemaine(maintenant).getTime();
  const b = bilans(etat, maintenant);
  const ilYa7 = new Date(maintenant); ilYa7.setDate(maintenant.getDate() - 7);
  const avant = bilans(etat, ilYa7).semaine.precedent;
  const cleMois = `${maintenant.getFullYear()}-${maintenant.getMonth()}`;
  const ilYaUnMois = new Date(maintenant.getFullYear(), maintenant.getMonth() - 1, 15);
  const moisAvant = bilans(etat, ilYaUnMois).mois.precedent;
  if (maintenant.getDate() <= 7 && etat.bilanMoisVu !== cleMois && b.mois.precedent.seances > 0) {
    const m = b.mois.precedent;
    return { cle: 'bilanMoisVu', val: cleMois, html: `<p class="gros">Bilan de ${nomMois(m.debut)}</p>
      <p class="petit">${m.seances} séances, ${m.minutes} minutes${m.finishers ? `, ${m.finishers} finishers` : ''}. ${signe(m.seances - moisAvant.seances)} séances par rapport au mois d'avant.</p>` };
  }
  if (etat.bilanSemaineVu !== s0 && b.semaine.precedent.seances > 0) {
    const w = b.semaine.precedent;
    return { cle: 'bilanSemaineVu', val: s0, html: `<p class="gros">Ta semaine dernière</p>
      <p class="petit">${w.seances} séance${w.seances > 1 ? 's' : ''} sur ${SEANCES_PAR_SEMAINE}, ${w.minutes} minutes. ${signe(w.seances - avant.seances)} par rapport à la semaine d'avant.${w.seances >= SEANCES_PAR_SEMAINE ? ' Semaine parfaite.' : ''}</p>` };
  }
  return null;
}

function defiHtml(complet) {
  const d = etat.defi;
  if (!d) {
    if (!complet) return '';
    return `<p class="petit">Un petit exercice par jour pendant 30 jours, qui monte doucement. Un jour de repos par semaine.</p>
      <div class="segments">${Object.entries(DEFIS).map(([k, x]) => `<button data-defi="${k}">${x.nom}</button>`).join('')}</div>`;
  }
  const info = DEFIS[d.type];
  const jour = jourDefi(d, new Date());
  if (jour > DUREE_DEFI) {
    const reussis = d.faits.length;
    return `<p><b>Défi ${info.nom.toLowerCase()} terminé.</b> ${reussis} jours réussis.</p>
      ${complet ? '<button id="defi-fin" class="principal moyen">Nouveau défi</button>' : ''}`;
  }
  const cible = cibleDefi(d.type, jour);
  const fait = d.faits.includes(jour);
  const cases = Array.from({ length: DUREE_DEFI }, (_, k) => {
    const j = k + 1;
    const c = cibleDefi(d.type, j);
    const cl = d.faits.includes(j) ? 'fait' : c === 0 ? 'repos' : j < jour ? 'manque' : j === jour ? 'auj' : '';
    return `<span class="defi-j ${cl}" title="Jour ${j}">${j}</span>`;
  }).join('');
  return `
    <div class="ligne-stat centre-v">
      <span><b>Défi ${info.nom.toLowerCase()}</b> &middot; jour ${jour} / ${DUREE_DEFI}</span>
      ${cible === 0 ? '<span class="tag">Repos</span>' : fait ? '<span class="tag fait">Fait</span>' : `<button id="defi-fait" class="principal moyen">${cible} ${info.unite} : fait</button>`}
    </div>
    ${complet ? `<div class="defi-grille">${cases}</div><button id="defi-stop" class="lien gauche">Abandonner le défi</button>` : ''}`;
}

function brancherDefi(rafraichir) {
  app.querySelectorAll('[data-defi]').forEach(b => {
    b.onclick = () => { majEtat({ ...etat, defi: { type: b.dataset.defi, debut: new Date().toISOString(), faits: [] } }); rafraichir(); };
  });
  const on = (id, f) => { const el = document.getElementById(id); if (el) el.onclick = f; };
  on('defi-fait', () => { majEtat(validerDefi(etat, new Date())); vibrer(80); rafraichir(); });
  on('defi-stop', () => { if (confirm('Abandonner le défi en cours ?')) { majEtat({ ...etat, defi: null }); rafraichir(); } });
  on('defi-fin', () => { majEtat({ ...etat, defi: null }); rafraichir(); });
}

function objectifsHtml() {
  const liste = etat.objectifs || [];
  return `
    ${liste.length ? liste.map(o => {
      const p = progressionObjectif(o, etat, new Date());
      return `<div class="objectif">
        <div class="ligne-stat centre-v">
          <span><b>${TYPES_OBJECTIF[o.type]} : ${o.cible}</b><br><span class="petit">actuel : ${p.actuel ?? '?'}${p.atteint ? ' &middot; atteint' : ''}</span></span>
          <button class="lien" data-suppr-obj="${o.id}" aria-label="Supprimer">Retirer</button>
        </div>
        <div class="barre"><div style="width:${p.pct}%"></div></div>
      </div>`;
    }).join('') : '<p class="petit">Fixe-toi un but précis, par exemple 20 pompes d\'affilée.</p>'}
    <form id="form-obj" class="form-obj">
      <select name="type">${Object.entries(TYPES_OBJECTIF).map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select>
      <input name="cible" type="number" inputmode="decimal" step="0.5" min="1" placeholder="Objectif" required>
      <button class="principal moyen" type="submit">Ajouter</button>
    </form>
    <p id="obj-msg" class="petit"></p>`;
}

function brancherObjectifs(rafraichir) {
  app.querySelectorAll('[data-suppr-obj]').forEach(b => {
    b.onclick = () => { majEtat(supprimerObjectif(etat, b.dataset.supprObj)); rafraichir(); };
  });
  const f = document.getElementById('form-obj');
  if (!f) return;
  f.onsubmit = ev => {
    ev.preventDefault();
    const d = new FormData(f);
    const type = d.get('type');
    const cible = parseFloat(String(d.get('cible')).replace(',', '.'));
    if (!Number.isFinite(cible) || cible <= 0) return;
    const obj = { type, cible, date: new Date().toISOString() };
    if (type === 'poids') {
      const p = poidsActuel(etat.mesures);
      if (!p) { document.getElementById('obj-msg').textContent = 'Note d\'abord ton poids dans la partie Corps.'; return; }
      obj.depart = p;
    }
    majEtat(ajouterObjectif(etat, obj));
    rafraichir();
  };
}

function calendrierHtml() {
  const sem = calendrier(etat.historique, new Date(), 26);
  const niveau = m => m === 0 ? 0 : m < 15 ? 1 : m < 30 ? 2 : 3;
  const mois = [];
  sem.forEach((w, i) => { if (w[0].date.getDate() <= 7) mois.push([i, formatDate(w[0].date, { month: 'short' })]); });
  const jours = sem.flat().filter(j => !j.futur);
  const actifs = jours.filter(j => j.minutes > 0).length;
  return `
    <div class="calendrier" style="grid-template-columns: repeat(${sem.length}, 1fr)">
      ${sem.map(w => `<div class="cal-col">${w.map(j => `<span class="cal-j n${j.futur ? 'f' : niveau(j.minutes)}" title="${formatDate(j.date)} : ${j.minutes} min"></span>`).join('')}</div>`).join('')}
    </div>
    <div class="cal-mois" style="grid-template-columns: repeat(${sem.length}, 1fr)">
      ${mois.map(([i, m]) => `<span style="grid-column:${i + 1} / span 4">${m}</span>`).join('')}
    </div>
    <div class="ligne-stat">
      <span class="petit">${actifs} jour${actifs > 1 ? 's' : ''} actif${actifs > 1 ? 's' : ''} sur 6 mois</span>
      <span class="cal-legende petit">moins <span class="cal-j n0"></span><span class="cal-j n1"></span><span class="cal-j n2"></span><span class="cal-j n3"></span> plus</span>
    </div>`;
}

function courbe(points, unite) {
  if (points.length < 2) return '';
  const L = 320, H = 110;
  const vals = points.map(p => p.v);
  const min = Math.min(...vals), max = Math.max(...vals);
  const marge = Math.max(1, (max - min) * 0.2);
  const y = v => 12 + (1 - (v - (min - marge)) / (max - min + 2 * marge)) * (H - 34);
  const x = i => 16 + (i / (points.length - 1)) * (L - 32);
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.v).toFixed(1)}`).join(' ');
  return `<svg class="graph" viewBox="0 0 ${L} ${H}" role="img" aria-label="Évolution ${unite}">
    <path d="${d}" class="g-ligne"/>
    ${points.map((p, i) => `<circle cx="${x(i)}" cy="${y(p.v)}" r="4" class="g-point"/>`).join('')}
    <text x="${x(0)}" y="${y(points[0].v) - 9}" class="g-val">${points[0].v}</text>
    <text x="${x(points.length - 1)}" y="${y(points[points.length - 1].v) - 9}" class="g-val">${points[points.length - 1].v}</text>
    <text x="0" y="${H - 4}" class="g-axe">${formatDate(points[0].date, { day: 'numeric', month: 'short' })}</text>
    <text x="${L}" y="${H - 4}" class="g-axe" text-anchor="end">${formatDate(points[points.length - 1].date, { day: 'numeric', month: 'short' })}</text>
  </svg>`;
}

function corpsHtml() {
  const mesures = [...(etat.mesures || [])].sort((a, b) => new Date(a.date) - new Date(b.date));
  const serie = cle => mesures.filter(m => m[cle]).map(m => ({ date: m.date, v: m[cle] }));
  const der = cle => { const x = serie(cle); return x.length ? x[x.length - 1].v : ''; };
  const poids = serie('poids');
  return `
    <form id="form-mesure" class="mesures">
      <label><span class="petit">Poids (kg)</span><input name="poids" type="number" inputmode="decimal" step="0.1" min="20" max="300" placeholder="${der('poids') || '70'}"></label>
      <label><span class="petit">Taille (cm)</span><input name="taille" type="number" inputmode="decimal" step="0.5" min="30" max="250" placeholder="${der('taille') || 'tour'}"></label>
      <label><span class="petit">Bras (cm)</span><input name="bras" type="number" inputmode="decimal" step="0.5" min="10" max="80" placeholder="${der('bras') || 'tour'}"></label>
      <button class="principal moyen" type="submit">Enregistrer</button>
    </form>
    <p id="mesure-msg" class="petit"></p>
    ${poids.length >= 2 ? `<p class="petit">Poids</p>${courbe(poids, 'du poids')}` : ''}
    ${serie('taille').length >= 2 ? `<p class="petit">Tour de taille</p>${courbe(serie('taille'), 'du tour de taille')}` : ''}
    ${serie('bras').length >= 2 ? `<p class="petit">Tour de bras</p>${courbe(serie('bras'), 'du tour de bras')}` : ''}
    ${mesures.length ? `<ul class="liste-exos petit-liste">
      ${[...mesures].reverse().slice(0, 5).map(m => `<li><span>${formatDate(m.date, { day: 'numeric', month: 'short', year: 'numeric' })}</span><span>${[m.poids && `${m.poids} kg`, m.taille && `taille ${m.taille} cm`, m.bras && `bras ${m.bras} cm`].filter(Boolean).join(' &middot; ')}</span></li>`).join('')}
    </ul>` : '<p class="petit">Facultatif. Ton poids sert aussi à mieux estimer les calories.</p>'}`;
}

function progres() {
  const semaines = semainesGraphique(etat.historique, new Date(), 12);
  const records = etat.records || [];
  const best = meilleursRecords(records);
  const dernier = records[records.length - 1];
  const badges = listeBadges(etat);
  const obtenus = badges.filter(b => b.obtenu).length;
  const testAFaire = testDu(etat, new Date());

  const rang = rangDe(xpTotal(etat));

  app.className = 'avec-nav';
  app.innerHTML = `
    <header><h1 class="titre-niveau">Progrès</h1></header>

    <section class="carte rang">
      <div class="ligne-stat centre-v">
        <div><p class="petit">Ton rang</p><p class="rang-nom">${rang.nom}</p></div>
        <span class="gros">${rang.xp.toLocaleString('fr-FR')} XP</span>
      </div>
      <div class="barre"><div style="width:${rang.pct}%"></div></div>
      <p class="petit">${rang.prochain ? `${(rang.max - rang.xp).toLocaleString('fr-FR')} XP avant ${rang.prochain}` : 'Rang maximum atteint.'}</p>
    </section>

    <section class="carte">
      <div class="ligne-stat"><h2>Muscles cette semaine</h2><span class="petit">séries</span></div>
      ${carteMuscles(musclesSemaine(etat.historique, new Date()))}
      <div class="corps-legende petit"><span class="corps-zone i0"><i></i>0</span><span class="corps-zone i1"><i></i>1 à 5</span><span class="corps-zone i2"><i></i>6 à 9</span><span class="corps-zone i3"><i></i>10 et +</span></div>
    </section>

    <section class="carte">
      <h2>Bilans</h2>
      ${bilanHtml()}
    </section>

    <section class="carte">
      <h2>Défi 30 jours</h2>
      ${defiHtml(true)}
    </section>

    <section class="carte">
      <h2>Mes objectifs</h2>
      ${objectifsHtml()}
    </section>

    <section class="carte">
      <h2>Régularité</h2>
      ${calendrierHtml()}
    </section>

    <section class="carte">
      <div class="ligne-stat"><h2>Séances par semaine</h2><span class="petit">objectif ${SEANCES_PAR_SEMAINE}</span></div>
      ${graphique(semaines, 'seances', SEANCES_PAR_SEMAINE, 'Séances')}
    </section>

    <section class="carte">
      <h2>Minutes par semaine</h2>
      ${graphique(semaines, 'minutes', 0, 'Minutes')}
    </section>

    <section class="carte">
      <div class="ligne-stat"><h2>Records</h2>${dernier ? `<span class="petit">dernier test : ${formatDate(dernier.date, { day: 'numeric', month: 'short' })}</span>` : ''}</div>
      ${records.length ? `
      <div class="tuiles">
        <div class="tuile"><span class="gros">${best.pompes}</span><span class="petit">pompes</span></div>
        <div class="tuile"><span class="gros">${best.gainage} s</span><span class="petit">gainage</span></div>
        <div class="tuile"><span class="gros">${best.squats}</span><span class="petit">squats en 1 min</span></div>
      </div>
      ${records.length > 1 ? `<ul class="liste-exos petit-liste">
        ${[...records].reverse().slice(0, 6).map(r => `<li><span>${formatDate(r.date, { day: 'numeric', month: 'short', year: 'numeric' })}</span><span>${r.pompes} pompes &middot; ${r.gainage} s &middot; ${r.squats} squats</span></li>`).join('')}
      </ul>` : ''}` : '<p class="petit">Pas encore de test. Fais-le une fois par mois pour voir tes progrès.</p>'}
      <button id="test-go" class="${testAFaire ? 'principal moyen' : ''}">${testAFaire ? 'Faire le test' : 'Refaire le test maintenant'}</button>
    </section>

    <section class="carte">
      <h2>Corps</h2>
      ${corpsHtml()}
    </section>

    <section class="carte">
      <div class="ligne-stat"><h2>Badges</h2><span class="petit">${obtenus} / ${badges.length}</span></div>
      <div class="badges">
        ${badges.map(b => `
          <div class="badge ${b.obtenu ? 'obtenu' : ''}">
            ${ICONES.badge}
            <b>${b.nom}</b>
            <span class="petit">${b.desc}</span>
          </div>`).join('')}
      </div>
    </section>
  `;
  document.getElementById('test-go').onclick = () => lancerTest();
  brancherDefi(progres);
  brancherObjectifs(progres);
  document.getElementById('form-mesure').onsubmit = ev => {
    ev.preventDefault();
    const f = new FormData(ev.target);
    const num = k => { const v = parseFloat(String(f.get(k)).replace(',', '.')); return Number.isFinite(v) && v > 0 ? v : null; };
    const m = { date: new Date().toISOString(), poids: num('poids'), taille: num('taille'), bras: num('bras') };
    if (!m.poids && !m.taille && !m.bras) {
      document.getElementById('mesure-msg').textContent = 'Remplis au moins une valeur.';
      return;
    }
    majEtat(ajouterMesure(etat, m));
    progres();
  };
}

// ---------- Historique ----------

function historique() {
  const s = statsHistorique(etat.historique, new Date());
  const RESSENTI = { facile: 'Trop facile', bien: 'Bien', dur: 'Trop dur' };
  const poids = poidsActuel(etat.mesures);
  app.className = 'avec-nav';
  app.innerHTML = `
    <header><h1 class="titre-niveau">Historique</h1></header>

    <section class="tuiles tuiles-4">
      <div class="tuile"><span class="gros">${s.total}</span><span class="petit">séances</span></div>
      <div class="tuile"><span class="gros">${formatDuree(s.dureeTotale)}</span><span class="petit">au total</span></div>
      <div class="tuile"><span class="gros">${s.serie}</span><span class="petit">semaine${s.serie > 1 ? 's' : ''} de suite</span></div>
      <div class="tuile"><span class="gros">${etat.historique.reduce((t, h) => t + calories(h, poids), 0).toLocaleString('fr-FR')}</span><span class="petit">kcal environ</span></div>
    </section>

    ${s.semaines.length === 0
      ? '<section class="carte"><p class="vide">Pas encore de séance. La première t\'attend.</p></section>'
      : s.semaines.map(w => {
          const n = w.seances.filter(compte).length;
          const pct = Math.min(100, (n / SEANCES_PAR_SEMAINE) * 100);
          return `
          <section class="carte">
            <div class="ligne-stat">
              <h2 class="h-semaine">Semaine du ${formatDate(w.debut, { day: 'numeric', month: 'short' })}</h2>
              <span class="petit">${n} / ${SEANCES_PAR_SEMAINE}</span>
            </div>
            <div class="barre"><div style="width:${pct}%"></div></div>
            <ul class="histo">
              ${w.seances.map(h => `
                <li>
                  <span class="lettre ${h.type ? 'bonus-l' : ''}">${h.index !== undefined && !h.type ? LETTRES[h.index] : '+'}</span>
                  <span class="histo-info">
                    <b>${nomHisto(h)}</b>
                    <span class="petit">${formatDate(h.date, { weekday: 'long', day: 'numeric', month: 'short' })} &middot; niveau ${h.niveau}${h.ressenti ? ` &middot; ${RESSENTI[h.ressenti]}` : ''}${h.effort ? ` &middot; effort ${h.effort}/10` : ''}</span>
                    ${h.note ? `<span class="note-histo">${echapper(h.note)}</span>` : ''}
                  </span>
                  <span class="petit droite">${formatMinutes(h.duree)}<br>${calories(h, poids)} kcal</span>
                </li>`).join('')}
            </ul>
          </section>`;
        }).join('')}
  `;
}

// ---------- Reglages ----------

function majEtat(nouveau) {
  etat = nouveau;
  sauverEtat();
}

function ecranReglages() {
  afficherNav(false);
  const r = reglages();
  const interrupteur = (cle, nom, desc) => `
    <label class="reglage">
      <span><b>${nom}</b><span class="petit">${desc}</span></span>
      <input type="checkbox" data-reglage="${cle}" ${r[cle] ? 'checked' : ''}>
    </label>`;

  app.className = '';
  app.innerHTML = `
    <header class="ligne-stat">
      <h1 class="titre-niveau">Réglages</h1>
      <button id="retour" class="lien">Retour</button>
    </header>

    <section class="carte">
      <h2>Le programme</h2>
      <p class="petit">Comment les séances sont construites, et pourquoi.</p>
      <div class="rangee">
        <button id="voir-programme">Le programme</button>
        <button id="voir-fiches">Fiches exercices</button>
      </div>
      <button id="voir-aide" class="lien gauche">Comment ça marche</button>
    </section>

    <section class="carte">
      <h2>Apparence</h2>
      <div class="segments">
        ${[['sombre', 'Sombre'], ['clair', 'Clair'], ['auto', 'Auto']].map(([v, n]) => `<button data-theme-choix="${v}" class="${r.theme === v ? 'actif' : ''}">${n}</button>`).join('')}
      </div>
      <div class="pastilles">
        ${Object.entries(COULEURS).map(([nom, c]) => `<button data-couleur-choix="${nom}" class="${r.couleur === nom ? 'actif' : ''}" style="background:${c}" aria-label="${nom}"></button>`).join('')}
      </div>
    </section>

    <section class="carte">
      <h2>Pendant la séance</h2>
      ${interrupteur('voix', 'Voix', voix.voixPossible() ? 'Annonce les exercices et compte 3, 2, 1.' : 'Pas disponible sur cet appareil.')}
      ${interrupteur('bips', 'Bips', 'Petits sons aux changements.')}
      ${interrupteur('hydratation', 'Hydratation', 'Rappel de boire pendant le repos entre deux tours.')}
      ${interrupteur('tempo', 'Tempo guidé', 'Un bip pour descendre (2 s), un bip pour monter (1 s), sur les exercices aux répétitions.')}
      ${interrupteur('pauseAuto', 'Pause automatique', 'Met la séance en pause si tu quittes l\'appli (appel, message).')}
      <button id="essai-voix">Essayer la voix</button>
    </section>

    <section class="carte">
      <h2>Adapter les séances</h2>
      ${interrupteur('sansSaut', 'Sans saut', 'Pour un appartement ou le soir : les exercices sautés sont remplacés.')}
      <p class="petit">Zones sensibles : les exercices à risque pour ces zones sont remplacés automatiquement.</p>
      <div class="segments">
        ${Object.entries(DOULEURS).map(([k, z]) => `<button data-douleur="${k}" class="${r.douleurs.includes(k) ? 'actif' : ''}">${z.nom}</button>`).join('')}
      </div>
      <p class="petit">En cas de douleur qui dure, consulte un médecin ou un kiné.</p>
    </section>

    <section class="carte">
      <h2>Rappels</h2>
      ${interrupteur('relance', 'Relance', 'Deuxième notif 3 h après si tu n\'as rien fait.')}
    </section>

    <section class="carte">
      <h2>Niveau</h2>
      <p class="petit">Niveau ${etat.niveau} &middot; ${NIVEAUX[etat.niveau - 1].nom}${etat.ajust ? ` &middot; ajusté ${etat.ajust > 0 ? '+' : ''}${etat.ajust * 10} %` : ''}</p>
      <div class="rangee">
        <button id="niveaux">Changer de niveau</button>
        <button id="refaire-placement">Test de niveau</button>
      </div>
      ${etat.ajust ? '<button id="raz-ajust" class="lien gauche">Annuler l\'ajustement</button>' : ''}
      ${Object.keys(etat.bonusExo || {}).length ? `<p class="petit">Progression par exercice : ${Object.entries(etat.bonusExo).map(([x, n]) => `${EXOS[x].nom} ${n > 0 ? '+' : ''}${n}`).join(', ')}</p>
      <button id="raz-bonus" class="lien gauche">Remettre à zéro</button>` : ''}
    </section>

    <section class="carte">
      <h2>Exercices remplacés</h2>
      ${Object.keys(etat.remplacements || {}).length ? `
      <ul class="liste-exos remplacements">
        ${Object.entries(etat.remplacements).map(([a, b]) => `<li><span>${EXOS[a].nom} &rarr; <b>${EXOS[b].nom}</b></span><button class="lien" data-annuler-rempl="${a}">Annuler</button></li>`).join('')}
      </ul>` : '<p class="petit">Aucun. Pendant une séance, le bouton Changer permet de remplacer un exercice.</p>'}
    </section>

    <section class="carte">
      <h2>Sauvegarde</h2>
      <p class="petit">Garde une copie de ton historique, de tes records et de tes réglages. Utile si tu changes de téléphone.</p>
      <div class="rangee">
        <button id="exporter">Sauvegarder</button>
        <button id="importer">Restaurer</button>
      </div>
      <input id="fichier" type="file" accept="application/json,.json" hidden>
      <p id="sauv-msg" class="petit"></p>
    </section>
  `;

  document.getElementById('retour').onclick = () => history.back();
  document.getElementById('voir-programme').onclick = () => { allerVers('programme'); ecranProgramme(); };
  document.getElementById('voir-fiches').onclick = () => { allerVers('fiches'); ecranFiches(); };
  document.getElementById('voir-aide').onclick = () => { allerVers('aide'); ecranBienvenue(true); };
  document.getElementById('refaire-placement').onclick = () => lancerTest('placement');
  const razBonus = document.getElementById('raz-bonus');
  if (razBonus) razBonus.onclick = () => { majEtat({ ...etat, bonusExo: {} }); ecranReglages(); };
  app.querySelectorAll('[data-douleur]').forEach(b => {
    b.onclick = () => {
      const d = reglages().douleurs;
      const z = b.dataset.douleur;
      majEtat({ ...etat, reglages: { ...reglages(), douleurs: d.includes(z) ? d.filter(x => x !== z) : [...d, z] } });
      ecranReglages();
    };
  });
  app.querySelectorAll('[data-reglage]').forEach(c => {
    c.onchange = () => {
      majEtat({ ...etat, reglages: { ...reglages(), [c.dataset.reglage]: c.checked } });
      if (c.dataset.reglage === 'relance') synchroniserNotifs();
    };
  });
  app.querySelectorAll('[data-theme-choix]').forEach(b => {
    b.onclick = () => { majEtat({ ...etat, reglages: { ...reglages(), theme: b.dataset.themeChoix } }); appliquerTheme(); ecranReglages(); };
  });
  app.querySelectorAll('[data-couleur-choix]').forEach(b => {
    b.onclick = () => { majEtat({ ...etat, reglages: { ...reglages(), couleur: b.dataset.couleurChoix } }); appliquerTheme(); ecranReglages(); };
  });
  app.querySelectorAll('[data-annuler-rempl]').forEach(b => {
    b.onclick = () => {
      const r = { ...etat.remplacements };
      delete r[b.dataset.annulerRempl];
      majEtat({ ...etat, remplacements: r });
      ecranReglages();
    };
  });
  document.getElementById('essai-voix').onclick = () => voix.parler('Pompes. 12 répétitions. Allez !');
  document.getElementById('niveaux').onclick = () => { allerVers('niveaux'); choixNiveau(); };
  const raz = document.getElementById('raz-ajust');
  if (raz) raz.onclick = () => { majEtat({ ...etat, ajust: 0 }); ecranReglages(); };

  const msg = t => { document.getElementById('sauv-msg').textContent = t; };
  document.getElementById('exporter').onclick = async () => {
    const nom = `fithess-${new Date().toISOString().slice(0, 10)}.json`;
    const fichier = new File([exporter(etat)], nom, { type: 'application/json' });
    try {
      if (navigator.canShare?.({ files: [fichier] })) {
        await navigator.share({ files: [fichier], title: 'Sauvegarde Fithess' });
        msg('Sauvegarde partagée.');
        return;
      }
    } catch (e) { if (e.name === 'AbortError') return; }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(fichier);
    a.download = nom;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    msg(`Fichier ${nom} téléchargé.`);
  };
  const input = document.getElementById('fichier');
  document.getElementById('importer').onclick = () => input.click();
  input.onchange = async () => {
    const f = input.files[0];
    if (!f) return;
    try {
      const nouveau = importer(await f.text());
      const n = nouveau.historique.length;
      if (!confirm(`Remplacer tes données actuelles par cette sauvegarde (${n} séance${n > 1 ? 's' : ''}) ?`)) return;
      majEtat({ ...nouveau, notifsActives: etat.notifsActives });
      appliquerTheme();
      msg('Sauvegarde restaurée.');
      synchroniserNotifs();
    } catch (e) {
      msg(e instanceof SyntaxError ? 'Ce fichier n\'est pas une sauvegarde valide.' : e.message);
    }
    input.value = '';
  };
}

// ---------- Le programme (explications) ----------

function ecranFiches() {
  afficherNav(false);
  const ids = Object.keys(FICHES);
  app.className = '';
  app.innerHTML = `
    <header class="ligne-stat centre-v">
      <h1 class="titre-niveau">Exercices</h1>
      <button id="retour" class="lien">Retour</button>
    </header>
    <div class="choix-exos">
      ${ids.map(id => `
        <button class="choix-exo" data-fiche="${id}">
          <span class="vignette">${figure(id)}</span>
          <span><b>${EXOS[id].nom}</b><span class="petit">${(EXOS[id].muscles || []).map(m => NOMS_MUSCLES[m]).join(', ')}</span></span>
        </button>`).join('')}
    </div>`;
  document.getElementById('retour').onclick = () => history.back();
  app.querySelectorAll('[data-fiche]').forEach(b => {
    b.onclick = () => { allerVers('fiche'); afficherFiche(b.dataset.fiche); };
  });
}

function ecranProgramme() {
  afficherNav(false);
  const niveau = NIVEAUX[etat.niveau - 1];
  const parMuscle = MUSCLES.map(m => [m, niveau.seances.filter(s => s.muscles.includes(m)).map(s => LETTRES[niveau.seances.indexOf(s)])]);
  app.className = '';
  app.innerHTML = `
    <header class="ligne-stat centre-v">
      <h1 class="titre-niveau">Le programme</h1>
      <button id="retour" class="lien">Retour</button>
    </header>

    <section class="carte">
      <h2>Le principe</h2>
      <p>4 séances par semaine, en alternant haut et bas du corps. Chaque séance est différente, et chaque muscle travaille 2 fois par semaine, comme le recommandent l'OMS et l'ACSM.</p>
      <ul class="principes">
        <li><b>Chaque muscle 2 fois par semaine.</b> C'est le minimum conseillé par l'OMS et l'ACSM, et ça fait plus progresser qu'une seule fois.</li>
        <li><b>Jamais deux fois de suite les mêmes muscles.</b> Haut, bas, haut, bas : chaque zone a au moins 48 h pour récupérer.</li>
        <li><b>Équilibre pousser / tirer.</b> Autant de travail pour le dos que pour les pectoraux, pour protéger les épaules et la posture.</li>
        <li><b>Volume suffisant.</b> Environ 10 séries par semaine pour les grands muscles, plus aux niveaux avancés.</li>
        <li><b>Effort juste.</b> Pas besoin d'aller jusqu'à l'échec : arrête-toi 2 à 3 répétitions avant. Si c'est trop facile ou trop dur, dis-le en fin de séance, le volume s'ajuste.</li>
        <li><b>Repos.</b> ${niveau.seances[0].reposExo} s entre les exercices, ${niveau.seances[0].reposTour} s entre les tours.</li>
        <li><b>Surcharge progressive.</b> 6 niveaux : plus de tours, de répétitions, des variantes plus dures.</li>
        <li><b>Semaine de récup.</b> Toutes les ${CYCLE_RECUP} semaines d'entraînement, une semaine plus légère.</li>
        <li><b>Échauffement ciblé et tempo contrôlé</b> (descente en 2 s).</li>
      </ul>
    </section>

    ${niveau.seances.map((s, k) => `
    <section class="carte">
      <div class="ligne-stat centre-v"><h2>${LETTRES[k]}. ${s.nom}</h2><span class="petit">${s.tours} tours</span></div>
      <p class="petit">Muscles : ${listeMuscles(s)}</p>
      <ul class="liste-exos">
        ${s.exos.map(e => `<li><span>${EXOS[e.exo].nom}</span><span>${texteQuantite(e)}</span></li>`).join('')}
      </ul>
    </section>`).join('')}

    <section class="carte">
      <h2>Tous les muscles, chaque semaine</h2>
      <ul class="couverture">
        ${parMuscle.map(([m, l]) => `<li><span>${NOMS_MUSCLES[m]}</span><span class="tag fait">${l.join(' ')}</span></li>`).join('')}
      </ul>
    </section>

    <section class="carte">
      <h2>Sources</h2>
      <ul class="sources">
        <li><a href="https://www.ncbi.nlm.nih.gov/books/NBK566048/" target="_blank" rel="noopener">OMS (2020). Lignes directrices sur l'activité physique</a> : renforcement de tous les grands muscles au moins 2 jours par semaine.</li>
        <li><a href="https://acsm.org/resistance-training-guidelines-update-2026/" target="_blank" rel="noopener">ACSM (2026). Recommandations sur l'entraînement en résistance</a> : chaque muscle au moins 2 fois par semaine, effort proche de l'échec sans y aller.</li>
        <li><a href="https://pubmed.ncbi.nlm.nih.gov/27102172/" target="_blank" rel="noopener">Schoenfeld et al. (2016), Sports Medicine</a> : 2 fois par semaine fait plus progresser qu'une.</li>
        <li><a href="https://pubmed.ncbi.nlm.nih.gov/39205815/" target="_blank" rel="noopener">Singer et al. (2024), Frontiers</a> : un repos de plus de 60 s entre les séries aide un peu la prise de muscle.</li>
        <li><a href="https://pubmed.ncbi.nlm.nih.gov/36334240/" target="_blank" rel="noopener">Refalo et al. (2023), Sports Medicine</a> : aller jusqu'à l'échec n'est pas nécessaire.</li>
        <li><a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC10511399/" target="_blank" rel="noopener">Bell et al. (2023), Sports Medicine Open</a> : consensus de coachs sur la semaine allégée.</li>
        <li><a href="https://pubmed.ncbi.nlm.nih.gov/24983847/" target="_blank" rel="noopener">Calatayud et al. (2015)</a> et <a href="https://pubmed.ncbi.nlm.nih.gov/29541130/" target="_blank" rel="noopener">Kikuchi et al. (2017)</a> : à effort égal, les pompes font progresser la force comme le développé couché.</li>
      </ul>
    </section>

    <section class="carte">
      <h2>Matériel</h2>
      <p class="petit">Une chaise stable, une serviette et une porte qui ferme bien (pour le rowing : la porte doit s'ouvrir de l'autre côté). Rien d'autre.</p>
    </section>

    <section class="carte avertissement">
      <h2>Santé</h2>
      <p class="petit">Cette appli ne remplace pas un avis médical. En cas de douleur, de problème de santé, de blessure ou de grossesse, demande l'avis d'un médecin avant de commencer. Arrête un exercice s'il fait mal (une gêne musculaire, c'est normal ; une douleur dans une articulation, non) et utilise le bouton Changer.</p>
    </section>
  `;
  document.getElementById('retour').onclick = () => history.back();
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
    <p class="petit">Changer de niveau remet le compteur du niveau et l'ajustement à zéro.</p>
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
      if (n !== etat.niveau) majEtat(changerNiveau(etat, n - etat.niveau));
      history.back();
    };
  });
}

// ---------- Seance guidee ----------

// def : { type, nom, seance, echauffement, calme, index? }
function lancerSeance(def) {
  initAudio();
  garderEcran();
  afficherNav(false);
  const corps = etapesSeance(def.seance, def.echauffement, def.calme);
  const etapes = [{ type: 'pret', duree: PRET_SEC, exo: corps[0].exo }, ...corps];
  run = { def, etapes, i: 0, debut: Date.now(), fin: 0, restant: 0, pause: false, dernierBip: null, timer: null, series: [], faites: null };
  allerVers('seance');
  demarrerEtape();
  run.timer = setInterval(tic, 200);
}

// ---------- Reprise apres coupure ----------

const CLE_RUN = 'sport-maison-run';

function sauverRun() {
  if (!run) return;
  try {
    localStorage.setItem(CLE_RUN, JSON.stringify({
      def: run.def, etapes: run.etapes, i: run.i, series: run.series, ecoule: Date.now() - run.debut, maj: Date.now(),
    }));
  } catch { /* plein */ }
}

function oublierRun() {
  try { localStorage.removeItem(CLE_RUN); } catch { /* rien */ }
}

function runSauvegarde() {
  try {
    const r = JSON.parse(localStorage.getItem(CLE_RUN));
    return repriseValide(r, new Date()) ? r : null;
  } catch { return null; }
}

function reprendreSeance(r) {
  initAudio();
  garderEcran();
  afficherNav(false);
  // On reprend au debut de l'etape en cours (ou au repos qui la precede).
  run = { def: r.def, etapes: r.etapes, i: r.i, debut: Date.now() - r.ecoule, fin: 0, restant: 0, pause: false, dernierBip: null, timer: null, series: r.series || [], faites: null };
  allerVers('seance');
  demarrerEtape();
  run.timer = setInterval(tic, 200);
}

function arreterSeance() {
  if (!run) return;
  clearInterval(run.timer);
  arreterTempo();
  run = null;
  oublierRun();
  voix.taire();
  libererEcran();
}

// ---------- Tempo guide : 2 s de descente, 1 s de montee ----------

let tempoTimer = null;
function arreterTempo() {
  clearInterval(tempoTimer);
  tempoTimer = null;
}
function demarrerTempo() {
  arreterTempo();
  let t = 0;
  const marquer = phase => {
    const el = document.getElementById('tempo');
    if (el) { el.textContent = phase === 'bas' ? 'Descends...' : 'Monte !'; el.className = 'tempo ' + phase; }
  };
  const cycle = () => {
    if (!run || run.pause) return;
    if (t % 3 === 0) { bip(440, 0.12); marquer('bas'); }
    if (t % 3 === 2) { bip(880, 0.12); marquer('haut'); }
    t++;
  };
  cycle();
  tempoTimer = setInterval(cycle, 1000);
}

function annonce(e) {
  const nom = e.exo ? EXOS[e.exo].nom : '';
  if (e.type === 'pret') return `Prêt ? Premier exercice : ${nom}. Garde deux ou trois répétitions en réserve.`;
  if (e.type === 'repos') return `Repos. ${e.entreTours && reglages().hydratation ? 'Bois un peu d\'eau. ' : ''}Ensuite, ${EXOS[e.suivant].nom}.`;
  if (e.duree) return `${nom}. ${e.duree} secondes.`;
  return `${nom}. ${e.reps} répétitions${EXOS[e.exo].cote ? ' par côté' : ''}.`;
}

function demarrerEtape() {
  const e = run.etapes[run.i];
  run.fin = e.duree ? Date.now() + e.duree * 1000 : 0;
  run.dernierBip = null;
  run.ditDix = false;
  run.faites = e.reps ?? null;
  arreterTempo();
  dire(annonce(e));
  afficherEtape();
  sauverRun();
  if (e.type === 'exo' && e.reps && reglages().tempo) setTimeout(() => { if (run && run.etapes[run.i] === e) demarrerTempo(); }, 1500);
}

// "Fait" sur un exo aux repetitions : on garde le nombre vraiment fait.
function validerSerie() {
  const e = run.etapes[run.i];
  if (e.type === 'exo' && e.reps) run.series.push({ exo: e.exo, cible: e.reps, faites: run.faites ?? e.reps });
  etapeSuivante();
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
  if (reste === 10 && e.duree >= 30 && !run.ditDix && e.type !== 'repos') {
    run.ditDix = true;
    dire('Encore 10 secondes.');
  }
  if (reste <= 3 && run.dernierBip !== reste) {
    run.dernierBip = reste;
    if (reglages().voix && voix.voixPossible()) dire(String(reste));
    else bip(660, 0.1);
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

  let titre, consigne, centre, dessin = '';
  if (e.type === 'repos') {
    titre = 'Repos';
    consigne = '';
    centre = `<div id="chrono" class="minuteur">${e.duree}</div>
      ${e.entreTours && reglages().hydratation ? '<p class="eau">Bois une gorgée d\'eau.</p>' : ''}
      <p class="suivant">Ensuite : <b>${EXOS[e.suivant].nom}</b></p>`;
    dessin = `<div class="dessin petit-dessin">${figure(e.suivant)}</div>`;
  } else if (e.type === 'pret') {
    titre = 'On commence';
    consigne = `Premier exercice : ${infoExo.nom}. À chaque série, arrête-toi 2 à 3 répétitions avant de ne plus pouvoir.`;
    centre = `<div id="chrono" class="minuteur">${e.duree}</div>`;
    dessin = `<div class="dessin petit-dessin">${figure(e.exo)}</div>`;
  } else {
    titre = infoExo.nom;
    consigne = infoExo.consigne;
    dessin = `<div class="dessin">${figure(e.exo)}</div>`;
    centre = e.duree
      ? `<div id="chrono" class="minuteur">${e.duree}</div>`
      : `<div class="reps">${e.reps}<small>${infoExo.cote ? 'par côté' : 'répétitions'}</small></div>
         ${e.type === 'exo' ? `<div class="faites"><span class="petit">J'en ai fait</span>
           <button id="f-moins" class="rond petit-rond" aria-label="Une de moins">-</button>
           <b id="nb-faites">${run.faites ?? e.reps}</b>
           <button id="f-plus" class="rond petit-rond" aria-label="Une de plus">+</button></div>` : ''}
         ${e.type === 'exo' && reglages().tempo ? '<p id="tempo" class="tempo">Tempo : 2 s en bas, 1 s en haut</p>' : ''}`;
  }
  const sousTitre = e.type === 'exo' ? `Tour ${e.tour} / ${e.toursTotal}` : run.def.type !== 'programme' ? run.def.nom : '';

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
      ${dessin}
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
        ${e.type === 'repos' ? '<button id="plus15">+15 s</button>' : ''}
        ${e.exo && e.type !== 'repos' && e.type !== 'pret' && alternatives(e.exo).length ? '<button id="changer">Changer</button>' : ''}
        ${e.exo && e.type === 'exo' && FICHES[e.exo] ? '<button id="technique">Technique</button>' : ''}
        <button id="passer">Passer</button>
      </div>
    </div>
  `;

  const plus15 = document.getElementById('plus15');
  if (plus15) plus15.onclick = () => {
    if (run.pause) run.restant += 15000; else run.fin += 15000;
    e.duree += 15;
    const el = document.getElementById('chrono');
    if (el) el.textContent = Math.ceil((run.pause ? run.restant : run.fin - Date.now()) / 1000);
    run.dernierBip = null;
  };
  const changer = document.getElementById('changer');
  if (changer) changer.onclick = choisirRemplacant;
  const technique = document.getElementById('technique');
  if (technique) technique.onclick = () => afficherFiche(e.exo, true);
  const fm = document.getElementById('f-moins'), fp = document.getElementById('f-plus');
  const majFaites = d => { run.faites = Math.max(0, (run.faites ?? e.reps) + d); document.getElementById('nb-faites').textContent = run.faites; };
  if (fm) fm.onclick = () => majFaites(-1);
  if (fp) fp.onclick = () => majFaites(1);

  if (e.duree) {
    document.getElementById('pause').onclick = basculerPause;
    if (run.pause) document.getElementById('chrono').textContent = Math.ceil(run.restant / 1000);
  } else {
    document.getElementById('fait').onclick = validerSerie;
  }
  document.getElementById('passer').onclick = etapeSuivante;
  document.getElementById('quitter').onclick = () => history.back();
}

// Fiche technique d'un exercice. pendantSeance : met la seance en pause et y revient.
function afficherFiche(exo, pendantSeance = false) {
  const info = EXOS[exo];
  const fiche = FICHES[exo];
  let etaitEnPause = false;
  if (pendantSeance && run) {
    const e = run.etapes[run.i];
    etaitEnPause = run.pause;
    if (!run.pause && e.duree) run.restant = Math.max(0, run.fin - Date.now());
    run.pause = true;
    arreterTempo();
    voix.taire();
  } else {
    afficherNav(false);
  }
  app.className = pendantSeance ? 'seance' : '';
  app.innerHTML = `
    <header class="ligne-stat centre-v">
      <h1 class="titre-niveau">${info.nom}</h1>
      <button id="retour-fiche" class="lien">${pendantSeance ? 'Revenir' : 'Retour'}</button>
    </header>
    <div class="dessin centre-bloc">${figure(exo)}</div>
    <section class="carte">
      <h2>Comment faire</h2>
      <p>${info.consigne}</p>
      ${info.muscles ? `<p class="petit">Muscles : ${info.muscles.map(m => NOMS_MUSCLES[m]).join(', ')}</p>` : ''}
    </section>
    ${fiche ? `
    <section class="carte">
      <h2>Erreurs à éviter</h2>
      <ul class="principes">${fiche.erreurs.map(x => `<li>${x}</li>`).join('')}</ul>
    </section>
    <section class="carte bandeau">
      <h2>Astuce</h2>
      <p>${fiche.astuce}</p>
    </section>` : ''}
    <p class="petit">Une gêne dans le muscle, c'est normal. Une douleur dans une articulation, non : arrête et utilise Changer.</p>
  `;
  document.getElementById('retour-fiche').onclick = () => {
    if (pendantSeance && run) {
      const e = run.etapes[run.i];
      run.pause = etaitEnPause;
      if (!run.pause && e.duree) run.fin = Date.now() + run.restant;
      afficherEtape();
      if (!run.pause && e.type === 'exo' && e.reps && reglages().tempo) demarrerTempo();
    } else {
      history.back();
    }
  };
}

// Remplacer l'exercice en cours (pour aujourd'hui ou pour toujours).
function choisirRemplacant() {
  const e = run.etapes[run.i];
  const etaitEnPause = run.pause;
  if (!run.pause && e.duree) { run.restant = Math.max(0, run.fin - Date.now()); }
  run.pause = true;
  voix.taire();
  const options = alternatives(e.exo);
  let toujours = false;

  app.className = 'seance';
  app.innerHTML = `
    <div class="seance-haut">
      <div class="ligne-stat centre-v">
        <h1 class="titre-niveau">Remplacer</h1>
        <button id="annuler" class="lien">Annuler</button>
      </div>
      <p class="petit">${EXOS[e.exo].nom} : choisis un exercice qui travaille la même zone.</p>
    </div>
    <div class="choix-exos">
      ${options.map(id => `
        <button class="choix-exo" data-exo="${id}">
          <span class="vignette">${figure(id)}</span>
          <span><b>${EXOS[id].nom}</b><span class="petit">${texteQuantite(remplacer(e, id, estTemps))}</span></span>
        </button>`).join('')}
    </div>
    ${e.type === 'exo' ? `
    <label class="reglage">
      <span><b>Toujours remplacer</b><span class="petit">Dans toutes les prochaines séances aussi.</span></span>
      <input type="checkbox" id="toujours">
    </label>` : ''}
  `;
  const caseToujours = document.getElementById('toujours');
  if (caseToujours) caseToujours.onchange = ev => { toujours = ev.target.checked; };
  document.getElementById('annuler').onclick = () => {
    run.pause = etaitEnPause;
    if (!run.pause && e.duree) run.fin = Date.now() + run.restant;
    afficherEtape();
  };
  app.querySelectorAll('[data-exo]').forEach(b => {
    b.onclick = () => {
      const nouveau = b.dataset.exo;
      const ancien = e.exo;
      const origine = e.origine || Object.keys(etat.remplacements || {}).find(k => etat.remplacements[k] === ancien) || ancien;
      for (let k = run.i; k < run.etapes.length; k++) {
        const x = run.etapes[k];
        if (x.exo === ancien) run.etapes[k] = { ...remplacer(x, nouveau, estTemps), origine };
        if (x.suivant === ancien) run.etapes[k] = { ...x, suivant: nouveau };
      }
      if (toujours) majEtat({ ...etat, remplacements: { ...(etat.remplacements || {}), [origine]: nouveau } });
      run.pause = false;
      demarrerEtape();
    };
  });
}

function basculerPause() {
  if (run.pause) {
    run.fin = Date.now() + run.restant;
    run.pause = false;
  } else {
    run.restant = Math.max(0, run.fin - Date.now());
    run.pause = true;
    voix.taire();
  }
  afficherEtape();
  sauverRun();
}

function terminerSeance() {
  const duree = Math.round((Date.now() - run.debut) / 1000);
  const def = run.def;
  const series = run.series;
  const exosFaits = run.etapes.slice(0, run.i).filter(e => e.type === 'exo').map(e => e.exo);
  arreterSeance();
  const avant = etat;
  let e = def.type === 'programme'
    ? finirSeance(etat, new Date(), duree)
    : enregistrerBonus(etat, def, new Date(), duree);
  // Muscles travailles (une serie par exo fait) et progression par exercice.
  const h = [...e.historique];
  h[h.length - 1] = { ...h[h.length - 1], muscles: compterMuscles(exosFaits, id => EXOS[id].muscles || []) };
  e = { ...e, historique: h };
  if (series.length) e = { ...e, bonusExo: progressionExos(e.bonusExo, series) };
  majEtat(e);
  if (compte({ type: def.type }) && etat.notifsActives && notifs.notifsPossibles()) notifs.signalerSeanceFaite().catch(() => {});
  const gagnes = nouveauxBadges(avant, etat);
  bip(1040, 0.2); setTimeout(() => bip(1320, 0.4), 220);
  vibrer([200, 100, 200, 100, 400]);
  dire(gagnes.length ? `Bravo, séance terminée. Nouveau badge : ${gagnes[0].nom}.` : 'Bravo, séance terminée.');
  afficherFin({ def, duree, gagnes, rangAvant: rangDe(xpTotal(avant)).nom, finisher: null });
}

let finisherTimer = null;

function afficherFin(ctx) {
  const { def, duree, gagnes } = ctx;
  const sem = statsSemaine(etat.historique, new Date());
  const demanderRessenti = compte({ type: def.type });
  const derniere = etat.historique[etat.historique.length - 1];
  const rangApres = rangDe(xpTotal(etat));
  const fin = def.type === 'programme' && def.zone ? finisherDe(def.zone, etat.niveau) : null;
  const record = fin ? meilleurFinisher(etat.historique.slice(0, -1), fin.exo) : 0;

  app.className = 'seance';
  app.innerHTML = `
    <div></div>
    <div class="seance-centre">
      <span class="etiquette">Terminé</span>
      <h1 class="nom-exo">Bravo</h1>
      <p class="consigne">${def.nom} &middot; ${formatMinutes(duree)}</p>
      <div class="gains">
        <span><b>+${xpSeance(derniere)}</b> XP</span>
        <span><b>${calories(derniere, poidsActuel(etat.mesures))}</b> kcal environ</span>
      </div>
      ${rangApres.nom !== ctx.rangAvant ? `<p class="consigne accent">Nouveau rang : ${rangApres.nom}</p>` : ''}
      ${def.type !== 'etirements' ? `<p class="consigne">Cette semaine : ${sem.faites} / ${SEANCES_PAR_SEMAINE}</p>` : ''}
      ${peutMonter(etat) && def.type === 'programme' ? '<p class="consigne accent">Niveau terminé. Tu peux passer au suivant.</p>' : ''}
      ${gagnes.map(b => `<div class="badge obtenu nouveau">${ICONES.badge}<b>Nouveau badge : ${b.nom}</b><span class="petit">${b.desc}</span></div>`).join('')}
      ${fin && !ctx.finisher ? `
      <div class="carte finisher">
        <div class="ligne-stat centre-v">
          <span><b>Finisher : ${EXOS[fin.exo].nom}</b><br><span class="petit">1 minute à fond, en option${record ? ` &middot; record ${record}` : ''}</span></span>
          <button id="finisher-go" class="principal moyen">Go</button>
        </div>
      </div>` : ''}
      ${ctx.finisher ? `<p class="consigne ${ctx.finisher.record ? 'accent' : ''}">Finisher : ${ctx.finisher.score} ${EXOS[ctx.finisher.exo].nom.toLowerCase()}${ctx.finisher.record ? ', nouveau record' : ''}</p>` : ''}
    </div>
    ${demanderRessenti ? `
    <div class="seance-bas">
      <p class="petit centre">Effort ressenti (1 = facile, 10 = à fond)</p>
      <div class="effort">
        ${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => `<button data-effort="${n}" class="${ctx.effort === n ? 'actif' : ''}">${n}</button>`).join('')}
      </div>
      <textarea id="note" class="note" rows="2" maxlength="300" placeholder="Une note sur ta séance ? (facultatif)">${ctx.note || ''}</textarea>
      <p class="petit centre">Et pour la prochaine fois ?</p>
      <div class="rangee">
        <button data-ressenti="facile">Trop facile</button>
        <button data-ressenti="bien" class="principal moyen">Bien</button>
        <button data-ressenti="dur">Trop dur</button>
      </div>
    </div>` : `<div class="seance-bas">
      <textarea id="note" class="note" rows="2" maxlength="300" placeholder="Une note ? (facultatif)">${ctx.note || ''}</textarea>
      <button id="fini" class="principal">Retour à l'accueil</button>
    </div>`}
  `;
  const noteEl = document.getElementById('note');
  if (noteEl) noteEl.oninput = () => { ctx.note = noteEl.value; };
  // Enregistre la note sur la derniere seance de l'historique.
  const avecNote = e => {
    const note = (ctx.note || '').trim();
    if (!note) return e;
    const h = [...e.historique];
    h[h.length - 1] = { ...h[h.length - 1], note };
    return { ...e, historique: h };
  };
  const quitter = () => { onglet = 'accueil'; history.back(); };
  app.querySelectorAll('[data-effort]').forEach(b => {
    b.onclick = () => {
      ctx.effort = Number(b.dataset.effort);
      app.querySelectorAll('[data-effort]').forEach(x => x.classList.toggle('actif', x === b));
    };
  });
  app.querySelectorAll('[data-ressenti]').forEach(b => {
    b.onclick = () => {
      let e = donnerRessenti(etat, b.dataset.ressenti);
      if (ctx.effort) e = donnerEffort(e, ctx.effort);
      majEtat(avecNote(e));
      quitter();
    };
  });
  const fini = document.getElementById('fini');
  if (fini) fini.onclick = () => { majEtat(avecNote(etat)); quitter(); };
  const go = document.getElementById('finisher-go');
  if (go) go.onclick = () => lancerFinisher(ctx, fin, record);
}

// Finisher : 1 minute, puis on saisit le nombre de repetitions.
function lancerFinisher(ctx, fin, record) {
  initAudio();
  garderEcran();
  let compte = 0;
  const ecran = (centre, bas) => {
    app.className = 'seance';
    app.innerHTML = `
      <div class="seance-haut"><div class="ligne-stat"><span class="etiquette">Finisher</span><span class="petit">${record ? `record : ${record}` : ''}</span></div></div>
      <div class="seance-centre">
        <div class="dessin">${figure(fin.exo)}</div>
        <h1 class="nom-exo">${EXOS[fin.exo].nom}</h1>
        <p class="consigne">${fin.consigne}</p>
        ${centre}
      </div>
      <div class="seance-bas">${bas}</div>`;
  };
  const saisie = () => {
    ecran(`<div class="compteur">
        <button id="f-moins" class="rond" aria-label="Moins">-</button>
        <div class="reps">${compte}<small>répétitions</small></div>
        <button id="f-plus" class="rond" aria-label="Plus">+</button>
      </div>`, '<button id="f-ok" class="principal">Valider</button>');
    document.getElementById('f-moins').onclick = () => { compte = Math.max(0, compte - 1); saisie(); };
    document.getElementById('f-plus').onclick = () => { compte++; saisie(); };
    document.getElementById('f-ok').onclick = () => {
      libererEcran();
      majEtat(enregistrerFinisher(etat, { exo: fin.exo, score: compte }));
      ctx.finisher = { exo: fin.exo, score: compte, record: compte > record && record > 0 };
      dire(ctx.finisher.record ? 'Nouveau record.' : 'Bien joué.');
      afficherFin(ctx);
    };
  };
  ecran('<div id="chrono" class="minuteur">60</div>', '<button id="f-go" class="principal">Départ</button><button id="f-annuler" class="lien">Pas aujourd\'hui</button>');
  document.getElementById('f-annuler').onclick = () => { libererEcran(); afficherFin(ctx); };
  document.getElementById('f-go').onclick = () => {
    const depart = Date.now();
    let dernier = null;
    dire('Partez. Une minute.');
    bip(1040, 0.3);
    document.querySelector('.seance-bas').innerHTML = '<p class="petit centre">Compte tes répétitions.</p>';
    finisherTimer = setInterval(() => {
      const reste = Math.ceil(60 - (Date.now() - depart) / 1000);
      const el = document.getElementById('chrono');
      if (el) { el.textContent = Math.max(0, reste); el.classList.toggle('fin', reste <= 3); }
      if (reste !== dernier) {
        dernier = reste;
        if (reste === 30) dire('30 secondes.');
        if (reste === 10) dire('10 secondes.');
        if (reste <= 3 && reste > 0) { dire(String(reste)); vibrer(60); }
      }
      if (reste <= 0) {
        clearInterval(finisherTimer);
        bip(1320, 0.4); vibrer([200, 100, 200]); dire('Stop. Combien ?');
        saisie();
      }
    }, 200);
  };
}

// ---------- Test de records ----------

// mode : 'records' (test mensuel) ou 'placement' (test de niveau au depart).
function lancerTest(mode = 'records') {
  initAudio();
  garderEcran();
  afficherNav(false);
  test = { mode, i: 0, valeurs: {}, enCours: true, timer: null, phase: 'attente', compte: 0, depart: 0 };
  allerVers('test');
  etapeTest();
}

function arreterTest() {
  if (!test) return;
  clearInterval(test.timer);
  test = null;
  libererEcran();
}

function etapeTest() {
  clearInterval(test.timer);
  const t = TEST_RECORDS[test.i];
  const info = EXOS[t.exo];
  const best = meilleursRecords(etat.records)[t.cle];
  test.phase = 'attente';
  test.compte = 0;

  const rendre = () => {
    let centre = '', boutons = '';
    if (t.mode === 'chrono') {
      if (test.phase === 'attente') boutons = '<button id="t-go" class="principal">Départ</button>';
      if (test.phase === 'en-cours') { centre = `<div id="chrono" class="minuteur">0</div>`; boutons = '<button id="t-stop" class="principal">Stop</button>'; }
      if (test.phase === 'saisie') { centre = `<div class="minuteur">${test.compte}<small class="unite">s</small></div>`; boutons = '<div class="rangee"><button id="t-refaire">Recommencer</button><button id="t-ok" class="principal moyen">Valider</button></div>'; }
    } else if (t.mode === 'minute' && test.phase !== 'saisie') {
      if (test.phase === 'attente') boutons = '<button id="t-go" class="principal">Départ (1 min)</button>';
      if (test.phase === 'en-cours') { centre = `<div id="chrono" class="minuteur">60</div>`; boutons = '<p class="petit centre">Compte tes squats.</p>'; }
    } else {
      centre = `<div class="compteur">
          <button id="t-moins" class="rond" aria-label="Moins">-</button>
          <div class="reps">${test.compte}<small>${t.cle === 'pompes' ? 'pompes' : 'squats'}</small></div>
          <button id="t-plus" class="rond" aria-label="Plus">+</button>
        </div>`;
      boutons = '<button id="t-ok" class="principal">Valider</button>';
    }

    app.className = 'seance';
    app.innerHTML = `
      <div class="seance-haut">
        <div class="barre"><div style="width:${(test.i / TEST_RECORDS.length) * 100}%"></div></div>
        <div class="ligne-stat">
          <span class="etiquette">Test ${test.i + 1} / ${TEST_RECORDS.length}</span>
          <span class="petit">${best ? `record : ${best}${t.mode === 'chrono' ? ' s' : ''}` : ''}</span>
        </div>
      </div>
      <div class="seance-centre">
        <div class="dessin">${figure(t.exo)}</div>
        <h1 class="nom-exo">${t.mode === 'minute' ? 'Squats en 1 min' : t.cle === 'gainage' ? 'Gainage max' : 'Pompes max'}</h1>
        <p class="consigne">${test.mode === 'placement' && t.cle === 'pompes' ? 'Pompes classiques (sur les pieds), un maximum d\'affilée avec une bonne technique. Si tu n\'en fais aucune, mets 0.' : t.consigne}</p>
        ${centre}
      </div>
      <div class="seance-bas">${boutons}<button id="t-quitter" class="lien">Quitter le test</button></div>
    `;
    const on = (id, f) => { const el = document.getElementById(id); if (el) el.onclick = f; };
    on('t-go', () => {
      test.phase = 'en-cours';
      test.depart = Date.now();
      dire(t.mode === 'minute' ? 'Partez. Une minute.' : 'Partez.');
      bip(1040, 0.3);
      rendre();
      test.timer = setInterval(() => {
        const ecoule = (Date.now() - test.depart) / 1000;
        const el = document.getElementById('chrono');
        if (t.mode === 'chrono') { if (el) el.textContent = Math.floor(ecoule); return; }
        const reste = Math.ceil(60 - ecoule);
        if (el) el.textContent = Math.max(0, reste);
        if (reste <= 3 && reste > 0 && test.dernierBip !== reste) { test.dernierBip = reste; dire(String(reste)); vibrer(60); }
        if (reste <= 0) {
          clearInterval(test.timer);
          bip(1320, 0.4); vibrer([200, 100, 200]); dire('Stop. Combien de squats ?');
          test.phase = 'saisie';
          rendre();
        }
      }, 200);
    });
    on('t-stop', () => {
      clearInterval(test.timer);
      test.compte = Math.floor((Date.now() - test.depart) / 1000);
      bip(1320, 0.3);
      dire(`${test.compte} secondes.`);
      test.phase = 'saisie';
      rendre();
    });
    on('t-quitter', () => history.back());
    on('t-refaire', () => { test.phase = 'attente'; test.compte = 0; rendre(); });
    on('t-moins', () => { test.compte = Math.max(0, test.compte - 1); rendre(); });
    on('t-plus', () => { test.compte++; rendre(); });
    on('t-ok', () => {
      test.valeurs[t.cle] = test.compte;
      test.i++;
      if (test.i < TEST_RECORDS.length) etapeTest();
      else finirTest();
    });
  };
  rendre();
}

function finirTest() {
  const avantBest = meilleursRecords(etat.records);
  const avant = etat;
  const r = { date: new Date().toISOString(), ...test.valeurs };
  majEtat(ajouterRecord(etat, r));
  const gagnes = nouveauxBadges(avant, etat);
  test.enCours = false;
  clearInterval(test.timer);
  libererEcran();
  const nouveaux = TEST_RECORDS.filter(t => (etat.records.length > 1) && r[t.cle] > avantBest[t.cle]);
  dire(nouveaux.length ? 'Nouveau record. Bravo.' : 'Test terminé.');

  const ligne = (cle, nom, unite = '') => `
    <li><span>${nom}</span><span class="${nouveaux.some(t => t.cle === cle) ? 'accent' : ''}">${r[cle]}${unite}${nouveaux.some(t => t.cle === cle) ? ' (record)' : ''}</span></li>`;
  app.className = 'seance';
  app.innerHTML = `
    <div></div>
    <div class="seance-centre">
      <span class="etiquette">Test terminé</span>
      <h1 class="nom-exo">${nouveaux.length ? 'Nouveau record' : 'Bien joué'}</h1>
      <ul class="liste-exos resultat">
        ${ligne('pompes', 'Pompes')}${ligne('gainage', 'Gainage', ' s')}${ligne('squats', 'Squats en 1 min')}
      </ul>
      ${test.mode === 'placement' ? '' : '<p class="consigne">Prochain test dans 4 semaines.</p>'}
      ${gagnes.map(b => `<div class="badge obtenu nouveau">${ICONES.badge}<b>Nouveau badge : ${b.nom}</b><span class="petit">${b.desc}</span></div>`).join('')}
    </div>
    ${test.mode === 'placement' ? (() => {
      const n = niveauDepuisTest(r);
      return `<div class="seance-bas">
        <div class="carte bandeau centre"><p class="petit">Ton niveau conseillé</p><p class="rang-nom">${n}. ${NIVEAUX[n - 1].nom}</p></div>
        <button id="niveau-ok" data-n="${n}" class="principal">Commencer au niveau ${n}</button>
        <button id="niveau-1" class="lien">Commencer au niveau 1</button>
      </div>`;
    })() : '<button id="fini" class="principal">Voir mes progrès</button>'}
  `;
  const fini = document.getElementById('fini');
  if (fini) fini.onclick = () => { onglet = 'progres'; history.back(); };
  const commencer = n => {
    let e = { ...etat, bienvenue: true };
    if (n !== e.niveau) e = changerNiveau(e, n - e.niveau);
    majEtat(e);
    onglet = 'accueil';
    history.back();
  };
  const ok = document.getElementById('niveau-ok');
  if (ok) ok.onclick = () => commencer(Number(ok.dataset.n));
  const n1 = document.getElementById('niveau-1');
  if (n1) n1.onclick = () => commencer(1);
}

// ---------- Bienvenue et aide ----------

const DIAPOS = [
  ['Bienvenue sur Fithess', 'Des séances guidées au poids du corps, 4 fois par semaine, de 17 à 40 minutes. Il te faut une chaise, une serviette et une porte. C\'est tout.'],
  ['Une séance', 'Le minuteur et la voix te guident. Pour les répétitions, appuie sur Fait, et ajuste avec - et + si tu en as fait moins ou plus. Changer remplace un exercice, Technique montre comment bien le faire.'],
  ['Tu progresses tout seul', 'Haut et bas du corps en alternance : chaque muscle travaille 2 fois par semaine. Tes répétitions et ton ressenti ajustent les séances. Après 8 séances, tu passes au niveau suivant. Une semaine plus légère toutes les 6 semaines.'],
  ['Ton niveau de départ', 'Un test de 5 minutes (pompes, gainage, squats) te place au bon niveau. En cas de problème de santé, demande l\'avis d\'un médecin avant de commencer.'],
];

function ecranBienvenue(depuisAide = false, i = 0) {
  afficherNav(false);
  const [titre, texte] = DIAPOS[i];
  const derniere = i === DIAPOS.length - 1;
  app.className = 'seance';
  app.innerHTML = `
    <div class="seance-haut">
      <div class="points">${DIAPOS.map((_, k) => `<span class="${k === i ? 'actif' : ''}"></span>`).join('')}</div>
    </div>
    <div class="seance-centre">
      <div class="dessin">${figure(['jumping', 'pompes', 'squat-saute', 'gainage'][i])}</div>
      <h1 class="nom-exo">${titre}</h1>
      <p class="consigne">${texte}</p>
    </div>
    <div class="seance-bas">
      ${derniere && !depuisAide ? `
        <button id="b-test" class="principal">Faire le test de niveau</button>
        <button id="b-debutant">Commencer au niveau 1</button>` : `
        <button id="b-suivant" class="principal">${derniere ? 'Fermer' : 'Suivant'}</button>`}
      ${i > 0 ? '<button id="b-prec" class="lien">Précédent</button>' : depuisAide ? '<button id="b-fermer" class="lien">Fermer</button>' : ''}
    </div>`;
  const on = (id, f) => { const el = document.getElementById(id); if (el) el.onclick = f; };
  on('b-suivant', () => derniere ? history.back() : ecranBienvenue(depuisAide, i + 1));
  on('b-prec', () => ecranBienvenue(depuisAide, i - 1));
  on('b-fermer', () => history.back());
  on('b-test', () => lancerTest('placement'));
  on('b-debutant', () => { majEtat({ ...etat, bienvenue: true }); afficherOnglet(); });
}

// ---------- Demarrage ----------

appliquerTheme();
history.replaceState({ ecran: 'accueil' }, '');
if (!etat.bienvenue && etat.historique.length === 0) ecranBienvenue();
else {
  if (!etat.bienvenue) majEtat({ ...etat, bienvenue: true });
  afficherOnglet();
}
memoriserInfosNotif();

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
