'use strict';

/* =========================================================
   Séance — carnet de sport perso (données stockées en local)
   ========================================================= */

const KEY = 'seance.v1';
const DAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
const DAYS_SHORT = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
const MUSCLES = ['Pectoraux', 'Dos', 'Épaules', 'Biceps', 'Triceps', 'Jambes', 'Fessiers', 'Abdos', 'Cardio', 'Autre'];
const TAGS = ['Petit-déj', 'Déjeuner', 'Dîner', 'Snack', 'Post-training', 'Protéiné', 'Rapide', 'Veggie'];
const METRICS = [
  ['weight', 'Poids', 'kg'],
  ['waist', 'Tour de taille', 'cm'],
  ['hips', 'Hanches', 'cm'],
  ['chest', 'Poitrine', 'cm'],
  ['arm', 'Bras', 'cm'],
  ['thigh', 'Cuisse', 'cm'],
];

/* ---------- Helpers ---------- */
const $ = (s, el = document) => el.querySelector(s);
const uid = () => (crypto.randomUUID ? crypto.randomUUID()
  : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16)));
const isUUID = s => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = v => {
  if (v === '' || v == null) return null;
  const n = parseFloat(String(v).replace(',', '.'));
  return Number.isFinite(n) ? n : null;
};
const fmt = n => (n == null ? '' : String(Math.round(n * 10) / 10).replace('.', ','));
const isoOf = d => { const x = new Date(d); x.setMinutes(x.getMinutes() - x.getTimezoneOffset()); return x.toISOString().slice(0, 10); };
const todayISO = () => isoOf(new Date());
const dayIdx = (d = new Date()) => (d.getDay() + 6) % 7;
const fmtDate = (iso, opts = { day: 'numeric', month: 'short' }) => new Date(iso + 'T12:00').toLocaleDateString('fr-FR', opts);
const fmtLong = iso => fmtDate(iso, { weekday: 'long', day: 'numeric', month: 'long' });
const mmss = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

/* ---------- Données ---------- */
function seed() {
  const ex = CATALOG.map(([name, muscle]) => ({ id: uid(), name, muscle }));
  const by = n => ex.find(e => e.name === n).id;
  const it = (n, sets, reps) => ({ exId: by(n), sets, reps });

  const program = DAYS.map(() => ({ name: '', items: [] }));
  program[0] = { name: 'Haut du corps', items: [it('Développé couché', 4, '8-10'), it('Tirage vertical', 4, '10'), it('Développé militaire', 3, '10'), it('Élévations latérales', 3, '12-15'), it('Curl biceps', 3, '12')] };
  program[2] = { name: 'Bas du corps', items: [it('Squat', 4, '8'), it('Hip thrust', 4, '10'), it('Presse à cuisses', 3, '12'), it('Leg curl', 3, '12'), it('Gainage', 3, '45s')] };
  program[4] = { name: 'Full body', items: [it('Soulevé de terre roumain', 4, '8'), it('Développé incliné haltères', 3, '10'), it('Rowing haltère', 3, '10'), it('Fentes', 3, '10'), it('Tapis de course', 1, '')] };

  const recipes = []; // l'onglet Alimentation propose des conseils ; les recettes sont les tiennes

  return {
    v: 1,
    exercises: ex,
    program,
    sessions: [],
    recipes,
    body: { height: null, entries: [] },
    settings: { rest: 90, lastExport: null },
    active: null,
  };
}

function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    if (d && d.v) return migrate(d);
  } catch (e) { /* données illisibles : on repart à zéro */ }
  const d = seed();
  try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {}
  return d;
}

// Ajoute au carnet les nouveaux exercices du catalogue (mises à jour de l'app)
function ensureCatalog(d) {
  const names = new Set(d.exercises.map(e => e.name));
  for (const [name, muscle] of CATALOG) if (!names.has(name)) d.exercises.push({ id: uid(), name, muscle });
  return d;
}

// Anciennes données : identifiants courts → uuid (format attendu par la base)
function migrate(d) {
  const map = {};
  for (const e of d.exercises) if (!isUUID(e.id)) { map[e.id] = uid(); e.id = map[e.id]; }
  const fix = id => map[id] || id;
  for (const day of d.program) for (const it of day.items) it.exId = fix(it.exId);
  for (const ses of d.sessions) { if (!isUUID(ses.id)) ses.id = uid(); for (const e of ses.entries) e.exId = fix(e.exId); }
  if (d.active) for (const e of d.active.entries) e.exId = fix(e.exId);
  for (const b of d.body.entries) if (!isUUID(b.id)) b.id = uid();
  for (const r of d.recipes) if (!isUUID(r.id)) r.id = uid();
  return ensureCatalog(d);
}

let db = load();

function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(db)); }
  catch (e) { toast('Stockage plein : exporte une sauvegarde'); }
}
function save() { persist(); Cloud.schedule(); }

// Accès pour le module de synchronisation
window.getDB = () => db;
window.setDB = d => { db = d; persist(); render(); };
window.persistDB = persist;
window.ensureCatalog = ensureCatalog;

// Demande au navigateur de ne pas effacer les données automatiquement
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

const exById = id => db.exercises.find(e => e.id === id) || { id, name: 'Exercice supprimé', muscle: 'Autre' };
const infoOf = ex => CATALOG_BY_NAME[ex.name] || null;

// Vignette : schéma de l'exercice > ma photo > appareil photo
function thumbInner(ex) {
  if (DIAGRAMS[ex.name]) return diagramSVG(ex.name, 0, { trail: false, fit: true });
  if (ex.photo) return `<img src="${ex.photo}" alt="">`;
  return '<span>📷</span>';
}
function thumbImg(ex, size = 40) {
  return `<span class="thumb" style="width:${size}px;height:${size}px">${thumbInner(ex)}</span>`;
}
function thumb(ex, size = 56) {
  return `<button class="thumb" style="width:${size}px;height:${size}px" data-act="ex-info" data-id="${ex.id}" aria-label="Voir la machine : ${h(ex.name)}">
    ${thumbInner(ex)}<i>i</i>
  </button>`;
}

// Fiche « à quoi ressemble la machine » : schéma animé, matériel, conseils, ma photo
function machineHTML(ex) {
  const info = infoOf(ex);
  const hasDg = !!DIAGRAMS[ex.name];
  return `<div class="machine">
    ${hasDg ? `<div class="diagram" data-dg="${h(ex.name)}">${diagramSVG(ex.name, 0)}</div>` : ''}
    ${ex.photo ? `<figure class="my-photo"><img src="${ex.photo}" alt="Ma photo : ${h(ex.name)}"><figcaption>Ma photo</figcaption></figure>` : ''}
    ${!hasDg && !ex.photo ? '<div class="chart-empty">Pas encore d\'image pour cet exercice.<br>Prends la machine en photo à la salle 👇</div>' : ''}
    ${info ? `<p class="machine-gear"><b>La machine :</b> ${h(info.gear)}</p>
      <ul class="machine-tips">${info.tips.map(t => `<li>${h(t)}</li>`).join('')}</ul>` : ''}
    <div class="btn-row">
      <button class="btn sm" data-act="photo-take" data-id="${ex.id}">📷 ${ex.photo ? 'Changer ma photo' : 'Ajouter ma photo'}</button>
      ${ex.photo ? `<button class="btn sm ghost" data-act="photo-del" data-id="${ex.id}">Retirer ma photo</button>` : ''}
    </div>
  </div>`;
}

// Lance l'animation du schéma visible (fiche ouverte en priorité)
function startDiagrams() {
  const el = document.querySelector('#sheet-wrap:not([hidden]) .diagram[data-dg]') || document.querySelector('#main .diagram[data-dg]');
  if (el) animateDiagram(el, el.dataset.dg); else stopDiagram();
}

function openExInfo(id) {
  const ex = exById(id);
  openSheet(`<h2>${h(ex.name)}</h2><p class="muted small" style="margin:-10px 0 14px">${h(ex.muscle)}</p>${machineHTML(ex)}`);
  startDiagrams();
}

// Photo perso de la machine, réduite pour tenir dans le stockage du téléphone
let photoFor = null;
function savePhoto(file) {
  const img = new Image();
  img.onload = () => {
    const max = 480, k = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    URL.revokeObjectURL(img.src);
    const ex = db.exercises.find(e => e.id === photoFor);
    if (!ex) return;
    ex.photo = c.toDataURL('image/jpeg', 0.72);
    save();
    render();
    openExInfo(ex.id);
    toast('Photo enregistrée 📸');
  };
  img.onerror = () => toast('Impossible de lire cette image');
  img.src = URL.createObjectURL(file);
}

const units = ex => (ex.muscle === 'Cardio' ? ['min', 'km'] : ['kg', 'reps']);
const sortedSessions = () => [...db.sessions].sort((a, b) => b.date.localeCompare(a.date) || b.startedAt - a.startedAt);

function lastFor(exId, excludeId) {
  for (const s of sortedSessions()) {
    if (s.id === excludeId) continue;
    const e = s.entries.find(x => x.exId === exId);
    if (e && e.sets.length) return { date: s.date, sets: e.sets };
  }
  return null;
}

function bestFor(exId, excludeId) {
  let best = 0;
  for (const s of db.sessions) {
    if (s.id === excludeId) continue;
    for (const e of s.entries) if (e.exId === exId) for (const st of e.sets) if (st.w != null && st.w > best) best = st.w;
  }
  return best;
}

const setsText = sets => sets.map(s => (s.w != null ? `${fmt(s.w)}×${s.r ?? '–'}` : `${s.r ?? '–'}`)).join(' · ');

