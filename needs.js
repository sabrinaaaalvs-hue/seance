'use strict';

/* Calcul des besoins quotidiens (formule de Mifflin-St Jeor × niveau d'activité).
   Les réponses (âge, sexe, activité, but) restent sur l'appareil ; seul l'objectif choisi est synchronisé. */
const Needs = (() => {
  const SEX = [['f', 'Femme'], ['m', 'Homme']];
  const ACTIVITY = [
    [1.2, 'Peu active', 'Assise la plupart du temps, pas ou peu de sport'],
    [1.375, 'Un peu active', '1 à 3 séances par semaine'],
    [1.55, 'Active', '4 à 5 séances par semaine'],
    [1.725, 'Très active', '6 séances et plus, ou métier physique'],
  ];
  const AIMS = [['lose', 'Perdre du gras'], ['keep', 'Rester stable'], ['gain', 'Prendre du muscle']];
  const FACTOR = { lose: 0.85, keep: 1, gain: 1.1 };   // écarts modérés : −15 % / +10 %
  const FLOOR = 1400;                                  // jamais de déficit en dessous

  const lastWeight = () => db.body.entries.filter(e => e.weight != null).sort((a, b) => a.date.localeCompare(b.date)).pop()?.weight ?? null;

  function answers() {
    const c = db.food.calc || {};
    const planned = db.program.filter(d => d.items.length).length;
    return {
      sex: c.sex || null, age: c.age ?? null,
      height: db.body.height ?? c.height ?? null,
      weight: lastWeight() ?? c.weight ?? null,
      act: c.act || (planned === 0 ? 1.2 : planned <= 3 ? 1.375 : planned <= 5 ? 1.55 : 1.725),
      aim: c.aim || 'keep',
      ...draft,
    };
  }
  let draft = {};

  function compute(a) {
    const ok = a.sex && a.age >= 15 && a.age <= 100 && a.height >= 120 && a.height <= 230 && a.weight >= 30 && a.weight <= 300;
    if (!ok) return null;
    const rest = 10 * a.weight + 6.25 * a.height - 5 * a.age + (a.sex === 'm' ? 5 : -161);
    const keep = rest * a.act;
    const bmi = a.weight / (a.height / 100) ** 2;
    let aim = a.aim, note = '';
    if (aim === 'lose' && a.age < 18) { aim = 'keep'; note = 'Avant 18 ans, ton corps est encore en croissance : je te montre de quoi rester stable. Pour perdre du poids, parles-en à un médecin.'; }
    else if (aim === 'lose' && bmi < 18.5) { aim = 'keep'; note = 'Ton poids est déjà bas pour ta taille : je te montre de quoi rester stable. Si ton poids te préoccupe, un médecin peut t\'aider.'; }
    let kcal = keep * FACTOR[aim];
    if (aim === 'lose') kcal = Math.min(keep, Math.max(kcal, rest, FLOOR));
    if (aim === 'lose' && kcal > keep * 0.97) { aim = 'keep'; kcal = keep; note = 'Tes besoins sont déjà assez bas : manger moins te fatiguerait. Bouger un peu plus dans la semaine sera plus efficace.'; }
    kcal = Math.round(kcal / 10) * 10;
    // Protéines : 1,6 g/kg (1,8 en perte de gras), sur un poids plafonné à un IMC de 27
    const ref = Math.min(a.weight, 27 * (a.height / 100) ** 2);
    const protein = Math.round(ref * (aim === 'lose' ? 1.8 : 1.6) / 5) * 5;
    const fat = Math.round(kcal * 0.3 / 9);
    const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
    return { kcal, protein, fat, carbs, rest: Math.round(rest / 10) * 10, keep: Math.round(keep / 10) * 10, aim, note };
  }

  const n0 = n => n.toLocaleString('fr-FR');

  // Les trois objectifs côte à côte, avec leurs calories
  function aimsHTML(a) {
    return `<h3>Mon objectif</h3><div class="needs-aims">${AIMS.map(([v, l]) => {
      const r = compute({ ...a, aim: v });
      return `<button class="${v === a.aim ? 'on' : ''}" data-act="needs-set" data-k="aim" data-v="${v}" aria-pressed="${v === a.aim}"><span>${l}</span>${r ? `<b class="num">${n0(r.kcal)}</b>` : ''}</button>`;
    }).join('')}</div>`;
  }

  function resultHTML() {
    const a = answers(), r = compute(a);
    if (!r) return `<div class="card needs-result">${aimsHTML(a)}<p class="muted" style="margin:14px 0 0">Remplis tes infos ci-dessous pour voir tes calories.</p></div>`;
    const used = db.food.goal === r.kcal && db.food.protein === r.protein;
    return `<div class="card needs-result">
      ${aimsHTML(a)}
      <div class="cal-total num"><b>${n0(r.kcal)}</b> kcal <span class="muted">par jour</span></div>
      <div class="big-meta">
        <div><b>${r.protein} g</b><span>protéines</span></div>
        <div><b>${r.carbs} g</b><span>glucides</span></div>
        <div><b>${r.fat} g</b><span>lipides</span></div>
      </div>
      ${r.note ? `<p class="needs-note">${r.note}</p>` : ''}
      <p class="muted small" style="margin:0 0 14px">Ton corps utilise environ ${n0(r.rest)} kcal au repos, et ${n0(r.keep)} kcal avec ton activité.${r.aim === 'lose' ? ' J\'en retire un peu, sans excès, pour garder ton énergie et ton muscle.' : r.aim === 'gain' ? ' J\'en ajoute un peu pour construire du muscle.' : ''}</p>
      ${used ? '<p class="needs-used">✓ C\'est ton objectif actuel</p>' : '<button class="btn primary" data-act="needs-use">Utiliser comme objectif</button>'}
    </div>`;
  }

  const chips = (key, list, cur) => `<div class="chips">${list.map(([v, l]) => `<button class="chip ${v === cur ? 'on' : ''}" data-act="needs-set" data-k="${key}" data-v="${v}" aria-pressed="${v === cur}">${l}</button>`).join('')}</div>`;
  const input = (key, label, val) => `<label class="field"><span>${label}</span><input class="input" data-needs="${key}" inputmode="decimal" value="${val == null ? '' : fmt(val)}"></label>`;

  function render() {
    const a = answers();
    return `${topBar('Alimentation')}
      ${foodSeg('needs')}
      <div id="needs-result">${resultHTML()}</div>
      <div class="card needs-form">
        <h3>Sexe</h3>${chips('sex', SEX, a.sex)}
        <div class="grid-3">${input('age', 'Âge', a.age)}${input('height', 'Taille (cm)', a.height)}${input('weight', 'Poids (kg)', a.weight)}</div>
        <h3>Mon activité</h3>
        <div class="needs-acts">${ACTIVITY.map(([v, l, d]) => `<button class="${v === a.act ? 'on' : ''}" data-act="needs-set" data-k="act" data-v="${v}" aria-pressed="${v === a.act}"><b>${l}</b><small>${d}</small></button>`).join('')}</div>
      </div>
      <p class="muted small" style="text-align:center">C'est une estimation : tes vrais besoins peuvent varier de 10 % environ. Écoute ta faim et ton énergie. Si tu es enceinte, que tu allaites, que tu as un souci de santé ou un rapport difficile à la nourriture, vois plutôt un·e professionnel·le de santé.</p>`;
  }

  function remember() {
    const a = answers();
    db.food.calc = { sex: a.sex, age: a.age, height: a.height, weight: a.weight, act: a.act, aim: a.aim };
    persist();
  }

  document.addEventListener('input', ev => {
    const k = ev.target.dataset.needs;
    if (!k) return;
    draft[k] = num(ev.target.value);
    remember();
    $('#needs-result').innerHTML = resultHTML();
  });
  window.addEventListener('hashchange', () => { draft = {}; });

  return {
    render,
    actions: {
      'needs-set': el => { const { k, v } = el.dataset; draft[k] = k === 'act' ? +v : v; remember(); window.render(); },
      'needs-use': () => {
        const a = answers(), r = compute(a);
        if (!r) return;
        db.food.goal = r.kcal;
        db.food.protein = r.protein;
        if (db.body.height == null) db.body.height = a.height;
        save();
        location.hash = '#/calories';
        toast('Objectif enregistré');
      },
    },
  };
})();
