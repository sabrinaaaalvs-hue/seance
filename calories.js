'use strict';

/* Journal alimentaire : compteur de calories et de protéines.
   Valeurs moyennes approximatives pour 100 g.
   [emoji, nom, kcal, protéines, portion en g, nom de la portion] */
const COUNT_FOODS = [
  ['🥚', 'Œuf', 145, 13, 55, '1 œuf'], ['🍗', 'Blanc de poulet cuit', 160, 30, 130, '1 filet'], ['🍗', 'Cuisse de poulet rôtie', 215, 26, 120, '1 cuisse'],
  ['🥩', 'Steak haché 5 % cuit', 155, 26, 100, '1 steak'], ['🥩', 'Steak haché 15 % cuit', 235, 25, 100, '1 steak'], ['🥩', 'Bœuf (steak) cuit', 190, 29, 130, '1 steak'],
  ['🥓', 'Jambon blanc', 115, 20, 45, '1 tranche'], ['🥓', 'Lardons', 280, 17, 50, '1 poignée'], ['🐖', 'Côte de porc cuite', 225, 27, 130, '1 côte'],
  ['🐟', 'Saumon cuit', 215, 23, 120, '1 pavé'], ['🐟', 'Saumon fumé', 180, 23, 40, '1 tranche'], ['🐟', 'Poisson blanc cuit', 100, 22, 130, '1 filet'], ['🥫', 'Thon au naturel', 115, 25, 100, '1 petite boîte'], ['🍤', 'Crevettes cuites', 95, 21, 100, '1 portion'],
  ['🧈', 'Tofu ferme', 130, 13, 125, '1 portion'], ['🫘', 'Lentilles cuites', 115, 9, 180, '1 portion'], ['🫘', 'Pois chiches cuits', 150, 8.5, 150, '1 portion'], ['🫘', 'Haricots rouges cuits', 115, 8.5, 150, '1 portion'], ['🫛', 'Edamame', 120, 11, 100, '1 bol'], ['🧆', 'Houmous', 290, 7, 40, '2 c. à soupe'],
  ['🥛', 'Skyr nature', 60, 10, 150, '1 pot'], ['🥛', 'Fromage blanc 3 %', 75, 7.5, 150, '1 bol'], ['🥛', 'Yaourt nature', 60, 4, 125, '1 pot'], ['🥛', 'Yaourt grec', 115, 5, 125, '1 pot'], ['🥛', 'Lait demi-écrémé', 46, 3.3, 200, '1 verre'], ['🥛', 'Boisson à l\'amande', 25, 0.5, 200, '1 verre'], ['💪', 'Whey (protéine en poudre)', 390, 78, 30, '1 dose'],
  ['🧀', 'Fromage à pâte dure', 400, 27, 30, '1 part'], ['🧀', 'Camembert', 280, 20, 30, '1 part'], ['🧀', 'Mozzarella', 250, 18, 60, '½ boule'], ['🧀', 'Feta', 270, 16, 40, '1 portion'],
  ['🍚', 'Riz cuit', 130, 2.7, 180, '1 portion'], ['🍝', 'Pâtes cuites', 145, 5, 200, '1 assiette'], ['🌾', 'Quinoa cuit', 120, 4.4, 160, '1 portion'], ['🌾', 'Semoule cuite', 130, 4.5, 180, '1 portion'],
  ['🥔', 'Pommes de terre cuites', 80, 1.9, 200, '1 portion'], ['🍠', 'Patate douce cuite', 85, 1.6, 200, '1 portion'], ['🍟', 'Frites', 290, 3.5, 130, '1 portion'],
  ['🥖', 'Baguette', 270, 9, 60, '¼ de baguette'], ['🍞', 'Pain complet', 245, 9, 40, '1 tranche'], ['🍞', 'Pain de mie', 270, 8, 28, '1 tranche'], ['🫓', 'Tortilla (wrap)', 310, 8, 60, '1 galette'], ['🥣', 'Flocons d\'avoine', 370, 13, 50, '1 portion'], ['🥣', 'Muesli / granola', 440, 9, 45, '1 portion'], ['🥐', 'Croissant', 415, 7.5, 50, '1 croissant'], ['🥐', 'Pain au chocolat', 420, 7, 65, '1 pièce'],
  ['🍌', 'Banane', 90, 1.1, 120, '1 banane'], ['🍎', 'Pomme', 53, 0.3, 150, '1 pomme'], ['🍐', 'Poire', 55, 0.4, 150, '1 poire'], ['🍊', 'Orange', 47, 0.9, 150, '1 orange'], ['🍊', 'Clémentine', 47, 0.8, 60, '1 clémentine'], ['🥝', 'Kiwi', 60, 1, 80, '1 kiwi'], ['🍓', 'Fraises', 35, 0.7, 150, '1 bol'], ['🫐', 'Fruits rouges', 45, 1, 125, '1 bol'], ['🍇', 'Raisin', 70, 0.7, 120, '1 grappe'], ['🥭', 'Mangue', 65, 0.7, 150, '½ mangue'],
  ['🥑', 'Avocat', 165, 2, 80, '½ avocat'], ['🥦', 'Brocoli cuit', 32, 2.8, 200, '1 portion'], ['🥬', 'Épinards cuits', 28, 3, 200, '1 portion'], ['🥒', 'Courgette cuite', 20, 1.2, 200, '1 portion'], ['🫛', 'Haricots verts cuits', 32, 1.9, 200, '1 portion'], ['🥕', 'Carottes', 38, 0.8, 100, '1 carotte'], ['🍅', 'Tomate', 19, 0.8, 120, '1 tomate'], ['🫑', 'Poivron', 28, 0.9, 120, '1 poivron'], ['🥗', 'Salade verte', 15, 1.2, 60, '1 bol'], ['🍄', 'Champignons', 25, 2.7, 100, '1 portion'],
  ['🫒', 'Huile (olive, colza…)', 900, 0, 10, '1 c. à soupe'], ['🧈', 'Beurre', 745, 0.7, 10, '1 noix'], ['🥛', 'Crème fraîche 30 %', 295, 2.3, 30, '1 c. à soupe'], ['🥄', 'Mayonnaise', 700, 1.2, 15, '1 c. à soupe'], ['🍅', 'Ketchup', 105, 1.2, 15, '1 c. à soupe'],
  ['🥜', 'Amandes, noix, noisettes', 620, 19, 30, '1 poignée'], ['🥜', 'Beurre de cacahuète', 610, 25, 15, '1 c. à soupe'], ['⚫', 'Graines de chia', 450, 19, 12, '1 c. à soupe'],
  ['🍯', 'Miel', 320, 0.4, 10, '1 c. à café'], ['🍓', 'Confiture', 245, 0.4, 20, '1 c. à soupe'], ['🍫', 'Pâte à tartiner', 540, 6, 15, '1 c. à soupe'], ['🍬', 'Sucre', 400, 0, 5, '1 morceau'],
  ['🍫', 'Chocolat noir', 570, 9, 20, '2 carrés'], ['🍫', 'Chocolat au lait', 545, 7, 20, '2 carrés'], ['🍪', 'Cookie', 490, 6, 40, '1 cookie'], ['🍰', 'Gâteau maison', 380, 6, 80, '1 part'], ['🍨', 'Glace', 200, 3.5, 60, '1 boule'], ['🥞', 'Crêpe nature', 200, 7, 60, '1 crêpe'], ['🥔', 'Chips', 540, 6, 30, '1 poignée'],
  ['🍕', 'Pizza', 250, 11, 350, '1 pizza'], ['🍔', 'Burger', 250, 13, 220, '1 burger'], ['🥙', 'Kebab (sandwich)', 230, 12, 350, '1 kebab'], ['🍣', 'Sushis', 150, 6, 180, '6 pièces'], ['🥧', 'Quiche', 270, 9, 150, '1 part'], ['🍝', 'Lasagnes', 145, 8, 300, '1 part'], ['🥪', 'Sandwich jambon-beurre', 270, 11, 200, '1 sandwich'], ['🥗', 'Taboulé', 165, 4, 180, '1 portion'], ['🍲', 'Soupe de légumes', 35, 1, 250, '1 bol'],
  ['☕', 'Café au lait', 25, 1.7, 200, '1 tasse'], ['🧃', 'Jus de fruits', 45, 0.6, 200, '1 verre'], ['🥤', 'Soda', 42, 0, 330, '1 canette'], ['🍷', 'Vin', 83, 0, 120, '1 verre'], ['🍺', 'Bière', 43, 0.4, 250, '1 verre'],
];