/* ---------- UI : composants ---------- */
const gear = '<svg viewBox="0 0 24 24"><path d="M19.4 13a7.5 7.5 0 0 0 0-2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-1.7-1L15 3.5h-4l-.4 2.5a7 7 0 0 0-1.7 1l-2.4-1-2 3.4 2 1.6a7.5 7.5 0 0 0 0 2l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 1.7 1l.4 2.5h4l.4-2.5a7 7 0 0 0 1.7-1l2.4 1 2-3.4zM13 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z" transform="translate(-1 0)"/></svg>';
const back = '<svg viewBox="0 0 24 24"><path d="M15.5 4 7.5 12l8 8 1.5-1.5L10.5 12 17 5.5z"/></svg>';

function topBar(title, { sub = '', backTo = '', right = '' } = {}) {
  return `<header class="top">
    ${backTo ? `<a class="icon-btn" href="${backTo}" aria-label="Retour">${back}</a>` : ''}
    <h1>${h(title)}${sub ? `<small>${sub}</small>` : ''}</h1>
    ${right}
  </header>`;
}

function chart(points, unit) {
  if (points.length < 2) return '<div class="chart-empty">Il faut au moins 2 valeurs pour tracer la courbe.</div>';
  const W = 320, H = 160, pl = 6, pr = 6, pt = 22, pb = 22;
  const xs = points.map(p => +new Date(p.x + 'T12:00'));
  const ys = points.map(p => p.y);
  let x0 = Math.min(...xs), x1 = Math.max(...xs);
  if (x0 === x1) { x0 -= 864e5; x1 += 864e5; }
  let y0 = Math.min(...ys), y1 = Math.max(...ys);
  const pad = (y1 - y0) * 0.18 || 1;
  y0 -= pad; y1 += pad;
  const X = x => pl + (x - x0) / (x1 - x0) * (W - pl - pr);
  const Y = y => pt + (1 - (y - y0) / (y1 - y0)) * (H - pt - pb);
  const pts = points.map((p, i) => [X(xs[i]), Y(ys[i])]);
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('');
  const area = `${line}L${pts[pts.length - 1][0].toFixed(1)},${H - pb}L${pts[0][0].toFixed(1)},${H - pb}Z`;
  const max = Math.max(...ys), min = Math.min(...ys);
  const iMax = ys.indexOf(max), last = pts.length - 1;
  const anchor = x => (x < 40 ? 'start' : x > W - 40 ? 'end' : 'middle');
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Évolution">
    <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--accent)" stop-opacity=".28"/><stop offset="1" stop-color="var(--accent)" stop-opacity="0"/></linearGradient></defs>
    <line x1="${pl}" x2="${W - pr}" y1="${Y(max)}" y2="${Y(max)}" stroke="var(--line)" stroke-dasharray="3 4"/>
    <line x1="${pl}" x2="${W - pr}" y1="${Y(min)}" y2="${Y(min)}" stroke="var(--line)" stroke-dasharray="3 4"/>
    <path d="${area}" fill="url(#g)"/>
    <path d="${line}" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
    ${pts.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="${i === last ? 4.5 : 2.5}" fill="${i === last ? 'var(--accent)' : 'var(--bg)'}" stroke="var(--accent)" stroke-width="1.5"/>`).join('')}
    ${iMax !== last ? `<text class="val" x="${pts[iMax][0]}" y="${pts[iMax][1] - 9}" text-anchor="${anchor(pts[iMax][0])}">${fmt(max)}</text>` : ''}
    <text class="val" x="${pts[last][0]}" y="${pts[last][1] - 10}" text-anchor="end">${fmt(ys[last])} ${unit}</text>
    <text x="${pl}" y="${H - 6}">${fmtDate(points[0].x)}</text>
    <text x="${W - pr}" y="${H - 6}" text-anchor="end">${fmtDate(points[last].x)}</text>
  </svg>`;
}

/* ---------- Vues ---------- */
/* Accueil : semaine, séance du jour en vedette, repères */
function startOfWeekDates() {
  const monday = new Date(todayISO() + 'T12:00').getTime() - dayIdx() * 864e5;
  return DAYS.map((_, i) => isoOf(monday + i * 864e5));
}

function homeWeek(dates) {
  const today = todayISO();
  return `<nav class="wk" aria-label="Ma semaine">${dates.map((d, i) => {
    const done = db.sessions.find(s => s.date === d);
    const planned = db.program[i].items.length > 0;
    const state = done ? 'séance faite' : planned ? 'séance prévue' : 'repos';
    return `<a href="${done ? '#/log/' + done.id : '#/day/' + i}" class="${done ? 'done' : planned ? 'planned' : ''} ${d === today ? 'now' : ''}" ${d === today ? 'aria-current="date"' : ''} aria-label="${DAYS[i]} : ${state}">
      <span>${DAYS_SHORT[i]}</span><b>${+d.slice(8)}</b><i>${done ? '✓' : ''}</i></a>`;
  }).join('')}</nav>`;
}

// Durée estimée : repos entre les séries + environ 45 s d'effort par série
function estimateMin(items) {
  const sets = items.reduce((n, it) => n + (num(it.sets) || 3), 0);
  return Math.max(5, Math.round(sets * (db.settings.rest + 45) / 300) * 5);
}

// Fleur de la semaine : elle fleurit au fil des séances, complète quand l'objectif est atteint
function flowerSVG(done, goal) {
  const per = goal ? Math.ceil(5 / goal) : 5;       // au moins 5 pétales, même avec peu de séances
  const n = goal ? goal * per : 5;
  const on = Math.min(n, done * per);
  const w = Math.min(1.15, 6.4 / n);
  const petal = (i, cls) => `<path class="${cls}" d="M0,-20 C${34 * w},-40 ${36 * w},-88 0,-94 C${-36 * w},-88 ${-34 * w},-40 0,-20z" transform="rotate(${i * 360 / n})"/>`;
  const all = Array.from({ length: n }, (_, i) => i);
  return `<svg class="flower" viewBox="-100 -100 200 200" role="img" aria-label="${goal ? `${done} séance${done > 1 ? 's' : ''} sur ${goal} cette semaine` : 'Aucune séance prévue'}">
    <defs><linearGradient id="petal" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="var(--petal-1)"/><stop offset="1" stop-color="var(--petal-2)"/></linearGradient></defs>
    ${all.filter(i => i >= on).map(i => petal(i, 'off')).join('')}${all.filter(i => i < on).map(i => petal(i, 'on')).join('')}
    <circle r="27" class="heart"/>${goal ? `<text y="7">${done}/${goal}</text>` : ''}
  </svg>`;
}

function heroHTML({ eyebrow, title, text, cta }) {
  const dates = startOfWeekDates();
  const done = new Set(db.sessions.filter(s => s.date >= dates[0] && s.date <= dates[6]).map(s => s.date)).size;
  return `<section class="hero-now">
    ${flowerSVG(done, db.program.filter(d => d.items.length).length)}
    <p class="eyebrow accent">${eyebrow}</p>
    <h2>${h(title)}</h2>
    <p class="hero-text">${text}</p>
    ${cta}
  </section>`;
}

function homeHero(dates) {
  const di = dayIdx();
  const day = db.program[di];
  const plural = (n, w) => `${n} ${w}${n > 1 ? 's' : ''}`;

  if (db.active) {
    const sets = db.active.entries.flatMap(e => e.sets);
    return [heroHTML({
      eyebrow: 'Séance en cours', title: db.active.title,
      text: sets.length ? `${sets.filter(s => s.done).length} séries validées sur ${sets.length}` : 'Ajoute ton premier exercice',
      cta: '<a class="btn primary" href="#/session">Reprendre la séance</a>',
    }), []];
  }

  const done = sortedSessions().find(s => s.date === dates[di]);
  if (done) {
    const st = sessionStats(done);
    return [heroHTML({
      eyebrow: 'C\'est fait pour aujourd\'hui', title: `Bravo ! ${done.title}`,
      text: [plural(st.sets, 'série'), st.vol ? `${Math.round(st.vol).toLocaleString('fr-FR')} kg soulevés` : '', done.duration ? `${done.duration} min` : ''].filter(Boolean).join(' · '),
      cta: `<a class="btn" href="#/log/${done.id}">Revoir ma séance</a>`,
    }), []];
  }

  if (day.items.length) return [heroHTML({
    eyebrow: 'Au programme aujourd\'hui', title: day.name || 'Séance',
    text: `${plural(day.items.length, 'exercice')} · environ ${estimateMin(day.items)} min`,
    cta: `<button class="btn primary" data-act="start" data-day="${di}">Commencer la séance</button>`,
  }), day.items];

  // Jour de repos : on montre la prochaine séance prévue
  const off = [1, 2, 3, 4, 5, 6].find(n => db.program[(di + n) % 7].items.length);
  if (off) {
    const ni = (di + off) % 7, next = db.program[ni];
    return [heroHTML({
      eyebrow: 'Repos aujourd\'hui', title: next.name || 'Séance',
      text: `Ta prochaine séance, ${off === 1 ? 'demain' : DAYS[ni].toLowerCase()} · environ ${estimateMin(next.items)} min`,
      cta: `<div class="btn-row"><a class="btn" href="#/day/${ni}">Voir la séance</a><button class="btn ghost" data-act="start" data-day="">Séance libre</button></div>`,
    }), next.items];
  }
  return [heroHTML({
    eyebrow: 'Ton programme est vide', title: 'Prépare ta semaine',
    text: 'Choisis tes jours et tes exercices, l\'app te guidera ensuite.',
    cta: '<div class="btn-row"><a class="btn primary" href="#/train">Mon programme</a><button class="btn ghost" data-act="start" data-day="">Séance libre</button></div>',
  }), []];
}

