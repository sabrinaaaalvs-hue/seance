'use strict';

/* Installation sur l'écran d'accueil. iOS n'offre aucun bouton automatique : on guide pas à pas. */
const Install = (() => {
  const KEY = 'seance.install-hidden';
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let prompt = null; // Android / Chrome : fenêtre d'installation native
  let hidden = false;
  try { hidden = localStorage.getItem(KEY) === '1'; } catch (e) {}

  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt = e; if (window.render) window.render(); });

  const available = () => !standalone && (ios || !!prompt);
  const share = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-5px" aria-hidden="true"><path d="M12 15V3M8 6.5 12 3l4 3.5M7 10H5v11h14V10h-2"/></svg>';

  function guide() {
    openSheet(`<h2>Ajouter à l'écran d'accueil</h2>
      <ol class="steps">
        <li><span>Ouvre cette page dans <b>Safari</b>, si ce n'est pas déjà le cas.</span></li>
        <li><span>Touche le bouton <b>Partager</b> ${share}. Si tu ne le vois pas, il est dans le menu <b>•••</b>.</span></li>
        <li><span>Fais défiler et choisis <b>Sur l'écran d'accueil</b>.</span></li>
        <li><span>Touche <b>Ajouter</b>, en haut à droite.</span></li>
      </ol>
      <p class="muted small" style="margin:12px 0 16px">L'icône apparaît avec tes autres applis et s'ouvre en plein écran. La première fois, reconnecte-toi avec Google pour retrouver tes données.</p>
      <button class="btn primary" data-act="sheet-close">J'ai compris</button>`);
  }

  return {
    available,
    banner: () => (available() && !hidden ? `<div class="install-bar"><img src="icons/icon-192.png" alt="" width="40" height="40">
      <button class="grow" data-act="install"><b>Installer l'appli</b><small>Sur ton écran d'accueil</small></button>
      <button class="icon-btn" data-act="install-hide" aria-label="Masquer">✕</button></div>` : ''),
    card: () => (available() ? `<div class="card"><h3>Installer l'appli</h3>
      <p class="muted small" style="margin:4px 0 12px">Ajoute-la à ton écran d'accueil pour l'ouvrir comme une vraie appli.</p>
      <button class="btn" data-act="install">Voir comment faire</button></div>` : ''),
    actions: {
      install: async () => {
        if (!prompt) return guide();
        prompt.prompt();
        await prompt.userChoice;
        prompt = null;
        window.render();
      },
      'install-hide': () => { hidden = true; try { localStorage.setItem(KEY, '1'); } catch (e) {} window.render(); },
    },
  };
})();