const MEALS = [['matin', 'Petit-déj'], ['midi', 'Déjeuner'], ['soir', 'Dîner'], ['snack', 'Collations']];

const Calories = (() => {
  let day = null;      // null = aujourd'hui
  let meal = 'matin';
  let item = null;     // aliment en cours d'ajout

  const curDay = () => day || todayISO();
  const shift = (iso, n) => isoOf(new Date(iso + 'T12:00').getTime() + n * 864e5);
  const mealNow = () => { const t = new Date().getHours(); return t < 11 ? 'matin' : t < 15 ? 'midi' : t < 18 ? 'snack' : 'soir'; };
  const r0 = n => Math.round(n).toLocaleString('fr-FR');
  const plain = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe');
  const sum = (list, k) => list.reduce((n, e) => n + (e[k] || 0), 0);

  function gauge(label, val, goal, unit) {
    return `<div class="gauge"><div class="row between"><span>${label}</span><span class="num"><b>${r0(val)}</b>${goal ? ` / ${r0(goal)}` : ''} ${unit}</span></div>
      ${goal ? `<div class="gauge-bar"><i style="width:${Math.min(100, val / goal * 100)}%"></i></div>` : ''}</div>`;
  }

  function render() {
    const d = curDay(), today = todayISO();
    const list = db.food.entries.filter(e => e.date === d);
    const { goal, protein } = db.food;
    const label = d === today ? 'Aujourd\'hui' : d === shift(today, -1) ? 'Hier' : cap(fmtDate(d, { weekday: 'long', day: 'numeric', month: 'long' }));
    return `${topBar('Alimentation')}
      ${foodSeg('calories')}
      <div class="day-nav">
        <button class="icon-btn" data-act="cal-day" data-n="-1" aria-label="Jour précédent">‹</button>
        <b>${label}</b>
        <button class="icon-btn" data-act="cal-day" data-n="1" aria-label="Jour suivant" ${d >= today ? 'disabled' : ''}>›</button>
      </div>
      <div class="card">
        <div class="cal-total num"><b>${r0(sum(list, 'kcal'))}</b> kcal${goal ? ` <span class="muted">sur ${r0(goal)}</span>` : ''}</div>
        ${goal ? `<div class="gauge-bar"><i style="width:${Math.min(100, sum(list, 'kcal') / goal * 100)}%"></i></div>` : ''}
        ${gauge('Protéines', sum(list, 'protein'), protein, 'g')}
        ${goal || protein ? '' : '<a class="btn" href="#/needs" style="margin-top:16px">Calculer mes besoins</a>'}
        <button class="link-btn" data-act="cal-goal">${goal || protein ? 'Modifier mes objectifs' : 'Fixer un objectif moi-même'}</button>
      </div>
      ${MEALS.map(([id, name]) => {
        const es = list.filter(e => e.meal === id);
        return `<section class="card meal">
          <div class="row between"><h3>${name}</h3>
            <span class="row">${es.length ? `<span class="muted small num">${r0(sum(es, 'kcal'))} kcal</span>` : ''}
            <button class="icon-btn" data-act="cal-add" data-meal="${id}" aria-label="Ajouter : ${name}">＋</button></span></div>
          ${es.map(e => `<button class="meal-row" data-act="cal-edit" data-id="${e.id}">
            <span class="grow">${h(e.name)}${e.grams ? `<small>${fmt(e.grams)} g</small>` : ''}</span><span class="num">${r0(e.kcal)} kcal</span></button>`).join('')}
        </section>`;
      }).join('')}
      <p class="muted small" style="text-align:center">Valeurs moyennes, à prendre comme un repère.</p>`;
  }

  /* ---------- Ajout ---------- */
  const fromFood = f => ({ name: f[1], emoji: f[0], kcal: f[2], prot: f[3], g: f[4], portion: f[5] });

  // Derniers aliments saisis en premier : on mange souvent la même chose
  function recents() {
    const seen = new Set(), out = [];
    for (const e of [...db.food.entries].reverse()) {
      if (seen.has(e.name)) continue;
      seen.add(e.name);
      const f = COUNT_FOODS.find(x => x[1] === e.name);
      out.push(f && e.grams ? { ...fromFood(f), g: e.grams, portion: 'comme la dernière fois' } : { name: e.name, emoji: '🍽️', fixed: true, kcal: e.kcal, prot: e.protein });
      if (out.length === 6) break;
    }
    return out;
  }

  let shown = [];
  function resultsHTML(q = '') {
    q = plain(q.trim());
    const recipes = db.recipes.filter(r => num(r.kcal)).map(r => ({ name: r.title, emoji: '📝', fixed: true, kcal: num(r.kcal), prot: num(r.protein) }));
    const all = [...recipes, ...COUNT_FOODS.map(fromFood)];
    const rec = q ? [] : recents();
    const hits = q ? all.filter(x => plain(x.name).includes(q)) : all;
    shown = [...rec, ...hits];
    const row = (x, i) => `<button class="meal-row" data-act="cal-pick" data-i="${i}"><span class="cal-emoji">${x.emoji}</span>
      <span class="grow">${h(x.name)}<small>${x.fixed ? '1 portion' : `${h(x.portion)} · ${fmt(x.g)} g`}</small></span>
      <span class="num muted">${r0(x.fixed ? x.kcal : x.kcal * x.g / 100)} kcal</span></button>`;
    return `${rec.length ? `<p class="pick-group">Récents</p>${rec.map(row).join('')}<p class="pick-group">Tous les aliments</p>` : ''}
      ${hits.map((x, i) => row(x, i + rec.length)).join('') || '<p class="muted small">Pas dans la liste : ajoute-le avec « Saisie libre ».</p>'}`;
  }

  function openAdd(m) {
    meal = m;
    openSheet(`<h2>${MEALS.find(x => x[0] === m)[1]}</h2>
      <input class="input" type="search" data-cal="search" placeholder="Rechercher un aliment…" aria-label="Rechercher un aliment">
      <button class="btn sm" data-act="cal-free" style="width:100%;margin-top:10px">Saisie libre (étiquette, resto…)</button>
      <div id="cal-results">${resultsHTML()}</div>`);
  }

  const field = (name, label, val = '', extra = '') => `<label class="field"><span>${label}</span><input class="input" name="${name}" value="${h(val)}" ${extra}></label>`;
  const macros = (k, p) => `<div class="grid-2">${field('kcal', 'Calories (kcal)', k, 'inputmode="decimal" required')}${field('protein', 'Protéines (g)', p, 'inputmode="decimal"')}</div>`;

  const calc = g => ({ kcal: Math.round(item.kcal * g / 100), protein: item.prot == null ? null : Math.round(item.prot * g) / 100 });
  const calcText = g => { const c = calc(g); return `<b>${r0(c.kcal)}</b> kcal · <b>${fmt(c.protein)}</b> g de protéines`; };

  function openQty() {
    const x = item;
    openSheet(`<h2>${x.emoji} ${h(x.name)}</h2>
      <form id="cal-form">
        ${x.fixed ? macros(fmt(x.kcal), fmt(x.prot)) : `
          <div class="chips" style="margin-bottom:12px">${[0.5, 1, 1.5, 2].map(k => `<button type="button" class="chip ${k === 1 ? 'on' : ''}" data-act="cal-portion" data-g="${Math.round(x.g * k)}">${fmt(k)} portion${k >= 2 ? 's' : ''}</button>`).join('')}</div>
          ${field('grams', `Quantité en grammes (1 portion : ${h(x.portion)})`, fmt(x.g), 'data-cal="grams" inputmode="decimal" required')}
          <p class="cal-live num" id="cal-live">${calcText(x.g)}</p>`}
        <button class="btn primary" type="submit">Ajouter</button>
      </form>`);
  }

  function openFree() {
    openSheet(`<h2>Saisie libre</h2><form id="cal-form" data-free="1">
      ${field('name', 'Nom', '', 'required maxlength="120" placeholder="Ex. Poke bowl du resto"')}
      ${macros('', '')}
      <button class="btn primary" type="submit">Ajouter</button></form>`);
  }

  function openEdit(id) {
    const e = db.food.entries.find(x => x.id === id);
    if (!e) return;
    item = e.grams ? { kcal: e.kcal / e.grams * 100, prot: e.protein == null ? null : e.protein / e.grams * 100 } : null;
    openSheet(`<h2>${h(e.name)}</h2><form id="cal-form" data-id="${id}">
      ${e.grams ? `${field('grams', 'Quantité en grammes', fmt(e.grams), 'data-cal="grams" inputmode="decimal" required')}<p class="cal-live num" id="cal-live">${calcText(e.grams)}</p>` : macros(fmt(e.kcal), fmt(e.protein))}
      <button class="btn primary" type="submit">Enregistrer</button>
      <button class="btn danger" type="button" data-act="cal-del" data-id="${id}" style="margin-top:10px">Retirer</button></form>`);
  }

  function openGoal() {
    openSheet(`<h2>Mes objectifs du jour</h2>
      <p class="muted small" style="margin:-6px 0 14px">Facultatif : laisse vide pour compter sans objectif. Pour avoir une estimation, va dans l'onglet « Besoins ».</p>
      <form id="cal-goal-form"><div class="grid-2">${field('goal', 'Calories (kcal)', db.food.goal ?? '', 'inputmode="numeric"')}${field('protein', 'Protéines (g)', db.food.protein ?? '', 'inputmode="numeric"')}</div>
      <button class="btn primary" type="submit">Enregistrer</button></form>`);
  }

  function done(msg) { save(); closeSheet(); window.render(); toast(msg); }

  function submitEntry(f) {
    const v = Object.fromEntries(new FormData(f));
    let vals;
    if ('grams' in v) {
      const g = num(v.grams);
      if (!(g > 0 && g <= 5000)) return toast('Indique une quantité entre 1 et 5000 g');
      vals = { grams: g, ...calc(g) };
    } else {
      const kcal = num(v.kcal), protein = num(v.protein);
      if (kcal == null || kcal < 0 || kcal > 10000) return toast('Vérifie le nombre de calories');
      if (protein != null && (protein < 0 || protein > 1000)) return toast('Vérifie les protéines');
      vals = { grams: null, kcal, protein };
    }
    if (f.dataset.id) {
      Object.assign(db.food.entries.find(e => e.id === f.dataset.id), vals);
      return done('Modifié');
    }
    const name = (f.dataset.free ? v.name : item.name).trim();
    if (!name) return toast('Donne un nom');
    db.food.entries.push({ id: uid(), date: curDay(), meal, name, ...vals });
    done('Ajouté au journal');
  }

  function submitGoal(f) {
    const v = Object.fromEntries(new FormData(f));
    const goal = num(v.goal), protein = num(v.protein);
    if (goal != null && !(goal >= 500 && goal <= 10000)) return toast('Vérifie l\'objectif de calories');
    if (protein != null && !(protein >= 10 && protein <= 500)) return toast('Vérifie l\'objectif de protéines');
    if (goal != null && goal < 1400 && !confirm('C\'est un objectif bas pour une personne qui fait du sport : tu risques de manquer d\'énergie et de moins bien récupérer. Mieux vaut en parler avec un·e professionnel·le de santé.\n\nLe garder quand même ?')) return;
    db.food.goal = goal == null ? null : Math.round(goal);
    db.food.protein = protein == null ? null : Math.round(protein);
    done('Objectifs enregistrés');
  }

  document.addEventListener('input', ev => {
    const k = ev.target.dataset.cal;
    if (k === 'search') $('#cal-results').innerHTML = resultsHTML(ev.target.value);
    if (k === 'grams') {
      $('#cal-live').innerHTML = calcText(num(ev.target.value) || 0);
      document.querySelectorAll('[data-act="cal-portion"]').forEach(b => b.classList.toggle('on', +b.dataset.g === num(ev.target.value)));
    }
  });
  document.addEventListener('submit', ev => {
    if (ev.target.id === 'cal-form') submitEntry(ev.target);
    if (ev.target.id === 'cal-goal-form') submitGoal(ev.target);
  });

  return {
    render,
    reset() { day = null; },
    actions: {
      'cal-day': el => { const d = shift(curDay(), +el.dataset.n); day = d >= todayISO() ? null : d; window.render(); },
      'cal-add': el => openAdd(el.dataset.meal || mealNow()),
      'cal-pick': el => { item = shown[+el.dataset.i]; openQty(); },
      'cal-free': () => openFree(),
      'cal-edit': el => openEdit(el.dataset.id),
      'cal-goal': () => openGoal(),
      'cal-portion': el => { const i = $('#cal-form [name="grams"]'); i.value = el.dataset.g; i.dispatchEvent(new Event('input', { bubbles: true })); },
      'cal-del': el => { db.food.entries = db.food.entries.filter(e => e.id !== el.dataset.id); done('Retiré'); },
    },
  };
})();