function sparkline(vals) {
  if (vals.length < 2) return '';
  const min = Math.min(...vals), span = Math.max(...vals) - min || 1;
  const pts = vals.map((v, i) => [4 + i / (vals.length - 1) * 64, 24 - (v - min) / span * 18]);
  const [lx, ly] = pts[pts.length - 1];
  return `<svg class="spark" viewBox="0 0 74 30" aria-hidden="true"><polyline points="${pts.map(p => p.map(v => v.toFixed(1)).join()).join(' ')}" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${lx}" cy="${ly.toFixed(1)}" r="3.5" fill="var(--accent)"/></svg>`;
}

function homeFacts() {
  const weights = db.body.entries.filter(e => e.weight != null).sort((a, b) => a.date.localeCompare(b.date));
  const w = weights[weights.length - 1];
  const last = sortedSessions().find(s => s.date !== todayISO());
  const food = FOODS[Math.floor(Date.parse(todayISO()) / 864e5) % FOODS.length];
  const rows = [];
  if (last) {
    const st = sessionStats(last);
    rows.push(`<a class="fact" href="#/log/${last.id}"><span class="grow"><small>Dernière séance, ${fmtDate(last.date)}</small><b>${h(last.title)}</b></span>
      <span class="fact-end">${st.vol ? `${Math.round(st.vol).toLocaleString('fr-FR')} kg` : `${st.sets} séries`}</span></a>`);
  }
  rows.push(w
    ? `<a class="fact" href="#/body"><span class="grow"><small>Mon poids, ${fmtDate(w.date)}</small><b>${fmt(w.weight)} kg</b></span>${sparkline(weights.slice(-8).map(e => e.weight))}</a>`
    : '<button class="fact" data-act="body-add"><span class="grow"><small>Mon poids</small><b>Noter ma première mesure</b></span><span class="fact-end">＋</span></button>');
  rows.push(`<button class="fact" data-act="food" data-id="${food[0]}"><span class="grow"><small>L'aliment du jour</small><b>${h(food[3])}</b></span><span class="fact-emoji">${food[2]}</span></button>`);
  return `<div class="facts">${rows.join('')}</div>`;
}

function renderHome() {
  const dates = startOfWeekDates();
  const [hero, items] = homeHero(dates);
  const meta = Cloud.user?.user_metadata || {};
  const first = (meta.given_name || meta.full_name || meta.name || '').trim().split(/\s+/)[0];
  const lastExp = db.settings.lastExport;
  const needBackup = !Cloud.user && db.sessions.length > 0 && (!lastExp || Date.now() - lastExp > 14 * 864e5);

  return `${topBar(first ? `Salut ${first}` : 'Salut', { sub: cap(fmtLong(todayISO())), right: `<a class="icon-btn" href="#/settings" aria-label="Réglages">${gear}</a>` })}
    ${needBackup ? '<div class="notice">💾 <span>Pense à faire une sauvegarde de tes données. <a href="#/settings">Exporter</a></span></div>' : ''}
    ${homeWeek(dates)}
    ${hero}
    ${items.length ? `<div class="lineup">${items.map(it => {
      const ex = exById(it.exId);
      return `<button data-act="ex-info" data-id="${ex.id}"><b>${h(ex.name)}</b><span>${h(it.sets || 3)} × ${h(it.reps || '–')}</span></button>`;
    }).join('')}</div>` : ''}
    ${homeFacts()}`;
}

function trainSeg(on) {
  return `<div class="seg">
    <a href="#/train" class="${on === 'program' ? 'on' : ''}">Programme</a>
    <a href="#/history" class="${on === 'history' ? 'on' : ''}">Historique</a>
    <a href="#/progress" class="${on === 'progress' ? 'on' : ''}">Progrès</a>
  </div>`;
}

function renderProgram() {
  const di = dayIdx();
  return `${topBar('Entraînement')}
    ${trainSeg('program')}
    ${db.program.map((d, i) => `<a class="card link ${i === di ? 'today' : ''}" href="#/day/${i}">
      <div class="row between">
        <p class="eyebrow ${i === di ? 'accent' : ''}" style="margin:0">${DAYS[i]}${i === di ? ' · aujourd\'hui' : ''}</p>
        <span class="muted small">${d.items.length ? d.items.length + ' exo' + (d.items.length > 1 ? 's' : '') : ''}</span>
      </div>
      <h3 style="margin-top:4px">${d.items.length ? h(d.name || 'Séance') : '<span class="muted" style="font-weight:500">Repos</span>'}</h3>
      ${d.items.length ? `<p class="muted small" style="margin:4px 0 0">${d.items.map(it => h(exById(it.exId).name)).join(' · ')}</p>` : ''}
    </a>`).join('')}
    <button class="btn ghost" data-act="start" data-day="" style="margin-top:4px">＋ Séance libre</button>`;
}

function renderDayEdit(i) {
  i = +i;
  const d = db.program[i];
  if (!d) return renderProgram();
  return `${topBar(DAYS[i], { backTo: '#/train', sub: 'Modifier le programme' })}
    <label class="field"><span>Nom de la séance</span>
      <input class="input" data-bind="dayname" data-day="${i}" value="${h(d.name)}" placeholder="Ex. Haut du corps, Jambes…"></label>
    <div class="card">
      ${d.items.map((it, j) => {
        const ex = exById(it.exId);
        return `<div class="plan-item">
          ${thumb(ex, 64)}
          <div class="grow">
            <div class="row" style="align-items:flex-start;gap:6px">
              <div class="name grow">${h(ex.name)}<small>${h(ex.muscle)}</small></div>
              <button class="mini-btn" data-act="item-up" data-day="${i}" data-i="${j}" aria-label="Monter">↑</button>
              <button class="mini-btn" data-act="item-del" data-day="${i}" data-i="${j}" aria-label="Retirer">✕</button>
            </div>
            <div class="row" style="gap:8px;margin-top:8px">
              <input class="input mini" inputmode="numeric" data-bind="item" data-day="${i}" data-i="${j}" data-f="sets" value="${h(it.sets)}" aria-label="Séries">
              <span class="times">séries ×</span>
              <input class="input mini" data-bind="item" data-day="${i}" data-i="${j}" data-f="reps" value="${h(it.reps)}" aria-label="Répétitions">
              <span class="times">reps</span>
            </div>
          </div>
        </div>`;
      }).join('') || '<p class="muted" style="margin:0;text-align:center">Jour de repos. Ajoute des exercices pour en faire un jour d\'entraînement.</p>'}
    </div>
    <div class="stack">
      <button class="btn" data-act="pick-ex" data-ctx="day:${i}">＋ Ajouter un exercice</button>
      ${d.items.length ? `<button class="btn primary" data-act="start" data-day="${i}">Commencer cette séance</button>` : ''}
    </div>`;
}

function setRowsHTML(entry, e, isLog) {
  const ex = exById(entry.exId);
  const [u1, u2] = units(ex);
  const last = isLog ? null : lastFor(entry.exId);
  return entry.sets.map((st, s) => {
    const ref = last ? (last.sets[s] || last.sets[last.sets.length - 1]) : null;
    const prev = entry.sets[s - 1];
    const phW = ref && ref.w != null ? fmt(ref.w) : prev && prev.w !== '' && prev.w != null ? fmt(num(prev.w)) : '';
    const phR = ref && ref.r != null ? ref.r : prev && prev.r !== '' && prev.r != null ? prev.r : (entry.target || '');
    const bind = isLog ? 'logset' : 'set';
    return `<div class="set-row ${st.done ? 'done' : ''}">
      <span class="idx">${s + 1}</span>
      <input inputmode="decimal" data-bind="${bind}" data-e="${e}" data-s="${s}" data-f="w" value="${h(isLog ? fmt(st.w) : st.w)}" placeholder="${h(phW)}" aria-label="${u1}">
      <input inputmode="decimal" data-bind="${bind}" data-e="${e}" data-s="${s}" data-f="r" value="${h(isLog ? (st.r ?? '') : st.r)}" placeholder="${h(phR)}" aria-label="${u2}">
      ${isLog ? `<button class="check" data-act="logset-del" data-e="${e}" data-s="${s}" aria-label="Supprimer la série">✕</button>`
              : `<button class="check" data-act="set-done" data-e="${e}" data-s="${s}" aria-label="Série faite">✓</button>`}
    </div>`;
  }).join('');
}

function renderSession() {
  const a = db.active;
  if (!a) { location.hash = '#/home'; return ''; }
  return `${topBar(a.title, { backTo: '#/home', sub: `<span data-elapsed="${a.startedAt}"></span>` })}
    ${a.entries.map((entry, e) => {
      const ex = exById(entry.exId);
      const [u1, u2] = units(ex);
      const last = lastFor(entry.exId);
      return `<section class="ex-card">
        <header>${thumb(ex, 64)}<h3>${h(ex.name)}${entry.target ? ` <span class="muted small" style="font-weight:500">· objectif ${h(entry.target)}</span>` : ''}
          <div class="last">${last ? `Dernière fois (${fmtDate(last.date)}) : <b>${setsText(last.sets)}</b>` : 'Première fois sur cet exercice'}</div></h3>
        </header>
        <div class="sets-head"><span>#</span><span>${u1}</span><span>${u2}</span><span></span></div>
        ${setRowsHTML(entry, e, false)}
        <div class="ex-actions">
          <button data-act="set-add" data-e="${e}">＋ Série</button>
          <button data-act="set-del" data-e="${e}" ${entry.sets.length ? '' : 'disabled'}>− Série</button>
          <button data-act="ex-del" data-e="${e}">Retirer</button>
        </div>
      </section>`;
    }).join('') || '<div class="empty"><span class="emoji">🏋️</span>Ajoute ton premier exercice.</div>'}
    <div class="stack">
      <button class="btn" data-act="pick-ex" data-ctx="session">＋ Ajouter un exercice</button>
      <button class="btn primary" data-act="finish">Terminer la séance</button>
      <button class="btn danger" data-act="abandon">Abandonner</button>
    </div>`;
}

