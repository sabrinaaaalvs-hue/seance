'use strict';

/* =========================================================
   Schémas d'exercices dessinés en SVG, aux couleurs de l'app.
   Chaque exercice = 2 positions (départ A, arrivée B) d'une
   silhouette vue de profil + les éléments de la machine.
   Les bras et jambes sont calculés par cinématique inverse
   (on donne la position de la main / du pied, le coude et le
   genou se placent tout seuls), ce qui permet d'animer.

   Position : [hancheX, hancheY, angleBuste, mainX, mainY, piedX, piedY, (pied2X, pied2Y)]
   angleBuste en degrés : 90 = debout, 180 = allongée tête à gauche, 0 = penchée en avant.
   Sol à y = 128.
   ========================================================= */

// Tout est isolé dans une fonction pour ne pas entrer en conflit avec app.js
const { DIAGRAMS, diagramSVG, animateDiagram, stopDiagram } = (() => {
'use strict';

const DG = {
  body: 'var(--accent)', far: 'var(--dg-far)', head: 'var(--dg-head)',
  mFill: 'var(--dg-fill)', mStroke: 'var(--dg-stroke)', mLight: 'var(--dg-light)', cable: 'var(--dg-light)', floor: 'var(--line)', trail: 'var(--accent)',
};
const L = { torso: 38, thigh: 29.5, shin: 29.5, upper: 22, fore: 21, neck: 13 };

// Raccourcis pour les éléments récurrents
const seat = (x, y, w = 40) => ['r', x, y, w, 6];
const back = (x, y, h) => ['r', x, y, 6, h];
const post = (x, y1 = 128, y2 = 0) => ['l', x, y1, x, y2, 4];
const bench = (x1, x2, y) => ['bench', x1, x2, y];

const DIAGRAMS = {
  // ---------- Pectoraux ----------
  'Développé couché': { A: [118, 93, 180, 80, 50, 146, 128], B: [118, 93, 180, 74, 80, 146, 128], eb: 1,
    items: [bench(52, 140, 100), post(60, 128, 36), ['l', 56, 46, 68, 46, 4], ['plate', 'w']] },
  'Chest press (machine)': { A: [88, 97, 92, 96, 62, 122, 126], B: [88, 97, 92, 128, 62, 122, 126], eb: 1,
    items: [seat(64, 101, 44), back(70, 44, 58), ['l', 86, 107, 86, 128, 4], ['r', 58, 124, 110, 4], post(158, 124, 30), ['lever', 158, 34, 'w'], ['handle', 'w']] },
  'Développé incliné haltères': { A: [112, 98, 150, 80, 38, 142, 128], B: [112, 98, 150, 66, 70, 142, 128], eb: 1,
    items: [['l', 120, 104, 66, 73, 7], ['l', 102, 104, 100, 128, 3], ['l', 66, 76, 70, 128, 3], ['db', 'w']] },
  'Pec deck (butterfly)': { A: [88, 97, 92, 72, 50, 122, 126], B: [88, 97, 92, 116, 50, 122, 126], eb: 1,
    items: [seat(64, 101, 44), back(70, 30, 72), ['l', 86, 107, 86, 128, 4], ['r', 58, 124, 110, 4], ['seg', 'e', 'w', 9]] },
  'Écarté poulie': { A: [104, 70, 82, 74, 26, 100, 128], B: [104, 70, 82, 128, 80, 100, 128], eb: -1,
    items: [post(30, 128, -8), ['cable', 30, 0, 'w'], ['handle', 'w']] },
  'Pompes': { A: [90, 104, 22, 126, 127, 34, 127], B: [94, 116, 10, 127, 127, 34, 127], eb: 1, trail: 'n',
    items: [['r', 22, 127, 140, 3]] },

  // ---------- Dos ----------
  'Tirage vertical': { A: [92, 98, 96, 106, 18, 122, 128], B: [92, 98, 100, 104, 52, 122, 128], eb: 1,
    items: [seat(72, 102, 36), ['r', 102, 80, 20, 6], ['l', 90, 108, 90, 128, 4], post(150, 128, -6), ['l', 100, -6, 150, -6, 4], ['cable', 100, -4, 'w'], ['handle', 'w', 22]] },
  'Tirage horizontal': { A: [68, 104, 72, 120, 80, 128, 112], B: [68, 104, 96, 96, 82, 128, 112], eb: 1,
    items: [['r', 30, 108, 100, 6], ['l', 134, 98, 134, 126, 5], ['cable', 162, 92, 'w'], post(170, 128, 70), ['handle', 'w']] },
  'Rowing machine': { A: [80, 97, 92, 124, 62, 112, 126], B: [80, 97, 92, 96, 64, 112, 126], eb: 1,
    items: [seat(58, 101, 40), ['r', 96, 48, 7, 30], ['l', 78, 107, 78, 128, 4], ['l', 99, 78, 99, 128, 4], ['lever', 146, 110, 'w'], ['handle', 'w']] },
  'Rowing haltère': { A: [66, 88, 4, 106, 122, 40, 96, 84, 128], B: [66, 88, 4, 94, 94, 40, 96, 84, 128], eb: -1,
    items: [bench(26, 94, 100), ['db', 'w']] },
  'Tractions': { A: [100, 94, 90, 106, 14, 90, 126], B: [100, 62, 90, 106, 14, 90, 96], eb: 1, kb: 1, trail: 'n',
    items: [['l', 56, 14, 150, 14, 4], post(150, 128, 14)] },
  'Tractions assistées (élastique)': { A: [100, 94, 90, 106, 14, 90, 126], B: [100, 62, 90, 106, 14, 90, 96], eb: 1, kb: 1, trail: 'n',
    items: [['l', 56, 14, 150, 14, 4], post(150, 128, 14), ['band', 112, 14, 'k']] },

  // ---------- Épaules ----------
  'Développé militaire': { A: [100, 70, 90, 112, 40, 100, 128], B: [100, 70, 90, 102, -6, 100, 128], eb: -1,
    items: [['plate', 'w']] },
  'Développé épaules haltères': { A: [90, 97, 90, 104, 50, 122, 128], B: [90, 97, 90, 94, 18, 122, 128], eb: -1,
    items: [seat(68, 101, 44), back(76, 30, 72), ['l', 88, 107, 88, 128, 4], ['db', 'w']] },
  'Shoulder press (machine)': { A: [90, 97, 90, 106, 50, 122, 128], B: [90, 97, 90, 96, 18, 122, 128], eb: -1,
    items: [seat(68, 101, 44), back(76, 30, 72), ['l', 88, 107, 88, 128, 4], post(150, 128, -4), ['lever', 150, 0, 'w'], ['handle', 'w']] },
  'Élévations latérales': { A: [100, 70, 90, 102, 72, 100, 128], B: [100, 70, 90, 140, 34, 100, 128], eb: -1,
    items: [['db', 'w']] },
  'Oiseau': { A: [88, 98, 32, 120, 118, 122, 128], B: [88, 98, 32, 100, 72, 122, 128], eb: 1,
    items: [bench(48, 104, 104), ['db', 'w']] },

  // ---------- Bras ----------
  'Curl biceps': { A: [100, 70, 90, 110, 98, 100, 128], B: [100, 70, 90, 112, 52, 100, 128], eb: 1,
    items: [['db', 'w']] },
  'Curl marteau': { A: [100, 70, 90, 110, 98, 100, 128], B: [100, 70, 90, 112, 52, 100, 128], eb: 1,
    items: [['dbv', 'w']] },
  'Curl pupitre (machine)': { A: [80, 97, 90, 116, 92, 110, 128], B: [80, 97, 90, 96, 52, 110, 128], eb: 1,
    items: [seat(58, 101, 40), ['l', 78, 107, 78, 128, 4], ['l', 88, 70, 112, 90, 8], ['l', 112, 88, 112, 128, 4], ['lever', 112, 80, 'w'], ['handle', 'w']] },
  'Extension triceps poulie': { A: [100, 70, 84, 116, 58, 100, 128], B: [100, 70, 84, 110, 94, 100, 128], eb: 1,
    items: [post(146, 128, -8), ['l', 128, -8, 146, -8, 4], ['cable', 128, -6, 'w'], ['rope', 'w']] },
  'Dips': { A: [98, 78, 90, 100, 80, 86, 118], B: [98, 98, 90, 100, 80, 84, 128], eb: -1, kb: 1, trail: 'n',
    items: [['l', 76, 80, 132, 80, 5], post(128, 128, 80)] },

  // ---------- Jambes ----------
  'Squat': { A: [100, 70, 90, 94, 36, 100, 128], B: [82, 98, 58, 98, 66, 100, 128], eb: -1, trail: 'p',
    items: [post(150, 128, 20), ['l', 142, 34, 150, 34, 4], ['plate', 'w']] },
  'Goblet squat': { A: [100, 70, 90, 110, 48, 100, 128], B: [82, 98, 66, 114, 76, 100, 128], eb: 1, trail: 'p',
    items: [['dbv', 'w']] },
  'Squat Smith machine': { A: [100, 70, 90, 96, 36, 104, 128], B: [84, 98, 62, 96, 66, 104, 128], eb: -1, trail: 'p',
    items: [['l', 80, 128, 80, -8, 3], ['l', 128, 128, 128, -8, 3], ['l', 80, -8, 128, -8, 3], ['plate', 'w']] },
  'Presse à cuisses': { A: [76, 104, 135, 88, 104, 112, 82], B: [76, 104, 135, 88, 104, 128, 64], kb: -1, trail: 'f',
    items: [['l', 84, 112, 42, 74, 7], ['r', 28, 112, 104, 6], ['l', 96, 112, 176, 40, 3], ['sled', 'f'], ['l', 40, 118, 40, 128, 4], ['l', 120, 118, 120, 128, 4]] },
  'Hack squat': { A: [100, 70, 82, 110, 34, 112, 128], B: [82, 98, 66, 104, 62, 112, 128], eb: 1, trail: 'p',
    items: [['backpad'], ['r', 96, 126, 40, 4]] },
  'Fentes': { A: [100, 70, 90, 102, 92, 106, 128, 94, 128], B: [96, 94, 90, 98, 114, 126, 128, 66, 128], eb: 1, trail: 'p',
    items: [['db', 'w']] },
  'Step-up': { A: [96, 72, 90, 98, 96, 126, 104, 92, 128], B: [124, 50, 90, 126, 74, 128, 104, 116, 98], eb: 1, trail: 'p',
    items: [['r', 106, 104, 60, 24], ['db', 'w']] },
  'Leg curl': { A: [80, 96, 96, 100, 96, 136, 102], B: [80, 96, 96, 100, 96, 102, 124], kb: 1, trail: 'f',
    items: [seat(58, 100, 50), back(62, 46, 54), ['r', 96, 80, 26, 6], ['l', 82, 106, 82, 128, 4], ['pad', 'f', 6]] },
  'Leg extension': { A: [80, 96, 92, 100, 96, 108, 126], B: [80, 96, 92, 100, 96, 138, 92], trail: 'f',
    items: [seat(58, 100, 50), back(62, 46, 54), ['l', 82, 106, 82, 128, 4], ['lever', 110, 100, 'f'], ['pad', 'f', 6]] },
  'Soulevé de terre roumain': { A: [100, 70, 90, 102, 106, 100, 128], B: [88, 72, 22, 122, 110, 100, 128], eb: 1, trail: 'w',
    items: [['plate', 'w']] },
  'Mollets debout': { A: [100, 64, 90, 106, 66, 102, 122], B: [100, 56, 90, 106, 58, 102, 114], eb: 1, trail: 'n',
    items: [['r', 86, 122, 34, 6]] },

  // ---------- Fessiers ----------
  'Hip thrust': { A: [108, 110, 166, 108, 102, 132, 128], B: [108, 86, 180, 108, 78, 134, 128], eb: 1, trail: 'p',
    items: [bench(36, 78, 96), ['plate', 'w']] },
  'Abduction machine': { A: [84, 97, 96, 104, 98, 118, 126], B: [84, 97, 96, 104, 98, 118, 126], eb: 1, arrows: 'out',
    items: [seat(62, 101, 46), back(66, 40, 62), ['l', 84, 107, 84, 128, 4], ['r', 108, 82, 8, 22]] },
  'Adduction machine': { A: [84, 97, 92, 104, 98, 118, 126], B: [84, 97, 92, 104, 98, 118, 126], eb: 1, arrows: 'in',
    items: [seat(62, 101, 46), back(66, 40, 62), ['l', 84, 107, 84, 128, 4], ['r', 108, 82, 8, 22]] },
  'Kickback poulie': { A: [96, 72, 72, 138, 52, 104, 124, 98, 128], B: [96, 72, 72, 138, 52, 52, 98, 98, 128], trail: 'f', eb: 1, kb: 1,
    items: [post(146, 128, 0), ['cable', 140, 122, 'f']] },
  'Kickback au sol': { A: [80, 96, 2, 118, 127, 50, 120, 52, 126], B: [80, 96, 2, 118, 127, 62, 56, 52, 126], trail: 'f', eb: 1,
    items: [['r', 30, 127, 120, 3]] },

  // ---------- Abdos ----------
  'Gainage': { A: [88, 109, 8, 152, 127, 30, 125], B: [88, 107, 9, 152, 127, 30, 125], eb: 1,
    items: [['r', 20, 127, 150, 3]] },
  'Crunch': { A: [102, 118, 176, 52, 110, 140, 124], B: [102, 118, 144, 62, 88, 140, 124], eb: 1, trail: 'n',
    items: [['r', 26, 125, 140, 3]] },
  'Crunch machine': { A: [88, 97, 94, 100, 56, 120, 126], B: [88, 97, 58, 118, 74, 120, 126], eb: 1, trail: 'n',
    items: [seat(66, 101, 44), ['l', 86, 107, 86, 128, 4], ['lever', 70, 6, 'w'], ['handle', 'w']] },
  'Relevé de jambes': { A: [100, 95, 180, 50, 100, 160, 96], B: [100, 95, 180, 50, 100, 108, 36], trail: 'f', eb: 1,
    items: [bench(40, 132, 102)] },

  // ---------- Cardio ----------
  'Tapis de course': { A: [100, 64, 84, 118, 66, 120, 122, 80, 116], B: [100, 62, 84, 92, 82, 82, 116, 120, 122], eb: 1, trail: 'none',
    items: [['r', 40, 122, 132, 6], ['l', 164, 122, 172, 56, 4], ['l', 156, 56, 180, 52, 5]] },
  'Vélo': { A: [90, 72, 66, 132, 62, 122, 104, 104, 120], B: [90, 72, 66, 132, 62, 104, 120, 122, 104], trail: 'none', eb: 1,
    items: [['l', 90, 78, 100, 124, 5], ['l', 134, 62, 124, 124, 5], ['c', 112, 112, 12], ['r', 76, 122, 70, 6], ['l', 126, 62, 140, 60, 5], ['r', 80, 74, 20, 5]] },
  'Vélo elliptique': { A: [100, 64, 88, 128, 44, 112, 122, 92, 116], B: [100, 64, 88, 116, 52, 92, 116, 112, 122], trail: 'none', eb: 1,
    items: [['r', 70, 124, 110, 5], post(150, 124, 30), ['lever', 150, 104, 'w'], ['handle', 'w']] },
  'Escalier (stepper)': { A: [100, 62, 86, 124, 58, 112, 104, 98, 124], B: [100, 60, 86, 124, 58, 112, 104, 104, 104], trail: 'none', eb: 1,
    items: [['l', 70, 124, 108, 124, 4], ['l', 108, 124, 108, 104, 4], ['l', 108, 104, 140, 104, 4], ['l', 140, 104, 140, 84, 4], post(150, 128, 40), ['l', 124, 58, 150, 58, 4]] },
  'Rameur': { A: [72, 112, 70, 118, 88, 112, 116], B: [44, 112, 106, 62, 96, 112, 116], eb: 1, trail: 'w',
    items: [['l', 16, 120, 176, 120, 4], ['l', 116, 98, 116, 124, 5], ['c', 160, 102, 15], ['cable', 148, 102, 'w'], ['seatAt', 'p'], ['handle', 'w']] },
};

/* ---------- Géométrie ---------- */
const rad = a => a * Math.PI / 180;
const dir = a => [Math.cos(rad(a)), -Math.sin(rad(a))];

// Cinématique inverse à 2 segments : renvoie l'articulation intermédiaire (coude/genou)
function ik(root, target, a, b, sign) {
  const dx = target[0] - root[0], dy = target[1] - root[1];
  let d = Math.hypot(dx, dy);
  const base = Math.atan2(dy, dx);
  d = Math.max(Math.abs(a - b) + 0.5, Math.min(a + b - 0.3, d));
  const alpha = Math.acos(Math.max(-1, Math.min(1, (a * a + d * d - b * b) / (2 * a * d))));
  const ang = base + sign * alpha;
  const j = [root[0] + a * Math.cos(ang), root[1] + a * Math.sin(ang)];
  // la main/le pied reste à portée de bras
  const ex = target[0] - j[0], ey = target[1] - j[1], el = Math.hypot(ex, ey) || 1;
  const end = [j[0] + ex / el * b, j[1] + ey / el * b];
  return [j, end];
}

function solve(def, t) {
  const A = def.A, B = def.B;
  const p = A.map((v, i) => v + ((B[i] ?? v) - v) * t);
  const hip = [p[0], p[1]];
  const td = dir(p[2]);
  const neck = [hip[0] + td[0] * L.torso, hip[1] + td[1] * L.torso];
  const head = [neck[0] + td[0] * L.neck, neck[1] + td[1] * L.neck];
  const [elbow, hand] = ik(neck, [p[3], p[4]], L.upper, L.fore, def.eb ?? 1);
  const [knee, foot] = ik(hip, [p[5], p[6]], L.thigh, L.shin, -(def.kb ?? 1));
  const J = { p: hip, n: neck, h: head, e: elbow, w: hand, k: knee, f: foot };
  if (p.length > 7) {
    const [k2, f2] = ik(hip, [p[7], p[8]], L.thigh, L.shin, -(def.kb2 ?? def.kb ?? 1));
    J.k2 = k2; J.f2 = f2;
  }
  J.td = td;
  return J;
}

/* ---------- Dessin ---------- */
const f1 = n => Math.round(n * 10) / 10;
const ln = (a, b, w, c) => `<line x1="${f1(a[0])}" y1="${f1(a[1])}" x2="${f1(b[0])}" y2="${f1(b[1])}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;

function itemSVG(it, J, front) {
  const [type, ...a] = it;
  const at = k => J[k];
  const isFront = ['plate', 'db', 'dbv', 'handle', 'rope', 'pad', 'sled'].includes(type);
  if (isFront !== front) return '';
  switch (type) {
    case 'l': return ln([a[0], a[1]], [a[2], a[3]], a[4] ?? 4, DG.mStroke);
    case 'r': return `<rect x="${a[0]}" y="${a[1]}" width="${a[2]}" height="${a[3]}" rx="${Math.min(3, a[3] / 2)}" fill="${DG.mFill}" stroke="${DG.mStroke}" stroke-width="1.5"/>`;
    case 'c': return `<circle cx="${a[0]}" cy="${a[1]}" r="${a[2]}" fill="${DG.mFill}" stroke="${DG.mStroke}" stroke-width="3"/>`;
    case 'bench': {
      const [x1, x2, y] = a;
      return ln([x1 + 8, y + 3], [x1 + 8, 128], 4, DG.mStroke) + ln([x2 - 8, y + 3], [x2 - 8, 128], 4, DG.mStroke)
        + `<rect x="${x1}" y="${y}" width="${x2 - x1}" height="7" rx="3" fill="${DG.mFill}" stroke="${DG.mStroke}" stroke-width="1.5"/>`;
    }
    case 'cable': { const w = at(a[2]); return ln([a[0], a[1]], w, 1.6, DG.cable) + `<circle cx="${a[0]}" cy="${a[1]}" r="4.5" fill="${DG.mFill}" stroke="${DG.mStroke}" stroke-width="2"/>`; }
    case 'band': { const w = at(a[2]); return `<path d="M${a[0]},${a[1]} Q${f1(w[0] + 14)},${f1((a[1] + w[1]) / 2)} ${f1(w[0])},${f1(w[1])}" fill="none" stroke="${DG.mLight}" stroke-width="3" stroke-dasharray="1 4" stroke-linecap="round"/>`; }
    case 'lever': { const w = at(a[2]); return ln([a[0], a[1]], w, 5, DG.mStroke) + `<circle cx="${a[0]}" cy="${a[1]}" r="4" fill="${DG.mStroke}"/>`; }
    case 'seg': return ln(at(a[0]), at(a[1]), a[2] ?? 8, DG.mStroke);
    case 'seatAt': { const p = at(a[0]); return `<rect x="${f1(p[0] - 10)}" y="${f1(p[1] + 3)}" width="20" height="5" rx="2" fill="${DG.mFill}" stroke="${DG.mStroke}" stroke-width="1.5"/>`; }
    case 'backpad': return ln([J.p[0] - 8, J.p[1] + 2], [J.n[0] - 8, J.n[1] - 2], 6, DG.mStroke);
    case 'plate': { const w = at(a[0]); return `<circle cx="${f1(w[0])}" cy="${f1(w[1])}" r="13" fill="${DG.mFill}" stroke="${DG.mLight}" stroke-width="3"/><circle cx="${f1(w[0])}" cy="${f1(w[1])}" r="3" fill="${DG.mLight}"/>`; }
    case 'db': { const w = at(a[0]); return `<rect x="${f1(w[0] - 9)}" y="${f1(w[1] - 3)}" width="18" height="6" rx="2" fill="${DG.mLight}"/><rect x="${f1(w[0] - 11)}" y="${f1(w[1] - 6)}" width="6" height="12" rx="2" fill="${DG.mFill}" stroke="${DG.mLight}" stroke-width="2"/><rect x="${f1(w[0] + 5)}" y="${f1(w[1] - 6)}" width="6" height="12" rx="2" fill="${DG.mFill}" stroke="${DG.mLight}" stroke-width="2"/>`; }
    case 'dbv': { const w = at(a[0]); return `<rect x="${f1(w[0] - 3)}" y="${f1(w[1] - 9)}" width="6" height="18" rx="2" fill="${DG.mLight}"/><rect x="${f1(w[0] - 6)}" y="${f1(w[1] - 11)}" width="12" height="6" rx="2" fill="${DG.mFill}" stroke="${DG.mLight}" stroke-width="2"/><rect x="${f1(w[0] - 6)}" y="${f1(w[1] + 5)}" width="12" height="6" rx="2" fill="${DG.mFill}" stroke="${DG.mLight}" stroke-width="2"/>`; }
    case 'handle': { const w = at(a[0]); const s = (a[1] ?? 12) / 2; return ln([w[0] - 2, w[1] - s], [w[0] + 2, w[1] + s], 4, DG.mLight); }
    case 'rope': { const w = at(a[0]); return ln([w[0], w[1] - 6], [w[0] - 3, w[1] + 8], 4, DG.mLight); }
    case 'pad': { const w = at(a[0]); return `<circle cx="${f1(w[0])}" cy="${f1(w[1] - 3)}" r="${a[1] ?? 6}" fill="${DG.mFill}" stroke="${DG.mLight}" stroke-width="2.5"/>`; }
    case 'sled': { const w = at(a[0]); return ln([w[0] - 8, w[1] - 10], [w[0] + 10, w[1] + 8], 6, DG.mLight); }
  }
  return '';
}

// Queue de cheval : part de l'arrière de la tête et retombe selon la position du corps
function hairSVG(J) {
  const [ux, uy] = J.td, fx = -uy, fy = ux;          // u = vers le haut du corps, f = devant soi
  const lying = Math.max(0, -fy), prone = Math.max(0, fy);
  const x = J.h[0] - fx * 8 + ux * 5, y = J.h[1] - fy * 8 + uy * 5;
  const dx = (1 - lying) * (-fx * 7) + lying * ux * 19 + prone * ux * 15;
  const dy = (1 - lying) * (20 - fy * 7) + lying * uy * 19;
  const cx = x - fx * 8 + ux * 3, cy = y - fy * 8 + uy * 3;
  return `<path d="M${f1(x)},${f1(y)} Q${f1(cx)},${f1(cy)} ${f1(x + dx)},${f1(y + dy)}" fill="none" stroke="${DG.far}" stroke-width="6.5" stroke-linecap="round"/>`;
}

function bodySVG(J, ghost) {
  const c = ghost ? DG.far : DG.body;
  let s = '';
  if (J.k2 && !ghost) s += ln(J.p, J.k2, 10, DG.far) + ln(J.k2, J.f2, 7.5, DG.far);
  s += hairSVG(J);
  s += ln(J.p, J.n, 12, c);
  s += ln(J.p, J.k, 11, c) + ln(J.k, J.f, 8, c);
  s += `<circle cx="${f1(J.h[0])}" cy="${f1(J.h[1])}" r="10" fill="${ghost ? DG.far : DG.head}"/>`;
  s += ln(J.n, J.e, 7, c) + ln(J.e, J.w, 6, c);
  return s;
}

function arrowsSVG(kind) {
  // Flèches pour les mouvements de côté (abduction / adduction), vus de face en médaillon
  const out = kind === 'out';
  const x = 150, y = 40;
  const leg = (dx, rot) => `<line x1="${x}" y1="${y - 8}" x2="${x + dx}" y2="${y + 18}" stroke="${DG.body}" stroke-width="6" stroke-linecap="round" transform="rotate(${rot} ${x} ${y - 8})"/>`;
  const arr = (x1, x2) => `<path d="M${x1},${y + 30} L${x2},${y + 30}" stroke="${DG.trail}" stroke-width="2" marker-end="url(#ah)"/>`;
  return `<circle cx="${x}" cy="${y + 8}" r="30" fill="var(--surface)" stroke="${DG.floor}"/>
    ${leg(-6, out ? 14 : 0)}${leg(6, out ? -14 : 0)}
    ${out ? arr(x - 6, x - 22) + arr(x + 6, x + 22) : arr(x - 22, x - 6) + arr(x + 22, x + 6)}`;
}

// Cadre carré resserré autour de la silhouette (pour les vignettes)
function fitBox(def, J) {
  const pts = Object.entries(J).filter(([k]) => k !== 'td').map(([, v]) => v);
  for (const it of def.items) {
    const [type, ...a] = it;
    if (type === 'r') pts.push([a[0], a[1]], [a[0] + a[2], a[1] + a[3]]);
    if (type === 'bench') pts.push([a[0], a[2]], [a[1], a[2]]);
  }
  pts.push([J.h[0], J.h[1] - 12]);
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  let x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(128, ...ys);
  const size = Math.max(x1 - x0, y1 - y0) + 16;
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  return [f1(cx - size / 2), f1(cy - size / 2), f1(size), f1(size)].join(' ');
}

function diagramSVG(name, t = 0, { trail = true, fit = false } = {}) {
  const def = DIAGRAMS[name];
  if (!def) return '';
  const J = solve(def, t);
  const tk = def.trail ?? 'w';
  let trailSVG = '';
  if (trail && tk !== 'none') {
    const a = solve(def, 0)[tk], b = solve(def, 1)[tk];
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 8)
      trailSVG = `<path d="M${f1(a[0])},${f1(a[1])} L${f1(b[0])},${f1(b[1])}" stroke="${DG.trail}" stroke-width="2" stroke-dasharray="3 5" opacity=".55" marker-end="url(#ah)"/>`;
  }
  return `<svg class="diagram-svg" viewBox="${fit ? fitBox(def, J) : '0 -16 200 152'}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Schéma : ${name}">
    <defs><marker id="ah" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="${DG.trail}"/></marker></defs>
    <line x1="6" y1="128.5" x2="194" y2="128.5" stroke="${DG.floor}" stroke-width="2"/>
    ${def.items.map(it => itemSVG(it, J, false)).join('')}
    ${trailSVG}
    ${bodySVG(J)}
    ${def.items.map(it => itemSVG(it, J, true)).join('')}
    ${def.arrows ? arrowsSVG(def.arrows) : ''}
  </svg>`;
}

// Animation aller-retour (avec pauses en haut et en bas du mouvement)
let dgAnim = null;
function animateDiagram(el, name) {
  stopDiagram();
  const def = DIAGRAMS[name];
  if (!el || !def) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; // schéma fixe si la personne limite les animations
  const period = 2600, t0 = performance.now();
  const frame = now => {
    if (!el.isConnected) return stopDiagram();
    const ph = ((now - t0) % period) / period;          // 0 → 1
    const raw = ph < 0.5 ? ph * 2 : 2 - ph * 2;         // 0 → 1 → 0
    const t = Math.min(1, Math.max(0, (raw - 0.12) / 0.76));
    const e = t * t * (3 - 2 * t);                      // adoucissement
    el.innerHTML = diagramSVG(name, e);
    dgAnim = requestAnimationFrame(frame);
  };
  dgAnim = requestAnimationFrame(frame);
}
function stopDiagram() { if (dgAnim) cancelAnimationFrame(dgAnim); dgAnim = null; }

return { DIAGRAMS, diagramSVG, animateDiagram, stopDiagram };
})();
