# Séance

Carnet de sport perso, en web app installable (PWA) : programme de la semaine, suivi des séances (poids × répétitions), progrès, schémas animés des exercices, guide alimentaire et suivi du corps.

- **Hors-ligne d'abord** : tout fonctionne sans réseau, les données sont synchronisées avec Supabase dès que possible.
- **Compte Google** via Supabase Auth.
- **Aucune étape de build** : HTML/CSS/JS natif, hébergé sur GitHub Pages.

## Structure

| Fichier | Rôle |
|---|---|
| `index.html` | Coquille de l'app |
| `app.js` | Vues, routeur, logique (séances, minuteur, graphiques…) |
| `themes.js` | Coloris de l'app (palettes) |
| `sync.js` | Synchronisation locale ⇄ Supabase (envoi des différences uniquement) |
| `exercises.js` | Catalogue d'exercices + conseils |
| `diagrams.js` | Schémas SVG animés (cinématique inverse) |
| `foods.js` | Guide alimentaire |
| `calories.js` | Journal alimentaire (calories, protéines) |
| `needs.js` | Calcul des besoins quotidiens |
| `install.js` | Aide à l'installation sur l'écran d'accueil |
| `config.js` | URL + clé publique Supabase |
| `sw.js` | Service worker (cache hors-ligne) |
| `supabase/schema.sql` | Tables, index, RLS, stockage photos |

## Base de données

Tables : `profiles`, `exercises`, `program_days`, `program_items`, `workout_sessions`, `workout_sets`, `body_measurements`, `recipes`, `food_entries` + bucket privé `exercise-photos`. Chaque ligne appartient à un compte (`user_id`) et la RLS empêche tout accès aux données des autres.

## Développement local

```bash
node .claude/serve.js   # http://localhost:8931
```