function sessionStats(s) {
  let sets = 0, vol = 0;
  for (const e of s.entries) for (const st of e.sets) { sets++; if (st.w != null && st.r != null && exById(e.exId).muscle !== 'Cardio') vol += st.w * st.r; }
  return { sets, vol };
}

function renderHistory() {
  const list = sortedSessions();
  return `${topBar('Entraînement')}
    ${trainSeg('history')}
    ${list.length ? list.map(s => {
      const st = sessionStats(s);
      return `<a class="card link" href="#/log/${s.id}">
        <p class="eyebrow" style="margin:0 0 2px">${cap(fmtDate(s.date, { weekday: 'long', day: 'numeric', month: 'long' }))}</p>
        <h3>${h(s.title)}</h3>
        <div class="meta" style="margin:6px 0 0"><span><b>${s.entries.length}</b> exos</span><span><b>${st.sets}</b> séries</span>${st.vol ? `<span><b>${Math.round(st.vol).toLocaleString('fr-FR')}</b> kg soulevés</span>` : ''}${s.duration ? `<span><b>${s.duration}</b> min</span>` : ''}</div>
      </a>`;
    }).join('') : '<div class="empty"><span class="emoji">📒</span>Pas encore de séance enregistrée.<br>Lance ta première depuis l\'accueil !</div>'}`;
}

function renderLog(id) {
  const s = db.sessions.find(x => x.id === id);
  if (!s) return renderHistory();
  return `${topBar(s.title, { backTo: '#/history', sub: s.duration ? `${s.duration} min` : '' })}
    <label class="field"><span>Date</span><input class="input" type="date" data-bind="logdate" data-id="${s.id}" value="${s.date}"></label>
    ${s.entries.map((entry, e) => {
      const ex = exById(entry.exId);
      const [u1, u2] = units(ex);
      return `<section class="ex-card">
        <header><h3>${h(ex.name)}</h3></header>
        <div class="sets-head"><span>#</span><span>${u1}</span><span>${u2}</span><span></span></div>
        ${setRowsHTML(entry, e, true)}
      </section>`;
    }).join('')}
    <p class="muted small" style="text-align:center">Les modifications sont enregistrées automatiquement.</p>
    <button class="btn danger" data-act="log-del" data-id="${s.id}">Supprimer cette séance</button>`;
}

function renderProgressList() {
  const stats = new Map();
  for (const s of db.sessions) for (const e of s.entries) {
    const cur = stats.get(e.exId) || { n: 0, best: null, last: '' };
    cur.n++;
    for (const st of e.sets) if (st.w != null && (cur.best == null || st.w > cur.best)) cur.best = st.w;
    if (s.date > cur.last) cur.last = s.date;
    stats.set(e.exId, cur);
  }
  const rows = [...stats.entries()].sort((a, b) => b[1].last.localeCompare(a[1].last));
  return `${topBar('Entraînement')}
    ${trainSeg('progress')}
    ${rows.length ? `<div class="card">${rows.map(([id, st]) => {
      const ex = exById(id);
      return `<a class="ex-line" href="#/exercise/${id}">${thumbImg(ex, 44)}
        <div class="name">${h(ex.name)}<small>${st.n} séance${st.n > 1 ? 's' : ''} · dernière le ${fmtDate(st.last)}</small></div>
        ${st.best != null ? `<span class="num"><b>${fmt(st.best)}</b> <span class="muted small">${units(ex)[0]} max</span></span>` : ''}
        <span class="muted">›</span>
      </a>`;
    }).join('')}</div>` : '<div class="empty"><span class="emoji">📈</span>Tes progrès par exercice apparaîtront ici après tes premières séances.</div>'}`;
}

function renderExercise(id) {
  const ex = exById(id);
  const [u1, u2] = units(ex);
  const hist = [];
  for (const s of [...db.sessions].sort((a, b) => a.date.localeCompare(b.date) || a.startedAt - b.startedAt)) {
    const e = s.entries.find(x => x.exId === id);
    if (e && e.sets.length) hist.push({ date: s.date, sets: e.sets, sid: s.id });
  }
  const useW = hist.some(x => x.sets.some(st => st.w != null));
  const points = hist.map(x => ({ x: x.date, y: Math.max(...x.sets.map(st => (useW ? st.w : st.r) ?? 0)) }));
  const best = points.length ? Math.max(...points.map(p => p.y)) : null;
  const first = points[0]?.y, lastV = points[points.length - 1]?.y;
  return `${topBar(ex.name, { backTo: '#/progress', sub: ex.muscle })}
    ${machineHTML(ex)}
    <div class="stats">
      <div class="stat"><b>${best != null ? fmt(best) : '–'}</b><span>record (${useW ? u1 : u2})</span></div>
      <div class="stat"><b>${points.length > 1 ? (lastV - first >= 0 ? '+' : '') + fmt(lastV - first) + `<small style="font-size:15px"> ${useW ? u1 : u2}</small>` : '–'}</b><span>depuis le début</span></div>
    </div>
    <div class="card">
      <h3>${useW ? `Charge max par séance (${u1})` : `Meilleure série (${u2})`}</h3>
      ${chart(points, useW ? u1 : u2)}
    </div>
    <p class="section-title">Détail</p>
    <div class="card">${[...hist].reverse().map(x => `<a class="ex-line" href="#/log/${x.sid}">
      <div class="name">${cap(fmtDate(x.date, { weekday: 'short', day: 'numeric', month: 'short' }))}<small>${setsText(x.sets)}</small></div><span class="muted">›</span></a>`).join('')}</div>`;
}

/* ---------- Alimentation : guide des aliments ---------- */
const ff = { q: '', cat: null, moment: null };
const foodById = id => FOODS.find(f => f[0] === id);

function foodSeg(on) {
  return `<div class="seg">
    <a href="#/food" class="${on === 'food' ? 'on' : ''}">Aliments</a>
    <a href="#/tips" class="${on === 'tips' ? 'on' : ''}">Conseils</a>
    <a href="#/recipes" class="${on === 'recipes' ? 'on' : ''}">Mes recettes</a>
  </div>`;
}

function foodListHTML() {
  const q = ff.q.trim().toLowerCase();
  const list = FOODS
    .filter(f => !ff.cat || f[1] === ff.cat)
    .filter(f => !ff.moment || f[11].includes(ff.moment))
    .filter(f => !q || (f[3] + ' ' + f[4] + ' ' + f[10].join(' ')).toLowerCase().includes(q));
  if (!list.length) return '<div class="empty"><span class="emoji">🔎</span>Aucun aliment ne correspond.</div>';
  return FOOD_CATS.map(([cid, label, emoji, desc]) => {
    const g = list.filter(f => f[1] === cid);
    if (!g.length) return '';
    return `<p class="section-title">${emoji} ${label}</p>
      ${ff.cat ? `<p class="muted small" style="margin:-4px 4px 10px">${desc}</p>` : ''}
      ${g.map(f => `<button class="food-card" data-act="food" data-id="${f[0]}">
        <span class="food-emoji">${f[2]}</span>
        <span class="grow">
          <b>${h(f[3])}</b>
          <span class="muted small">${h(f[4])}</span>
          <span class="food-macros">${f[5] ? `<span><b>${fmt(f[5])} g</b> prot.</span>` : ''}<span><b>${f[6]}</b> kcal</span><span class="muted">/ 100 g</span></span>
        </span>
        <span class="muted">›</span>
      </button>`).join('')}`;
  }).join('');
}

function renderFood() {
  return `${topBar('Alimentation', { sub: 'Les bons aliments pour progresser' })}
    ${foodSeg('food')}
    <div class="search">
      <svg viewBox="0 0 24 24"><path d="M10 3a7 7 0 0 1 5.6 11.2l5.1 5.1-1.4 1.4-5.1-5.1A7 7 0 1 1 10 3zm0 2a5 5 0 1 0 0 10 5 5 0 0 0 0-10z"/></svg>
      <input class="input" type="search" data-bind="fsearch" value="${h(ff.q)}" placeholder="Rechercher un aliment…">
    </div>
    <div class="scroll-x" style="margin-bottom:6px">
      ${FOOD_CATS.map(([id, label, emoji]) => `<button class="chip ${ff.cat === id ? 'on' : ''}" data-act="fcat" data-id="${id}">${emoji} ${label}</button>`).join('')}
    </div>
    <div class="scroll-x">
      ${MOMENTS.map(m => `<button class="chip ${ff.moment === m ? 'on' : ''}" data-act="fmoment" data-id="${m}">${m}</button>`).join('')}
    </div>
    <div id="food-list">${foodListHTML()}</div>
    <p class="muted small" style="text-align:center;margin-top:20px">Conseils généraux, valeurs approximatives. Pour un suivi personnalisé, demande l'avis d'un·e diététicien·ne.</p>`;
}

