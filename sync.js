'use strict';

/* =========================================================
   Synchronisation Supabase — « local d'abord »
   - L'app lit/écrit toujours dans le stockage local (rapide, marche hors-ligne).
   - Chaque modification est comparée au dernier état synchronisé
     et seules les différences partent vers Supabase (debounce).
   - À la connexion, on récupère les données du compte.
   ========================================================= */

const Cloud = (() => {
  const cfg = window.SEANCE_CONFIG || {};
  const enabled = !!(cfg.supabaseUrl && cfg.supabaseKey && window.supabase);
  const sb = enabled ? window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseKey, {
    auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  }) : null;

  const SYNC_KEY = 'seance.v1.synced';
  const BUCKET = 'exercise-photos';
  let user = null;
  let synced = loadSynced();
  let timer = null, running = false, again = false;
  let status = 'idle'; // idle | syncing | offline | error
  const listeners = new Set();

  function loadSynced() { try { return JSON.parse(localStorage.getItem(SYNC_KEY)) || {}; } catch (e) { return {}; } }
  function saveSynced() { try { localStorage.setItem(SYNC_KEY, JSON.stringify(synced)); } catch (e) {} }
  function setStatus(s) { status = s; listeners.forEach(fn => fn(s)); }

  /* ---------- Local → lignes de la base ---------- */
  const n = v => (v === '' || v == null ? null : Number(v));

  // Découpe les données locales en « agrégats » indépendants, chacun avec sa signature
  function snapshot(db) {
    const out = {};
    // Objectifs ajoutés seulement s'ils existent : un appareil sans objectif n'écrase pas ceux du compte
    const goals = db.food.goal || db.food.protein ? [db.food.goal, db.food.protein] : [];
    out.profile = JSON.stringify([db.body.height, db.settings.rest, db.settings.lastExport, ...goals]);
    for (const e of db.exercises) out['ex:' + e.id] = JSON.stringify([e.name, e.muscle, e.photoPath || null, e.photo ? e.photo.length : 0]);
    db.program.forEach((d, i) => { out['day:' + i] = JSON.stringify(d); });
    for (const s of db.sessions) out['ses:' + s.id] = JSON.stringify(s);
    for (const b of db.body.entries) out['body:' + b.id] = JSON.stringify(b);
    for (const r of db.recipes) out['rec:' + r.id] = JSON.stringify(r);
    for (const f of db.food.entries) out['food:' + f.id] = JSON.stringify(f);
    return out;
  }

  const ORDER = ['profile', 'ex', 'day', 'ses', 'body', 'rec', 'food'];
  const kind = key => key.split(':')[0];

  async function uploadPhoto(ex) {
    const blob = await (await fetch(ex.photo)).blob();
    const path = `${user.id}/${ex.id}.jpg`;
    const { error } = await sb.storage.from(BUCKET).upload(path, blob, { upsert: true, contentType: 'image/jpeg' });
    if (error) throw error;
    ex.photoPath = path;
  }

  async function pushOne(db, key) {
    const [k, id] = key.split(':');
    const uid = user.id;
    let error;
    if (k === 'profile') {
      ({ error } = await sb.from('profiles').upsert({
        id: uid, height_cm: n(db.body.height), rest_seconds: db.settings.rest,
        kcal_goal: n(db.food.goal), protein_goal: n(db.food.protein),
        last_export: db.settings.lastExport ? new Date(db.settings.lastExport).toISOString() : null,
      }));
    } else if (k === 'ex') {
      const ex = db.exercises.find(e => e.id === id);
      if (ex.photo && ex.photo.startsWith('data:') && !ex.photoPath) await uploadPhoto(ex);
      if (!ex.photo && ex.photoPath) { await sb.storage.from(BUCKET).remove([ex.photoPath]); ex.photoPath = null; }
      ({ error } = await sb.from('exercises').upsert({ id, user_id: uid, name: ex.name, muscle: ex.muscle, photo_path: ex.photoPath || null }));
    } else if (k === 'day') {
      const w = +id, d = db.program[w];
      ({ error } = await sb.from('program_days').upsert({ user_id: uid, weekday: w, name: d.name || '' }));
      if (!error) ({ error } = await sb.from('program_items').delete().eq('weekday', w));
      if (!error && d.items.length) ({ error } = await sb.from('program_items').insert(d.items.map((it, pos) => ({
        user_id: uid, weekday: w, position: pos, exercise_id: it.exId, target_sets: n(it.sets), target_reps: it.reps || null,
      }))));
    } else if (k === 'ses') {
      const s = db.sessions.find(x => x.id === id);
      ({ error } = await sb.from('workout_sessions').upsert({
        id, user_id: uid, performed_on: s.date, title: s.title,
        started_at: s.startedAt ? new Date(s.startedAt).toISOString() : null, duration_min: s.duration ?? null,
      }));
      if (!error) ({ error } = await sb.from('workout_sets').delete().eq('session_id', id));
      const rows = s.entries.flatMap((e, eo) => e.sets.map((st, so) => ({
        session_id: id, exercise_order: eo, set_order: so, user_id: uid, exercise_id: e.exId, weight: n(st.w), reps: n(st.r),
      })));
      if (!error && rows.length) ({ error } = await sb.from('workout_sets').insert(rows));
    } else if (k === 'body') {
      const b = db.body.entries.find(x => x.id === id);
      ({ error } = await sb.from('body_measurements').upsert({
        id, user_id: uid, measured_on: b.date, weight_kg: n(b.weight), waist_cm: n(b.waist), hips_cm: n(b.hips),
        chest_cm: n(b.chest), arm_cm: n(b.arm), thigh_cm: n(b.thigh), note: b.note || null,
      }));
    } else if (k === 'rec') {
      const r = db.recipes.find(x => x.id === id);
      ({ error } = await sb.from('recipes').upsert({
        id, user_id: uid, title: r.title, tags: r.tags, time_min: n(r.time), kcal: n(r.kcal), protein_g: n(r.protein),
        ingredients: r.ingredients, steps: r.steps, notes: r.notes || null, is_favorite: !!r.fav,
      }));
    }
    if (k === 'food') {
      const f = db.food.entries.find(x => x.id === id);
      ({ error } = await sb.from('food_entries').upsert({
        id, user_id: uid, eaten_on: f.date, meal: f.meal, name: f.name, grams: n(f.grams), kcal: n(f.kcal), protein_g: n(f.protein),
      }));
    }
    if (error) throw error;
  }

  async function deleteOne(key) {
    const [k, id] = key.split(':');
    const table = { ex: 'exercises', ses: 'workout_sessions', body: 'body_measurements', rec: 'recipes', food: 'food_entries' }[k];
    if (!table) return;
    const { error } = await sb.from(table).delete().eq('id', id);
    if (error) throw error;
  }

  // Envoie toutes les différences en attente
  async function flush() {
    if (!sb || !user) return;
    if (!navigator.onLine) return setStatus('offline');
    if (running) { again = true; return; }
    running = true;
    setStatus('syncing');
    try {
      const db = window.getDB();
      const cur = snapshot(db);
      const changed = Object.keys(cur).filter(k => cur[k] !== synced[k]);
      const removed = Object.keys(synced).filter(k => !(k in cur));
      changed.sort((a, b) => ORDER.indexOf(kind(a)) - ORDER.indexOf(kind(b)));
      removed.sort((a, b) => ORDER.indexOf(kind(b)) - ORDER.indexOf(kind(a)));
      for (const key of removed) { await deleteOne(key); delete synced[key]; saveSynced(); }
      for (const key of changed) {
        await pushOne(db, key);
        synced[key] = snapshot(db)[key]; // la photo a pu changer de chemin
        saveSynced();
      }
      window.persistDB();
      setStatus('idle');
    } catch (e) {
      console.warn('Synchro :', e);
      setStatus(navigator.onLine ? 'error' : 'offline');
    } finally {
      running = false;
      if (again) { again = false; schedule(); }
    }
  }

  function schedule(delay = 1200) {
    if (!sb || !user) return;
    clearTimeout(timer);
    timer = setTimeout(flush, delay);
  }
  const pending = () => { const db = window.getDB(); const cur = snapshot(db); return Object.keys(cur).some(k => cur[k] !== synced[k]) || Object.keys(synced).some(k => !(k in cur)); };

  /* ---------- Base → local ---------- */
  async function fetchAll() {
    // Lecture par pages : Supabase renvoie au plus 1000 lignes à la fois
    const q = async (t, ...order) => {
      const data = [], size = 1000;
      for (;;) {
        let r = sb.from(t).select('*');
        for (const c of order) r = r.order(c);
        r = await r.range(data.length, data.length + size - 1);
        if (r.error) return r;
        data.push(...r.data);
        if (r.data.length < size) return { data };
      }
    };
    const [p, ex, days, items, ses, sets, body, rec, food] = await Promise.all([
      sb.from('profiles').select('*').eq('id', user.id).maybeSingle(), q('exercises', 'id'), q('program_days', 'weekday'),
      q('program_items', 'weekday', 'position'), q('workout_sessions', 'id'), q('workout_sets', 'session_id', 'exercise_order', 'set_order'),
      q('body_measurements', 'id'), q('recipes', 'id'), q('food_entries', 'created_at', 'id'),
    ]);
    for (const r of [p, ex, days, items, ses, sets, body, rec, food]) if (r.error) throw r.error;
    return { profile: p.data, exercises: ex.data, days: days.data, items: items.data, sessions: ses.data, sets: sets.data, body: body.data, recipes: rec.data, food: food.data };
  }

  function toLocal(R, prev) {
    const prevPhotos = Object.fromEntries((prev.exercises || []).filter(e => e.photoPath && e.photo).map(e => [e.photoPath, e.photo]));
    const program = Array.from({ length: 7 }, (_, w) => ({
      name: (R.days.find(d => d.weekday === w) || {}).name || '',
      items: R.items.filter(i => i.weekday === w).map(i => ({ exId: i.exercise_id, sets: i.target_sets ?? '', reps: i.target_reps ?? '' })),
    }));
    const setsBySession = {};
    for (const s of R.sets) (setsBySession[s.session_id] ||= []).push(s);
    const sessions = R.sessions.map(s => {
      const entries = [];
      for (const st of setsBySession[s.id] || []) {
        const e = entries[st.exercise_order] ||= { exId: st.exercise_id, sets: [] };
        e.sets[st.set_order] = { w: st.weight == null ? null : +st.weight, r: st.reps == null ? null : +st.reps };
      }
      return { id: s.id, date: s.performed_on, startedAt: s.started_at ? +new Date(s.started_at) : 0, title: s.title, duration: s.duration_min,
        entries: entries.filter(Boolean).map(e => ({ ...e, sets: e.sets.filter(Boolean) })) };
    });
    return {
      v: 1, owner: user.id,
      exercises: R.exercises.map(e => ({ id: e.id, name: e.name, muscle: e.muscle, photoPath: e.photo_path || null, photo: prevPhotos[e.photo_path] })),
      program, sessions,
      recipes: R.recipes.map(r => ({ id: r.id, title: r.title, tags: r.tags || [], time: r.time_min ?? '', kcal: r.kcal ?? '', protein: r.protein_g ?? '',
        ingredients: r.ingredients || [], steps: r.steps || [], notes: r.notes || '', fav: r.is_favorite, created: +new Date(r.created_at) })),
      food: {
        calc: prev.owner === user.id ? prev.food?.calc : undefined, // réponses gardées sur l'appareil
        goal: R.profile?.kcal_goal ?? null, protein: R.profile?.protein_goal ?? null,
        entries: R.food.map(f => ({ id: f.id, date: f.eaten_on, meal: f.meal, name: f.name, grams: f.grams == null ? null : +f.grams, kcal: +f.kcal, protein: f.protein_g == null ? null : +f.protein_g })),
      },
      body: {
        height: R.profile?.height_cm == null ? null : +R.profile.height_cm,
        entries: R.body.map(b => ({ id: b.id, date: b.measured_on, weight: b.weight_kg == null ? null : +b.weight_kg, waist: b.waist_cm == null ? null : +b.waist_cm,
          hips: b.hips_cm == null ? null : +b.hips_cm, chest: b.chest_cm == null ? null : +b.chest_cm, arm: b.arm_cm == null ? null : +b.arm_cm,
          thigh: b.thigh_cm == null ? null : +b.thigh_cm, note: b.note || '' })),
      },
      settings: { rest: R.profile?.rest_seconds ?? 90, lastExport: R.profile?.last_export ? +new Date(R.profile.last_export) : null, rescued: prev.owner === user.id ? prev.settings?.rescued : undefined },
      active: prev.owner === user.id ? prev.active : null,
    };
  }

  // Les photos perso sont téléchargées une fois puis gardées en local (hors-ligne)
  async function fetchPhotos(db) {
    for (const ex of db.exercises) {
      if (!ex.photoPath || ex.photo) continue;
      const { data } = await sb.storage.from(BUCKET).download(ex.photoPath);
      if (data) ex.photo = await new Promise(res => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.readAsDataURL(data); });
    }
  }

  // Connexion : on décide qui gagne entre les données du téléphone et celles du compte
  async function onSignedIn() {
    setStatus('syncing');
    try {
      const local = window.getDB();
      let R;
      // Les changements locaux partent d'abord. S'il y en a eu pendant le téléchargement, on recommence :
      // on ne remplace jamais des données pas encore envoyées.
      for (let tries = 0; ; tries++) {
        if (local.owner === user.id && pending()) {
          if (tries === 3) return setStatus(navigator.onLine ? 'error' : 'offline');
          await flush();
          if (pending()) { if (status === 'syncing') setStatus('error'); if (status !== 'idle') return; continue; }
          setStatus('syncing');
        }
        R = await fetchAll();
        if (!(local.owner === user.id && pending())) break;
      }
      const remoteEmpty = !R.exercises.length;
      const localHasData = local.sessions.length || local.body.entries.length || local.recipes.length || local.food.entries.length;

      if (remoteEmpty) {
        // Nouveau compte : on y envoie les données du téléphone (catalogue + éventuel historique)
        local.owner = user.id;
        synced = {}; saveSynced();
        window.setDB(local);
        await flush();
      } else if (!local.owner && localHasData && !confirm('Ce compte contient déjà des données.\nRemplacer les données de ce téléphone par celles du compte ?')) {
        // On garde le local et on l'envoie (fusion simple : le local écrase)
        local.owner = user.id;
        synced = {}; saveSynced();
        window.setDB(local);
        await flush();
      } else {
        const db = toLocal(R, local);
        synced = snapshot(db); saveSynced(); // avant l'ajout du catalogue, pour que ses nouveautés soient envoyées
        window.ensureCatalog(db);
        window.setDB(db);
        await fetchPhotos(db);
        window.setDB(db);
        if (pending()) await flush(); // exercices du catalogue ajoutés depuis
      }
      setStatus('idle');
    } catch (e) {
      console.warn('Connexion :', e);
      setStatus(navigator.onLine ? 'error' : 'offline');
    }
  }

  async function init(onAuth) {
    if (!sb) { onAuth(null); return; }
    const { data } = await sb.auth.getSession();
    user = data.session?.user || null;
    // Nettoie l'URL après le retour de Google (?code=…)
    if (location.search.includes('code=')) history.replaceState(null, '', location.pathname + location.hash);
    sb.auth.onAuthStateChange((event, session) => {
      const was = user?.id;
      user = session?.user || null;
      if (event === 'SIGNED_IN' && user && user.id !== was) onSignedIn().then(() => onAuth(user));
      if (event === 'SIGNED_OUT') onAuth(null);
    });
    onAuth(user);
    if (user) onSignedIn().then(() => onAuth(user));
    window.addEventListener('online', () => schedule(200));
    document.addEventListener('visibilitychange', () => { if (!document.hidden) schedule(200); });
  }

  return {
    enabled,
    init,
    schedule,
    flush,
    get user() { return user; },
    get status() { return status; },
    onStatus(fn) { listeners.add(fn); },
    signInWithGoogle: () => sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname } }),
    async signOut() {
      if (pending()) await flush();
      await sb.auth.signOut();
      synced = {}; saveSynced();
    },
  };
})();
