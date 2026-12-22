'use strict';

/* Coloris de l'app. Chargé dans le <head> pour s'appliquer avant le premier affichage.
   Chaque palette donne les couleurs de base ; les nuances (schémas, dégradés…) en sont déduites.
   Pour ajouter un coloris : ajouter une entrée dans THEMES. */
const Themes = (() => {
  const KEY = 'seance.theme';
  const DEFAULT = 'bordeaux';

  // deep = teinte soutenue des cartes mises en avant ; grad = dégradé des boutons principaux
  const THEMES = {
    bordeaux: { name: 'Bordeaux', bg: '#170a10', surface: '#241119', surface2: '#331824', line: '#4a2434', text: '#fdf0f4', muted: '#c29cad', accent: '#ff8fb8', ink: '#3d0a1e', grad: ['#ffa8c8', '#f0699c'], deep: '#5c1431' },
    violet: { name: 'Violet', bg: '#100b1a', surface: '#1b142a', surface2: '#281e3d', line: '#3b2d59', text: '#f5f0ff', muted: '#ab9dc7', accent: '#c4a1ff', ink: '#240b4d', grad: ['#d6bdff', '#a273f5'], deep: '#3f1f7a' },
    ocean: { name: 'Océan', bg: '#08111a', surface: '#101e2b', surface2: '#182c3e', line: '#24415a', text: '#eef7ff', muted: '#93adc4', accent: '#74c7ff', ink: '#04263d', grad: ['#9ad8ff', '#3fa3ec'], deep: '#114468' },
    emeraude: { name: 'Émeraude', bg: '#08130f', surface: '#10211b', surface2: '#193028', line: '#26483c', text: '#eefbf5', muted: '#94b5a7', accent: '#7be0b2', ink: '#04301f', grad: ['#a0eecb', '#45c08c'], deep: '#12503a' },
    corail: { name: 'Corail', bg: '#170d09', surface: '#251610', surface2: '#362118', line: '#503326', text: '#fff4ee', muted: '#c4a392', accent: '#ffa27a', ink: '#42160a', grad: ['#ffbd9e', '#f57c50'], deep: '#6a2a15' },
    dore: { name: 'Noir & or', bg: '#0e0d0b', surface: '#1a1814', surface2: '#27241d', line: '#3d382c', text: '#faf6ec', muted: '#ada58f', accent: '#e8c46f', ink: '#332506', grad: ['#f3d995', '#cfa344'], deep: '#4a3a14' },
    rose: { name: 'Rose clair', light: true, bg: '#fff3f7', surface: '#ffffff', surface2: '#ffe6ee', line: '#f3c6d6', text: '#3b0f20', muted: '#85566a', accent: '#b3225b', ink: '#ffffff', grad: ['#cc3570', '#b01f58'], deep: '#ffd3e2' },
    lavande: { name: 'Lavande', light: true, bg: '#f7f4ff', surface: '#ffffff', surface2: '#ece6ff', line: '#d3c8f2', text: '#22143f', muted: '#665983', accent: '#6d3fd1', ink: '#ffffff', grad: ['#8156e0', '#5c30bd'], deep: '#ddd1ff' },
  };

  const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const alpha = (hex, a) => `rgba(${rgb(hex).join(', ')}, ${a})`;
  // Mélange : t = part de b
  const mix = (a, b, t) => { const B = rgb(b); return '#' + rgb(a).map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };

  function variables(t) {
    return {
      '--bg': t.bg, '--surface': t.surface, '--surface-2': t.surface2, '--line': t.line,
      '--text': t.text, '--muted': t.muted, '--accent': t.accent, '--accent-ink': t.ink,
      '--accent-soft': alpha(t.accent, .14), '--accent-line': alpha(t.accent, .32),
      '--accent-grad': `linear-gradient(135deg, ${t.grad[0]}, ${t.grad[1]})`,
      '--petal-1': t.grad[1], '--petal-2': t.grad[0],
      '--bg-veil': alpha(t.bg, .92),
      '--hero': t.deep, '--tile-1': mix(t.surface, t.deep, t.light ? .55 : .4), '--tile-2': t.surface,
      '--rest-bg': mix(t.surface, t.deep, .5),
      '--outline': mix(t.line, t.accent, .3), '--placeholder': mix(t.surface2, t.muted, t.light ? .8 : .62),
      '--status': t.light ? t.accent : t.bg,
      '--danger': t.light ? '#b93620' : '#ff8a70', '--good': t.light ? '#1b7a4b' : '#74e0a8',
      '--warn': t.light ? '#8f5c00' : '#ffc857', '--info': t.light ? '#2b66c4' : '#6aa7ff',
      // Schémas d'exercices
      '--dg-head': mix(t.accent, '#ffffff', .2), '--dg-far': mix(t.accent, t.bg, t.light ? .45 : .35),
      '--dg-fill': mix(t.surface2, t.accent, .15), '--dg-stroke': mix(t.line, t.accent, .5),
      '--dg-light': t.light ? mix(t.accent, t.text, .45) : mix(t.accent, t.text, .3),
    };
  }

  function current() {
    let id;
    try { id = localStorage.getItem(KEY); } catch (e) {}
    return THEMES[id] ? id : DEFAULT;
  }

  function apply(id = current()) {
    const t = THEMES[id], root = document.documentElement;
    for (const [k, v] of Object.entries(variables(t))) root.style.setProperty(k, v);
    root.style.colorScheme = t.light ? 'light' : 'dark';
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = t.light ? t.accent : t.bg;
  }

  function set(id) {
    if (!THEMES[id]) return;
    try { localStorage.setItem(KEY, id); } catch (e) {}
    apply(id);
  }

  apply();
  return { list: THEMES, current, set };
})();