function openFood(id) {
  const f = foodById(id);
  if (!f) return;
  const [, cat, emoji, name, pitch, prot, kcal, basis, portion, benefits, ideas, moments] = f;
  const c = FOOD_CATS.find(x => x[0] === cat);
  openSheet(`<div class="food-head"><span class="food-emoji big">${emoji}</span><div><h2 style="margin:0">${h(name)}</h2><p class="muted small" style="margin:2px 0 0">${c[2]} ${c[1]}</p></div></div>
    <p style="margin:14px 0">${h(pitch)}</p>
    <div class="big-meta">
      <div><b>${fmt(prot)}</b><span>g protéines</span></div>
      <div><b>${kcal}</b><span>kcal</span></div>
      <div><b style="font-size:14px;line-height:1.3;padding:3px 0">${h(portion)}</b><span>portion</span></div>
    </div>
    <p class="muted small" style="margin:-8px 2px 12px">Valeurs pour 100 g${basis ? ' (' + h(basis) + ')' : ''}.</p>
    ${moments.length ? `<div class="chips" style="margin-bottom:6px">${moments.map(m => `<span class="chip">${m}</span>`).join('')}</div>` : ''}
    <p class="section-title">Pourquoi c'est bien</p>
    <ul class="machine-tips" style="color:var(--text)">${benefits.map(x => `<li>${h(x)}</li>`).join('')}</ul>
    <p class="section-title">Idées pour le manger</p>
    <div class="chips">${ideas.map(x => `<span class="chip">${h(x)}</span>`).join('')}</div>`);
}

function renderTips() {
  return `${topBar('Alimentation', { sub: 'Les bases pour bien manger' })}
    ${foodSeg('tips')}
    ${FOOD_TIPS.map(([emoji, title, text, points]) => `<div class="card tip-card">
      <div class="row" style="gap:12px;align-items:flex-start">
        <span class="food-emoji">${emoji}</span>
        <div class="grow"><h3>${h(title)}</h3><p class="muted small" style="margin:4px 0 8px">${h(text)}</p>
          <ul class="machine-tips" style="color:var(--text);margin:0">${points.map(p => `<li>${h(p)}</li>`).join('')}</ul></div>
      </div>
    </div>`).join('')}
    <p class="muted small" style="text-align:center;margin-top:16px">Conseils généraux, pas un avis médical.</p>`;
}

/* ---------- Mes recettes ---------- */
const rf = { q: '', tags: new Set(), fav: false };

function recipeListHTML() {
  const q = rf.q.trim().toLowerCase();
  const list = db.recipes
    .filter(r => !rf.fav || r.fav)
    .filter(r => [...rf.tags].every(t => r.tags.includes(t)))
    .filter(r => !q || r.title.toLowerCase().includes(q) || r.ingredients.some(i => i.toLowerCase().includes(q)))
    .sort((a, b) => (b.fav - a.fav) || a.title.localeCompare(b.title, 'fr'));
  if (!list.length) return '<div class="empty"><span class="emoji">🥗</span>Aucune recette ne correspond.</div>';
  return list.map(r => `<a class="recipe-card" href="#/recipe/${r.id}">
    <h3><span>${h(r.title)}</span>${r.fav ? '<span class="star" style="flex:none">★</span>' : ''}</h3>
    <div class="meta">${r.time ? `<span>⏱ <b>${r.time}</b> min</span>` : ''}${r.kcal ? `<span><b>${r.kcal}</b> kcal</span>` : ''}${r.protein ? `<span><b>${r.protein}</b> g prot.</span>` : ''}</div>
    <div class="chips">${r.tags.map(t => `<span class="chip">${h(t)}</span>`).join('')}</div>
  </a>`).join('');
}

function renderRecipes() {
  if (!db.recipes.length) return `${topBar('Alimentation', { sub: 'Tes recettes à toi' })}
    ${foodSeg('recipes')}
    <div class="empty"><span class="emoji">📝</span>Tu n'as pas encore de recette.<br>Note ici les plats que tu aimes cuisiner.</div>
    <a class="btn primary" href="#/recipe-edit/new">＋ Ajouter une recette</a>`;
  return `${topBar('Alimentation', { sub: `${db.recipes.length} recette${db.recipes.length > 1 ? 's' : ''}`, right: '<a class="icon-btn accent" href="#/recipe-edit/new" aria-label="Ajouter une recette">＋</a>' })}
    ${foodSeg('recipes')}
    <div class="search">
      <svg viewBox="0 0 24 24"><path d="M10 3a7 7 0 0 1 5.6 11.2l5.1 5.1-1.4 1.4-5.1-5.1A7 7 0 1 1 10 3zm0 2a5 5 0 1 0 0 10 5 5 0 0 0 0-10z"/></svg>
      <input class="input" type="search" data-bind="rsearch" value="${h(rf.q)}" placeholder="Rechercher un plat, un ingrédient…">
    </div>
    <div class="scroll-x">
      <button class="chip ${rf.fav ? 'on' : ''}" data-act="rfav">★ Favoris</button>
      ${TAGS.map(t => `<button class="chip ${rf.tags.has(t) ? 'on' : ''}" data-act="rtag" data-tag="${h(t)}">${h(t)}</button>`).join('')}
    </div>
    <div id="recipe-list">${recipeListHTML()}</div>`;
}

function renderRecipe(id) {
  const r = db.recipes.find(x => x.id === id);
  if (!r) return renderRecipes();
  return `${topBar(r.title, { backTo: '#/recipes', right: `<button class="icon-btn" data-act="fav" data-id="${r.id}" aria-label="Favori" style="color:var(--accent)">${r.fav ? '★' : '☆'}</button>` })}
    <div class="big-meta">
      <div><b>${r.time || '–'}</b><span>minutes</span></div>
      <div><b>${r.kcal || '–'}</b><span>kcal</span></div>
      <div><b>${r.protein || '–'}</b><span>g protéines</span></div>
    </div>
    ${r.tags.length ? `<div class="chips" style="margin-bottom:6px">${r.tags.map(t => `<span class="chip">${h(t)}</span>`).join('')}</div>` : ''}
    ${r.ingredients.length ? `<p class="section-title">Ingrédients</p><div class="card"><ul class="ing">${r.ingredients.map(i => `<li data-act="ing">${h(i)}</li>`).join('')}</ul></div>` : ''}
    ${r.steps.length ? `<p class="section-title">Préparation</p><div class="card"><ol class="steps">${r.steps.map(s => `<li>${h(s)}</li>`).join('')}</ol></div>` : ''}
    ${r.notes ? `<p class="section-title">Notes</p><div class="card" style="white-space:pre-wrap">${h(r.notes)}</div>` : ''}
    <div class="btn-row" style="margin-top:16px">
      <a class="btn" href="#/recipe-edit/${r.id}">Modifier</a>
      <button class="btn danger" data-act="recipe-del" data-id="${r.id}">Supprimer</button>
    </div>`;
}

function renderRecipeEdit(id) {
  const isNew = id === 'new';
  const r = isNew ? { title: '', tags: [], time: '', kcal: '', protein: '', ingredients: [], steps: [], notes: '' } : db.recipes.find(x => x.id === id);
  if (!r) return renderRecipes();
  return `${topBar(isNew ? 'Nouvelle recette' : 'Modifier', { backTo: isNew ? '#/recipes' : '#/recipe/' + id })}
    <form id="recipe-form" data-id="${isNew ? '' : h(id)}">
      <label class="field"><span>Nom du plat *</span><input class="input" name="title" required value="${h(r.title)}" placeholder="Ex. Poke bowl saumon"></label>
      <div class="grid-3">
        <label class="field"><span>Temps (min)</span><input class="input" name="time" inputmode="numeric" value="${h(r.time)}"></label>
        <label class="field"><span>Calories</span><input class="input" name="kcal" inputmode="numeric" value="${h(r.kcal)}"></label>
        <label class="field"><span>Protéines (g)</span><input class="input" name="protein" inputmode="numeric" value="${h(r.protein)}"></label>
      </div>
      <div class="field"><span class="muted small" style="display:block;margin:0 0 8px 2px">Catégories</span>
        <div class="chips">${TAGS.map(t => `<button type="button" class="chip ${r.tags.includes(t) ? 'on' : ''}" data-act="ftag" data-tag="${h(t)}">${h(t)}</button>`).join('')}</div>
      </div>
      <label class="field" style="margin-top:14px"><span>Ingrédients (un par ligne)</span><textarea class="input" name="ingredients" placeholder="150 g de poulet&#10;1 avocat&#10;…">${h(r.ingredients.join('\n'))}</textarea></label>
      <label class="field"><span>Étapes (une par ligne)</span><textarea class="input" name="steps" placeholder="Faire cuire le riz&#10;…">${h(r.steps.join('\n'))}</textarea></label>
      <label class="field"><span>Notes</span><textarea class="input" name="notes" style="min-height:70px" placeholder="Variantes, astuces, où acheter…">${h(r.notes)}</textarea></label>
      <button class="btn primary" type="submit">Enregistrer</button>
    </form>`;
}

/* ---------- Corps ---------- */
let bodyMetric = 'weight';

function bmiInfo(bmi) {
  if (bmi < 18.5) return ['Poids insuffisant', 'var(--info)'];
  if (bmi < 25) return ['Corpulence normale', 'var(--good)'];
  if (bmi < 30) return ['Surpoids', 'var(--warn)'];
  return ['Obésité', 'var(--danger)'];
}

