// Carte du corps (face et dos) coloree selon les series de la semaine.

// Zones dessinees : [muscle, forme SVG]. Chaque silhouette fait 120 x 230.
const FACE = [
  ['epaules', '<circle cx="34" cy="62" r="11"/><circle cx="86" cy="62" r="11"/>'],
  ['pectoraux', '<rect x="40" y="58" width="19" height="22" rx="7"/><rect x="61" y="58" width="19" height="22" rx="7"/>'],
  ['biceps', '<rect x="20" y="72" width="11" height="30" rx="5"/><rect x="89" y="72" width="11" height="30" rx="5"/>'],
  ['abdos', '<rect x="49" y="84" width="22" height="42" rx="6"/>'],
  ['obliques', '<rect x="39" y="86" width="8" height="36" rx="4"/><rect x="73" y="86" width="8" height="36" rx="4"/>'],
  ['quadriceps', '<rect x="38" y="134" width="19" height="48" rx="8"/><rect x="63" y="134" width="19" height="48" rx="8"/>'],
];
const DOS = [
  ['epaules', '<circle cx="34" cy="62" r="11"/><circle cx="86" cy="62" r="11"/>'],
  ['dos', '<path d="M42 56 H78 L74 96 H46 Z"/>'],
  ['triceps', '<rect x="20" y="72" width="11" height="30" rx="5"/><rect x="89" y="72" width="11" height="30" rx="5"/>'],
  ['lombaires', '<rect x="47" y="99" width="26" height="22" rx="6"/>'],
  ['fessiers', '<rect x="39" y="124" width="20" height="20" rx="8"/><rect x="61" y="124" width="20" height="20" rx="8"/>'],
  ['ischios', '<rect x="39" y="147" width="18" height="36" rx="7"/><rect x="63" y="147" width="18" height="36" rx="7"/>'],
  ['mollets', '<rect x="40" y="190" width="15" height="30" rx="7"/><rect x="65" y="190" width="15" height="30" rx="7"/>'],
];

// Contour commun : tete, cou, tronc, bras, jambes.
const CONTOUR = `
  <circle cx="60" cy="24" r="14"/>
  <rect x="54" y="37" width="12" height="10" rx="3"/>
  <path d="M30 52 Q60 44 90 52 L84 128 Q60 134 36 128 Z"/>
  <rect x="16" y="56" width="16" height="78" rx="8"/><rect x="88" y="56" width="16" height="78" rx="8"/>
  <rect x="36" y="126" width="22" height="100" rx="10"/><rect x="62" y="126" width="22" height="100" rx="10"/>`;

export function intensite(series) {
  if (!series) return 0;
  if (series < 6) return 1;
  if (series < 10) return 2;
  return 3;
}

function silhouette(zones, series, x, titre) {
  return `<g transform="translate(${x} 0)">
    <g class="corps-contour">${CONTOUR}</g>
    ${zones.map(([m, forme]) => `<g class="corps-zone i${intensite(series[m])}"><title>${m} : ${series[m] || 0} séries</title>${forme}</g>`).join('')}
    <text x="60" y="242" class="corps-titre">${titre}</text>
  </g>`;
}

export function carteMuscles(series) {
  return `<svg class="corps" viewBox="0 0 270 250" role="img" aria-label="Muscles travaillés cette semaine">
    ${silhouette(FACE, series, 10, 'face')}
    ${silhouette(DOS, series, 140, 'dos')}
  </svg>`;
}