function renderBody() {
  const entries = [...db.body.entries].sort((a, b) => a.date.localeCompare(b.date));
  const withW = entries.filter(e => e.weight != null);
  const cur = withW[withW.length - 1];
  const first = withW[0];
  const hgt = db.body.height;
  const bmi = cur && hgt ? cur.weight / ((hgt / 100) ** 2) : null;
  const available = METRICS.filter(([k]) => entries.some(e => e[k] != null));
  if (!available.find(([k]) => k === bodyMetric) && available.length) bodyMetric = available[0][0];
  const m = METRICS.find(([k]) => k === bodyMetric);
  const points = entries.filter(e => e[bodyMetric] != null).map(e => ({ x: e.date, y: e[bodyMetric] }));
  const delta = cur && first && cur !== first ? cur.weight - first.weight : null;

  let bmiHTML = '';
  if (bmi) {
    const [label, color] = bmiInfo(bmi);
    const pos = Math.min(100, Math.max(0, (bmi - 15) / 20 * 100)); // échelle 15 → 35
    bmiHTML = `<div class="card">
      <div class="row between"><h3>IMC</h3><span style="color:${color};font-weight:600;font-size:14px">${label}</span></div>
      <div style="font-size:30px;font-weight:800;letter-spacing:-.02em" class="num">${fmt(bmi)}</div>
      <div class="bmi-bar"><i style="left:${pos}%"></i></div>
      <div class="bmi-scale"><span>15</span><span>18,5</span><span>25</span><span>30</span><span>35</span></div>
      <p class="muted small" style="margin:10px 0 0">Indicateur général : il ne distingue pas muscle et graisse, les mensurations sont souvent plus parlantes quand on fait de la muscu.</p>
    </div>`;
  }

  return `${topBar('Mon corps', { right: '<button class="icon-btn accent" data-act="body-add" aria-label="Nouvelle mesure">＋</button>' })}
    <div class="stats">
      <div class="stat"><b>${cur ? fmt(cur.weight) + '<small style="font-size:15px"> kg</small>' : '–'}</b><span>${cur ? 'au ' + fmtDate(cur.date) : 'poids actuel'}</span></div>
      <div class="stat"><b class="delta ${delta == null ? '' : delta < 0 ? 'down' : 'up'}">${delta == null ? '–' : (delta > 0 ? '+' : '') + fmt(delta) + '<small style="font-size:15px"> kg</small>'}</b><span>${first && delta != null ? 'depuis le ' + fmtDate(first.date) : 'évolution'}</span></div>
    </div>
    <div class="card">
      <label class="row between" style="gap:12px"><span><b>Ma taille</b><br><span class="muted small">pour calculer l'IMC</span></span>
        <span class="row" style="gap:6px"><input class="input mini" style="width:76px" inputmode="numeric" data-bind="height" value="${hgt ?? ''}" placeholder="165"><span class="muted">cm</span></span></label>
    </div>
    ${bmiHTML}
    <div class="card">
      <h3>Évolution</h3>
      ${available.length > 1 ? `<div class="scroll-x" style="margin-top:10px;margin-bottom:0">${available.map(([k, l]) => `<button class="chip ${k === bodyMetric ? 'on' : ''}" data-act="metric" data-m="${k}">${l}</button>`).join('')}</div>` : ''}
      ${entries.length ? chart(points, m[2]) : '<div class="chart-empty">Ajoute ta première mesure avec le bouton ＋</div>'}
    </div>
    ${entries.length ? `<p class="section-title">Historique</p><div class="card">${[...entries].reverse().map(e => `
      <button class="entry" data-act="body-edit" data-id="${e.id}">
        <div class="grow"><b>${cap(fmtDate(e.date, { day: 'numeric', month: 'long', year: 'numeric' }))}</b>
          <div class="muted small">${METRICS.filter(([k]) => e[k] != null).map(([k, l, u]) => `${l} ${fmt(e[k])} ${u}`).join(' · ')}${e.note ? ' · ' + h(e.note) : ''}</div></div>
        <span class="muted">›</span>
      </button>`).join('')}</div>` : ''}`;
}

function openBodySheet(id) {
  const e = id ? db.body.entries.find(x => x.id === id) : { date: todayISO() };
  openSheet(`<h2>${id ? 'Modifier la mesure' : 'Nouvelle mesure'}</h2>
    <form id="body-form" data-id="${id || ''}">
      <label class="field"><span>Date</span><input class="input" type="date" name="date" value="${e.date}" required></label>
      <label class="field"><span>Poids (kg)</span><input class="input" name="weight" inputmode="decimal" value="${fmt(e.weight)}" placeholder="Ex. 62,5"></label>
      <p class="muted small" style="margin:-4px 2px 10px">Mensurations (facultatif, en cm)</p>
      <div class="grid-2">
        ${METRICS.slice(1).map(([k, l]) => `<label class="field"><span>${l}</span><input class="input" name="${k}" inputmode="decimal" value="${fmt(e[k])}"></label>`).join('')}
      </div>
      <label class="field"><span>Note</span><input class="input" name="note" value="${h(e.note || '')}" placeholder="Ex. après les vacances"></label>
      <button class="btn primary" type="submit">Enregistrer</button>
      ${id ? `<button class="btn danger" type="button" data-act="body-del" data-id="${id}" style="margin-top:10px">Supprimer</button>` : ''}
    </form>`);
}

/* ---------- Compte ---------- */
const google = '<svg viewBox="0 0 24 24" width="20" height="20"><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.7z"/><path fill="#34A853" d="M12 24c3.2 0 6-1.1 7.9-2.9l-3.9-3c-1 .7-2.4 1.2-4 1.2-3.1 0-5.7-2.1-6.6-4.9h-4v3.1A12 12 0 0 0 12 24z"/><path fill="#FBBC05" d="M5.4 14.4a7.2 7.2 0 0 1 0-4.7V6.6h-4a12 12 0 0 0 0 10.8z"/><path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.4 6.6l4 3.1C6.3 6.9 8.9 4.8 12 4.8z"/></svg>';

const needsAuth = () => Cloud.enabled && !Cloud.user && !db.settings.localOnly;

function renderAuth() {
  return `<div class="auth">
    <img src="icons/icon.svg" alt="" class="auth-logo">
    <h1>Séance</h1>
    <p class="muted">Ton carnet de sport : programme, séances, progrès et alimentation.</p>
    <div class="auth-points">
      <span>☁️ Données sauvegardées sur ton compte</span>
      <span>📱 Retrouve-les sur tous tes appareils</span>
      <span>🏋️ Marche même sans réseau à la salle</span>
    </div>
    <button class="btn google" data-act="login">${google}<span>Continuer avec Google</span></button>
    <button class="btn ghost sm" data-act="local-only" style="margin:14px auto 0">Utiliser sans compte (sur ce téléphone uniquement)</button>
  </div>`;
}

function syncLabel() {
  return { idle: '✅ Synchronisé', syncing: '🔄 Synchronisation…', offline: '📴 Hors-ligne : envoi au retour du réseau', error: '⚠️ Erreur de synchronisation, nouvel essai bientôt' }[Cloud.status];
}

function accountCard() {
  if (!Cloud.enabled) return '';
  const u = Cloud.user;
  if (!u) return `<div class="card"><h3>Compte</h3>
    <p class="muted small" style="margin:4px 0 12px">Connecte-toi pour sauvegarder tes données en ligne et les retrouver partout.</p>
    <button class="btn google" data-act="login">${google}<span>Continuer avec Google</span></button></div>`;
  const m = u.user_metadata || {};
  return `<div class="card">
    <div class="row" style="gap:12px">
      ${m.avatar_url ? `<img src="${h(m.avatar_url)}" alt="" class="avatar" referrerpolicy="no-referrer">` : ''}
      <div class="grow"><h3>${h(m.full_name || m.name || 'Mon compte')}</h3><p class="muted small" style="margin:2px 0 0">${h(u.email || '')}</p></div>
    </div>
    <p class="small" id="sync-status" style="margin:12px 0">${syncLabel()}</p>
    <button class="btn ghost" data-act="logout">Se déconnecter</button>
  </div>`;
}

/* ---------- Réglages ---------- */
function themeCard() {
  const cur = Themes.current();
  return `<div class="card">
    <h3>Coloris</h3>
    <p class="muted small" style="margin:4px 0 14px">Choisis l'ambiance de ton app.</p>
    <div class="themes">${Object.entries(Themes.list).map(([id, t]) => `<button class="theme-opt ${id === cur ? 'on' : ''}" data-act="set-theme" data-id="${id}" aria-pressed="${id === cur}">
      <i style="background:${t.bg};--dot:linear-gradient(135deg, ${t.grad[0]}, ${t.grad[1]})"></i>${h(t.name)}</button>`).join('')}</div>
  </div>`;
}

function renderSettings() {
  const le = db.settings.lastExport;
  return `${topBar('Réglages', { backTo: '#/home' })}
    ${accountCard()}
    ${themeCard()}
    <div class="card">
      <h3>Temps de repos par défaut</h3>
      <p class="muted small" style="margin:4px 0 12px">Le minuteur se lance quand tu valides une série.</p>
      <div class="chips">${[45, 60, 90, 120, 180].map(s => `<button class="chip ${db.settings.rest === s ? 'on' : ''}" data-act="set-rest" data-sec="${s}">${mmss(s)}</button>`).join('')}</div>
    </div>
    <div class="card">
      <h3>Sauvegarde</h3>
      <p class="muted small" style="margin:4px 0 12px">${Cloud.user ? 'Tes données sont déjà sauvegardées sur ton compte. Tu peux aussi en garder une copie dans un fichier.' : 'Tes données sont uniquement sur ce téléphone. Exporte-les régulièrement (dans Fichiers, Drive…) pour ne rien perdre si tu changes de téléphone ou vides ton navigateur.'}<br>
      Dernier export : <b style="color:var(--text)">${le ? new Date(le).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : 'jamais'}</b></p>
      <div class="stack">
        <button class="btn primary" data-act="export">Exporter mes données</button>
        <button class="btn" data-act="import">Importer une sauvegarde</button>
      </div>
    </div>
    <div class="card">
      <h3>Zone sensible</h3>
      <p class="muted small" style="margin:4px 0 12px">Efface tout (séances, recettes, mesures) et remet l'app à zéro.</p>
      <button class="btn danger" data-act="reset">Tout effacer</button>
    </div>
    <p class="muted small" style="text-align:center">${db.sessions.length} séances · ${db.recipes.length} recettes · ${db.body.entries.length} mesures</p>`;
}

/* ---------- Picker d'exercices ---------- */
let pickCtx = null;

function pickerListHTML(q = '') {
  q = q.trim().toLowerCase();
  const list = db.exercises.filter(e => !q || e.name.toLowerCase().includes(q));
  if (!list.length) return '<p class="muted small" style="margin:10px 2px">Aucun résultat : crée-le ci-dessous 👇</p>';
  return MUSCLES.map(m => {
    const g = list.filter(e => e.muscle === m).sort((a, b) => a.name.localeCompare(b.name, 'fr'));
    return g.length ? `<p class="pick-group">${m}</p>${g.map(e => `<button class="pick" data-act="pick" data-id="${e.id}">${thumbImg(e)}<span>${h(e.name)}</span></button>`).join('')}` : '';
  }).join('');
}

function openPicker(ctx) {
  pickCtx = ctx;
  openSheet(`<h2>Choisir un exercice</h2>
    <input class="input" type="search" data-bind="psearch" placeholder="Rechercher…">
    <div id="pick-list">${pickerListHTML()}</div>
    <p class="pick-group" style="margin-top:22px">Nouvel exercice</p>
    <div class="stack">
      <input class="input" id="new-ex-name" placeholder="Nom de l'exercice">
      <select class="input" id="new-ex-muscle">${MUSCLES.map(m => `<option>${m}</option>`).join('')}</select>
      <button class="btn" data-act="pick-create">Créer et ajouter</button>
    </div>`);
}

function choose(exId) {
  if (pickCtx === 'session' && db.active) {
    db.active.entries.push(newEntry(exId));
  } else if (pickCtx && pickCtx.startsWith('day:')) {
    db.program[+pickCtx.slice(4)].items.push({ exId, sets: 3, reps: '10' });
  }
  save();
  closeSheet();
  render();
  window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
}

/* ---------- Séance : logique ---------- */
function newEntry(exId, n, reps) {
  const last = lastFor(exId);
  const count = num(n) || (last ? last.sets.length : 3);
  return { exId, target: reps || '', sets: Array.from({ length: Math.min(count, 20) }, () => ({ w: '', r: '', done: false })) };
}

function startSession(di) {
  if (db.active && !confirm('Une séance est déjà en cours. La remplacer par une nouvelle ?')) { location.hash = '#/session'; return; }
  const day = di === '' ? null : db.program[+di];
  db.active = {
    id: uid(),
    date: todayISO(),
    startedAt: Date.now(),
    title: day ? (day.name || DAYS[+di]) : 'Séance libre',
    entries: day ? day.items.map(it => newEntry(it.exId, it.sets, it.reps)) : [],
  };
  save();
  location.hash = '#/session';
}

function toggleSet(e, s) {
  const entry = db.active.entries[e];
  const st = entry.sets[s];
  if (st.done) { st.done = false; save(); render(); return; }
  // Si les champs sont vides, on reprend les valeurs suggérées (placeholder)
  const row = $(`input[data-bind="set"][data-e="${e}"][data-s="${s}"][data-f="w"]`).closest('.set-row');
  const [iw, ir] = row.querySelectorAll('input');
  if (st.w === '' && iw.placeholder) st.w = iw.placeholder;
  if (st.r === '' && ir.placeholder) st.r = String(num(ir.placeholder) ?? '');
  if (st.w === '' && st.r === '') { toast('Indique le poids ou les répétitions'); return; }
  st.done = true;
  save();
  render();
  startRest();
}

function finishSession() {
  const a = db.active;
  const entries = a.entries
    .map(e => ({ exId: e.exId, sets: e.sets.filter(s => s.done || s.w !== '' || s.r !== '').map(s => ({ w: num(s.w), r: num(s.r) })) }))
    .filter(e => e.sets.length);
  if (!entries.length) {
    if (confirm('Aucune série remplie. Abandonner la séance ?')) { db.active = null; save(); location.hash = '#/home'; }
    return;
  }
  const prs = [];
  for (const e of entries) {
    const prev = bestFor(e.exId);
    const max = Math.max(...e.sets.map(s => s.w ?? 0));
    if (prev > 0 && max > prev && exById(e.exId).muscle !== 'Cardio') prs.push(`${exById(e.exId).name} ${fmt(max)} kg`);
  }
  const session = { id: a.id, date: a.date, startedAt: a.startedAt, title: a.title, duration: Math.max(1, Math.round((Date.now() - a.startedAt) / 60000)), entries };
  db.sessions.push(session);
  db.active = null;
  save();
  stopRest(false);
  toast(prs.length ? `🎉 Nouveau record : ${prs.join(', ')}` : 'Séance enregistrée 💪', prs.length ? 4000 : 2200);
  location.hash = '#/log/' + session.id;
}

/* ---------- Minuteur de repos ---------- */
const rest = { end: 0, total: 0, iv: null };
let audioCtx;

function startRest(sec = db.settings.rest) {
  rest.total = sec;
  rest.end = Date.now() + sec * 1000;
  clearInterval(rest.iv);
  rest.iv = setInterval(tickRest, 250);
  tickRest();
  try { audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)(); audioCtx.resume(); } catch (e) {}
}
function tickRest() {
  const el = $('#rest');
  const left = Math.ceil((rest.end - Date.now()) / 1000);
  if (left <= 0) return stopRest(true);
  el.hidden = false;
  $('.rest-time', el).textContent = mmss(left);
  $('.rest-bar', el).style.transform = `scaleX(${Math.min(1, left / rest.total)})`;
}
function stopRest(finished) {
  clearInterval(rest.iv);
  rest.iv = null;
  const el = $('#rest');
  if (!finished) { el.hidden = true; return; }
  $('.rest-time', el).textContent = 'Go !';
  $('.rest-bar', el).style.transform = 'scaleX(0)';
  el.classList.add('ding');
  if (navigator.vibrate) navigator.vibrate([250, 120, 250]);
  beep();
  setTimeout(() => { el.hidden = true; el.classList.remove('ding'); }, 1800);
}
function beep() {
  try {
    const ctx = audioCtx; if (!ctx) return;
    [0, 0.22].forEach(t => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = 880; o.connect(g); g.connect(ctx.destination);
      g.gain.setValueAtTime(0.0001, ctx.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.3, ctx.currentTime + t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t + 0.18);
      o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 0.2);
    });
  } catch (e) {}
}

/* ---------- Sheet & toast ---------- */
function openSheet(html) {
  $('#sheet').innerHTML = html;
  $('#sheet-wrap').hidden = false;
  $('#sheet').scrollTop = 0;
}
function closeSheet() { $('#sheet-wrap').hidden = true; $('#sheet').innerHTML = ''; startDiagrams(); }

let toastT;
function toast(msg, ms = 2200) {
  const t = $('#toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toastT);
  toastT = setTimeout(() => { t.hidden = true; }, ms);
}

/* ---------- Export / import ---------- */
async function exportData() {
  const json = JSON.stringify({ ...db, active: null }, null, 1);
  const name = `seance-sauvegarde-${todayISO()}.json`;
  const file = new File([json], name, { type: 'application/json' });
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: 'Sauvegarde Séance' });
    } else {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(file);
      a.download = name;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    }
    db.settings.lastExport = Date.now();
    save();
    render();
    toast('Sauvegarde exportée ✅');
  } catch (e) {
    if (e.name !== 'AbortError') toast('Export impossible : ' + e.message);
  }
}

function importData(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const d = JSON.parse(reader.result);
      if (!d || !d.v || !Array.isArray(d.sessions) || !Array.isArray(d.recipes) || !d.body) throw new Error('format');
      if (!confirm(`Remplacer les données actuelles par cette sauvegarde ?\n(${d.sessions.length} séances, ${d.recipes.length} recettes, ${d.body.entries.length} mesures)`)) return;
      d.active = null;
      d.settings = { rest: 90, lastExport: null, ...d.settings };
      d.owner = db.owner;
      db = migrate(d);
      save();
      toast('Sauvegarde importée ✅');
      location.hash = '#/home';
      render();
    } catch (e) {
      toast('Fichier invalide : ce n\'est pas une sauvegarde Séance');
    }
  };
  reader.readAsText(file);
}

/* ---------- Routeur ---------- */
const routes = {
  home: renderHome,
  train: renderProgram, day: renderDayEdit, session: renderSession,
  history: renderHistory, log: renderLog, progress: renderProgressList, exercise: renderExercise,
  food: renderFood, tips: renderTips, recipes: renderRecipes, recipe: renderRecipe, 'recipe-edit': renderRecipeEdit,
  body: renderBody, settings: renderSettings,
};
const tabOf = { home: 'home', settings: 'home', food: 'food', tips: 'food', recipes: 'food', recipe: 'food', 'recipe-edit': 'food', body: 'body' };

function parseHash() {
  const [name, ...params] = location.hash.replace(/^#\/?/, '').split('/');
  return { name: routes[name] ? name : 'home', params: params.map(decodeURIComponent) };
}

function render() {
  const auth = needsAuth();
  document.body.classList.toggle('is-auth', auth);
  if (auth) { $('#main').innerHTML = renderAuth(); stopDiagram(); return; }
  const { name, params } = parseHash();
  $('#main').innerHTML = routes[name](...params);
  const tab = tabOf[name] || 'train';
  document.querySelectorAll('.tabbar a').forEach(a => a.classList.toggle('on', a.dataset.tab === tab));
  updateElapsed();
  startDiagrams();
}

window.addEventListener('hashchange', () => { closeSheet(); render(); window.scrollTo(0, 0); });

function updateElapsed() {
  document.querySelectorAll('[data-elapsed]').forEach(el => {
    const min = Math.floor((Date.now() - +el.dataset.elapsed) / 60000);
    el.textContent = min < 1 ? 'Démarrée à l\'instant' : `En cours depuis ${min < 60 ? min + ' min' : Math.floor(min / 60) + ' h ' + String(min % 60).padStart(2, '0')}`;
  });
}
setInterval(updateElapsed, 15000);

/* ---------- Événements ---------- */
const actions = {
  start: el => startSession(el.dataset.day),
  'pick-ex': el => openPicker(el.dataset.ctx),
  pick: el => choose(el.dataset.id),
  'pick-create': () => {
    const name = $('#new-ex-name').value.trim();
    if (!name) { toast('Donne un nom à l\'exercice'); return; }
    const existing = db.exercises.find(e => e.name.toLowerCase() === name.toLowerCase());
    const ex = existing || { id: uid(), name, muscle: $('#new-ex-muscle').value };
    if (!existing) db.exercises.push(ex);
    choose(ex.id);
  },
  'item-up': el => {
    const items = db.program[+el.dataset.day].items, i = +el.dataset.i;
    if (i > 0) { [items[i - 1], items[i]] = [items[i], items[i - 1]]; save(); render(); }
  },
  'item-del': el => { db.program[+el.dataset.day].items.splice(+el.dataset.i, 1); save(); render(); },

  'set-done': el => toggleSet(+el.dataset.e, +el.dataset.s),
  'set-add': el => { db.active.entries[+el.dataset.e].sets.push({ w: '', r: '', done: false }); save(); render(); },
  'set-del': el => { db.active.entries[+el.dataset.e].sets.pop(); save(); render(); },
  'ex-del': el => {
    const entry = db.active.entries[+el.dataset.e];
    if (entry.sets.some(s => s.done) && !confirm(`Retirer ${exById(entry.exId).name} de la séance ?`)) return;
    db.active.entries.splice(+el.dataset.e, 1); save(); render();
  },
  finish: () => finishSession(),
  abandon: () => {
    if (!confirm('Abandonner la séance ? Les séries saisies seront perdues.')) return;
    db.active = null; save(); stopRest(false); location.hash = '#/home';
  },
  'logset-del': el => {
    const s = db.sessions.find(x => x.id === parseHash().params[0]);
    const entry = s.entries[+el.dataset.e];
    entry.sets.splice(+el.dataset.s, 1);
    if (!entry.sets.length) s.entries.splice(+el.dataset.e, 1);
    save(); render();
  },
  'log-del': el => {
    if (!confirm('Supprimer définitivement cette séance ?')) return;
    db.sessions = db.sessions.filter(s => s.id !== el.dataset.id); save(); location.hash = '#/history';
  },

  'rest-minus': () => { rest.end -= 15000; tickRest(); },
  'rest-plus': () => { rest.end += 15000; rest.total = Math.max(rest.total, Math.ceil((rest.end - Date.now()) / 1000)); tickRest(); },
  'rest-stop': () => stopRest(false),

  food: el => openFood(el.dataset.id),
  fcat: el => { ff.cat = ff.cat === el.dataset.id ? null : el.dataset.id; render(); },
  fmoment: el => { ff.moment = ff.moment === el.dataset.id ? null : el.dataset.id; render(); },
  rtag: el => { const t = el.dataset.tag; rf.tags.has(t) ? rf.tags.delete(t) : rf.tags.add(t); render(); },
  rfav: () => { rf.fav = !rf.fav; render(); },
  fav: el => { const r = db.recipes.find(x => x.id === el.dataset.id); r.fav = !r.fav; save(); render(); },
  ing: el => el.classList.toggle('on'),
  ftag: el => el.classList.toggle('on'),
  'recipe-del': el => {
    if (!confirm('Supprimer cette recette ?')) return;
    db.recipes = db.recipes.filter(r => r.id !== el.dataset.id); save(); location.hash = '#/recipes';
  },

  'body-add': () => openBodySheet(null),
  'body-edit': el => openBodySheet(el.dataset.id),
  'body-del': el => {
    if (!confirm('Supprimer cette mesure ?')) return;
    db.body.entries = db.body.entries.filter(e => e.id !== el.dataset.id); save(); closeSheet(); render();
  },
  metric: el => { bodyMetric = el.dataset.m; render(); },

  'set-theme': el => { Themes.set(el.dataset.id); render(); },
  'set-rest': el => { db.settings.rest = +el.dataset.sec; save(); render(); },
  login: async () => {
    if (!navigator.onLine) { toast('Pas de connexion internet'); return; }
    const { error } = await Cloud.signInWithGoogle();
    if (error) toast('Connexion impossible : ' + error.message);
  },
  'local-only': () => { db.settings.localOnly = true; persist(); render(); },
  logout: async () => {
    if (!confirm('Se déconnecter ? Tes données restent sauvegardées sur ton compte.')) return;
    await Cloud.signOut();
    db = seed(); persist(); location.hash = '#/home'; render();
  },
  export: () => exportData(),
  import: () => $('#import-file').click(),
  reset: () => {
    if (!confirm('Tout effacer ? Cette action est irréversible (pense à exporter avant).')) return;
    if (!confirm('Vraiment sûr·e ? Toutes tes séances, recettes et mesures seront supprimées.')) return;
    db = { ...seed(), owner: db.owner }; save(); location.hash = '#/home'; render(); toast('Données effacées');
  },
  'sheet-close': () => closeSheet(),
  'ex-info': el => openExInfo(el.dataset.id),
  'photo-take': el => { photoFor = el.dataset.id; $('#photo-file').click(); },
  'photo-del': el => {
    const ex = db.exercises.find(e => e.id === el.dataset.id);
    delete ex.photo; save(); render();
    if (!$('#sheet-wrap').hidden) openExInfo(ex.id);
  },
};

document.addEventListener('click', ev => {
  const el = ev.target.closest('[data-act]');
  if (!el || el.disabled) return;
  const fn = actions[el.dataset.act];
  if (fn) { ev.preventDefault(); fn(el, ev); }
});

document.addEventListener('input', ev => {
  const el = ev.target;
  const b = el.dataset.bind;
  if (!b) return;
  const v = el.value;
  switch (b) {
    case 'set': db.active.entries[+el.dataset.e].sets[+el.dataset.s][el.dataset.f] = v; break;
    case 'logset': {
      const s = db.sessions.find(x => x.id === parseHash().params[0]);
      s.entries[+el.dataset.e].sets[+el.dataset.s][el.dataset.f] = num(v);
      break;
    }
    case 'logdate': if (v) db.sessions.find(x => x.id === el.dataset.id).date = v; break;
    case 'dayname': db.program[+el.dataset.day].name = v; break;
    case 'item': db.program[+el.dataset.day].items[+el.dataset.i][el.dataset.f] = el.dataset.f === 'sets' ? (parseInt(v, 10) || '') : v; break;
    case 'height': db.body.height = num(v); break;
    case 'fsearch': ff.q = v; $('#food-list').innerHTML = foodListHTML(); return;
    case 'rsearch': rf.q = v; $('#recipe-list').innerHTML = recipeListHTML(); return;
    case 'psearch': $('#pick-list').innerHTML = pickerListHTML(v); return;
  }
  save();
});

// Taille : on rafraîchit l'IMC quand on quitte le champ (pas à chaque frappe, pour garder le focus)
document.addEventListener('change', ev => {
  if (ev.target.dataset.bind === 'height') render();
});

document.addEventListener('submit', ev => {
  ev.preventDefault();
  const f = ev.target;
  const data = Object.fromEntries(new FormData(f));
  if (f.id === 'recipe-form') {
    const lines = s => s.split('\n').map(x => x.trim()).filter(Boolean);
    const rec = {
      title: data.title.trim(),
      time: num(data.time) || '', kcal: num(data.kcal) || '', protein: num(data.protein) || '',
      tags: [...f.querySelectorAll('[data-act="ftag"].on')].map(b => b.dataset.tag),
      ingredients: lines(data.ingredients), steps: lines(data.steps), notes: data.notes.trim(),
    };
    let id = f.dataset.id;
    if (id) Object.assign(db.recipes.find(r => r.id === id), rec);
    else { id = uid(); db.recipes.push({ id, fav: false, created: Date.now(), ...rec }); }
    save();
    toast('Recette enregistrée');
    location.hash = '#/recipe/' + id;
  }
  if (f.id === 'body-form') {
    const e = { date: data.date };
    for (const [k] of METRICS) e[k] = num(data[k]);
    e.note = data.note.trim();
    if (METRICS.every(([k]) => e[k] == null)) { toast('Renseigne au moins une valeur'); return; }
    const id = f.dataset.id;
    if (id) Object.assign(db.body.entries.find(x => x.id === id), e);
    else db.body.entries.push({ id: uid(), ...e });
    save();
    closeSheet();
    render();
    toast('Mesure enregistrée');
  }
});

$('#photo-file').addEventListener('change', ev => {
  const file = ev.target.files[0];
  if (file) savePhoto(file);
  ev.target.value = '';
});

$('#import-file').addEventListener('change', ev => {
  const file = ev.target.files[0];
  if (file) importData(file);
  ev.target.value = '';
});

// Quand on revient sur l'app (écran rallumé…), on remet le minuteur à l'heure
document.addEventListener('visibilitychange', () => { if (!document.hidden && rest.iv) tickRest(); updateElapsed(); });

/* ---------- Démarrage ---------- */
Cloud.onStatus(() => { const el = $('#sync-status'); if (el) el.textContent = syncLabel(); });
render();
Cloud.init(user => {
  if (user && db.settings.localOnly) { delete db.settings.localOnly; persist(); }
  render();
});
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
