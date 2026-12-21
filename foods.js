'use strict';

/* Guide alimentaire : conseils généraux (pas un avis médical).
   Valeurs nutritionnelles approximatives pour 100 g (aliment cuit quand c'est précisé). */

const FOOD_CATS = [
  ['prot', 'Protéines', '💪', 'Pour réparer et construire le muscle après l\'effort.'],
  ['gluc', 'Glucides', '⚡', 'Le carburant de tes séances : l\'énergie des muscles.'],
  ['gras', 'Bons gras', '🥑', 'Pour les hormones, la peau et la satiété.'],
  ['vege', 'Fruits & légumes', '🥦', 'Vitamines, minéraux et fibres : la base de tout.'],
];

const MOMENTS = ['Petit-déj', 'Avant séance', 'Après séance', 'Snack'];

// id, catégorie, emoji, nom, accroche, protéines (g/100 g), kcal/100 g, mention de la base (ex. "cuit"), portion, bienfaits, idées, moments
const FOODS = [
  // ---------- Protéines ----------
  ['oeuf', 'prot', '🥚', 'Œufs', 'La protéine la plus complète et la moins chère.', 13, 145, '',
    '2 à 3 œufs', ['Contient tous les acides aminés dont le muscle a besoin.', 'Riche en vitamine D, B12 et choline.', 'Le jaune est bon pour toi : pas besoin de ne garder que le blanc.'],
    ['Omelette aux légumes', 'Œufs durs en snack', 'Œuf au plat sur une tartine complète'], ['Petit-déj', 'Après séance']],
  ['poulet', 'prot', '🍗', 'Poulet & dinde', 'Très riche en protéines, très peu gras.', 30, 160, 'cuit',
    '1 filet (120–150 g)', ['Environ 35 à 45 g de protéines par portion.', 'Très peu de graisses, facile à intégrer partout.'],
    ['Bowl poulet, riz et légumes', 'Wrap poulet crudités', 'Émincé de dinde sauté au wok'], ['Après séance']],
  ['poisson', 'prot', '🐟', 'Saumon & poissons gras', 'Protéines + oméga-3 anti-inflammatoires.', 21, 200, '',
    '1 pavé (120 g), 2 fois par semaine', ['Les oméga-3 aident la récupération et le cœur.', 'Bonne source de vitamine D.', 'Pense aussi aux sardines et maquereaux : moins chers, tout aussi bons.'],
    ['Saumon au four et légumes rôtis', 'Sardines sur pain complet', 'Poke bowl'], ['Après séance']],
  ['thon', 'prot', '🥫', 'Thon au naturel', 'Pratique, pas cher, ultra protéiné.', 25, 115, 'égoutté',
    '1 petite boîte (100–140 g)', ['Se garde au placard : parfait quand le frigo est vide.', 'Choisis-le au naturel plutôt qu\'à l\'huile.'],
    ['Salade de pâtes complètes au thon', 'Wrap thon et fromage blanc', 'Thon sur des galettes de riz'], ['Après séance', 'Snack']],
  ['skyr', 'prot', '🥛', 'Skyr, fromage blanc, yaourt grec', 'Le snack protéiné par excellence.', 10, 60, 'skyr nature',
    '1 pot (150 g) ≈ 15 g de protéines', ['Riche en caséine, une protéine qui se digère lentement.', 'Apporte du calcium.', 'Prends-le nature et sucre toi-même (fruits, miel) : les versions aromatisées sont souvent très sucrées.'],
    ['Skyr + fruits rouges + granola', 'Overnight oats', 'Sauce au fromage blanc et herbes'], ['Petit-déj', 'Après séance', 'Snack']],
  ['legumineuses', 'prot', '🫘', 'Lentilles & pois chiches', 'Protéines végétales + fibres + glucides.', 9, 120, 'cuits',
    '150 à 200 g cuits', ['Rassasiants grâce aux fibres.', 'Riches en fer et magnésium.', 'Associe-les à une céréale (riz, pain) pour des protéines complètes.'],
    ['Dahl de lentilles corail', 'Houmous maison', 'Salade de pois chiches, tomate, feta'], ['Après séance']],
  ['tofu', 'prot', '🧈', 'Tofu & tempeh', 'L\'alternative végétale à la viande.', 13, 130, 'tofu ferme',
    '150 g', ['Protéine végétale complète.', 'Prend le goût de ce que tu cuisines avec : marine-le !'],
    ['Tofu sauté sauce soja et sésame', 'Brochettes de tofu mariné', 'Tofu brouillé façon œufs'], ['Après séance']],
  ['edamame', 'prot', '🫛', 'Edamame', 'Le snack végétal croquant et protéiné.', 11, 120, '',
    '1 bol (100–150 g)', ['Fèves de soja : protéines complètes et fibres.', 'Se trouvent au rayon surgelés.'],
    ['À l\'apéro avec un peu de sel', 'Dans un poke bowl'], ['Snack']],

  // ---------- Glucides ----------
  ['avoine', 'gluc', '🥣', 'Flocons d\'avoine', 'L\'énergie qui dure, idéale le matin.', 13, 370, 'crus',
    '40 à 60 g', ['Glucides à libération lente : pas de coup de barre.', 'Riches en fibres qui rassasient longtemps.', 'Contiennent aussi des protéines.'],
    ['Porridge banane-cannelle', 'Overnight oats', 'Pancakes avoine-banane-œuf'], ['Petit-déj', 'Avant séance']],
  ['riz', 'gluc', '🍚', 'Riz (basmati, complet)', 'Le féculent de base, facile à digérer.', 3, 130, 'cuit',
    '150 à 200 g cuits', ['Recharge les réserves d\'énergie des muscles après l\'effort.', 'Le basmati et le riz complet calent plus longtemps que le riz blanc classique.'],
    ['Bowl riz-poulet-légumes', 'Riz sauté aux légumes et œuf', 'Riz au lait maison avec lait d\'amande'], ['Après séance']],
  ['patate', 'gluc', '🍠', 'Patate douce', 'Glucides + vitamine A, ultra rassasiante.', 2, 90, 'cuite',
    '200 g', ['Riche en bêta-carotène (vitamine A) et en potassium.', 'Index glycémique plus bas que la pomme de terre classique.'],
    ['Frites de patate douce au four', 'Purée patate douce-carotte', 'Patate douce farcie au thon'], ['Après séance']],
  ['pain', 'gluc', '🍞', 'Pain complet ou aux céréales', 'Plus de fibres que le pain blanc.', 9, 250, '',
    '2 tranches (60–80 g)', ['Garde mieux la satiété que la baguette blanche.', 'Pratique avant une séance.'],
    ['Tartine avocat-œuf', 'Tartine beurre de cacahuète-banane', 'Sandwich poulet-crudités'], ['Petit-déj', 'Avant séance']],
  ['quinoa', 'gluc', '🌾', 'Quinoa', 'Féculent riche en protéines.', 4.4, 120, 'cuit',
    '150 g cuits', ['Contient tous les acides aminés essentiels.', 'Sans gluten, riche en magnésium.'],
    ['Salade de quinoa, feta, concombre', 'Quinoa en accompagnement du saumon'], ['Après séance']],
  ['banane', 'gluc', '🍌', 'Banane', 'Le pré-séance parfait, en 2 minutes.', 1, 90, '',
    '1 banane', ['Sucres rapides et faciles à digérer avant l\'effort.', 'Riche en potassium (utile contre les crampes).'],
    ['Telle quelle 30–60 min avant la séance', 'Dans un smoothie', 'Avec du beurre de cacahuète'], ['Avant séance', 'Snack']],

  // ---------- Bons gras ----------
  ['avocat', 'gras', '🥑', 'Avocat', 'Bonnes graisses + fibres.', 2, 160, '',
    '½ avocat', ['Riche en graisses mono-insaturées, bonnes pour le cœur.', 'Apporte du potassium et des fibres.'],
    ['Avocado toast avec un œuf', 'Guacamole maison', 'Dans un bowl'], ['Petit-déj']],
  ['oleagineux', 'gras', '🥜', 'Amandes, noix, noisettes', 'Le snack nomade qui rassasie.', 20, 600, '',
    '1 poignée (25–30 g)', ['Très énergétiques : une petite poignée suffit.', 'Riches en magnésium et vitamine E.', 'Les noix apportent des oméga-3.'],
    ['En snack avec un fruit', 'Dans le porridge ou le skyr', 'Concassées sur une salade'], ['Snack']],
  ['beurre-cacahuete', 'gras', '🥄', 'Beurre de cacahuète', 'Gourmand, protéiné, mais très calorique.', 25, 600, '',
    '1 cuillère à soupe (15 g)', ['Choisis-le 100 % cacahuètes, sans sucre ni huile ajoutés.', 'Attention aux quantités : c\'est vite beaucoup de calories.'],
    ['Sur une tartine avec de la banane', 'Dans un smoothie', 'Avec des quartiers de pomme'], ['Petit-déj', 'Snack']],
  ['huile-olive', 'gras', '🫒', 'Huile d\'olive & de colza', 'Les huiles du quotidien.', 0, 900, '',
    '1 cuillère à soupe par repas', ['Olive pour la cuisson et les salades.', 'Colza (ou noix) pour les oméga-3, plutôt à froid.'],
    ['Vinaigrette maison', 'Filet sur les légumes rôtis'], []],
  ['chia', 'gras', '⚫', 'Graines de chia & de lin', 'Oméga-3 et fibres en petite cuillère.', 17, 490, '',
    '1 cuillère à soupe', ['Riches en oméga-3 végétaux et en fibres.', 'Le lin doit être moulu pour être bien assimilé.'],
    ['Pudding de chia au lait d\'amande', 'Dans les overnight oats', 'Sur un yaourt'], ['Petit-déj']],
  ['chocolat', 'gras', '🍫', 'Chocolat noir (70 % et +)', 'Le petit plaisir qui a sa place.', 8, 580, '',
    '2 carrés', ['Riche en magnésium et antioxydants.', 'Un plaisir maîtrisé aide à tenir sur la durée !'],
    ['2 carrés après le repas', 'Fondu sur des fraises'], ['Snack']],

  // ---------- Fruits & légumes ----------
  ['brocoli', 'vege', '🥦', 'Brocoli', 'Le super-légume du sportif.', 3, 35, '',
    '1 belle portion (200 g)', ['Très riche en vitamine C et K.', 'Plein de fibres pour très peu de calories.'],
    ['Vapeur avec un filet d\'huile d\'olive', 'Rôti au four avec parmesan', 'Dans un wok'], ['Après séance']],
  ['epinards', 'vege', '🥬', 'Épinards & légumes verts', 'Fer, magnésium et vitamines.', 3, 25, '',
    '2 grosses poignées', ['Bons pour l\'apport en fer (à associer à de la vitamine C pour mieux l\'absorber).', 'Se glissent partout : omelette, pâtes, smoothie.'],
    ['Omelette épinards-feta', 'Pousses d\'épinards en salade', 'Dans un smoothie vert'], []],
  ['fruits-rouges', 'vege', '🫐', 'Fruits rouges', 'Antioxydants, peu sucrés.', 1, 45, '',
    '1 bol (100–150 g)', ['Aident la récupération grâce à leurs antioxydants.', 'Les surgelés sont aussi bons que les frais et moins chers.'],
    ['Dans le skyr ou le porridge', 'En smoothie', 'Tels quels en dessert'], ['Petit-déj', 'Snack']],
  ['agrumes', 'vege', '🥝', 'Kiwi & agrumes', 'Vitamine C pour l\'immunité.', 1, 50, '',
    '1 à 2 fruits', ['Un kiwi couvre presque tous tes besoins en vitamine C de la journée.', 'Aide à absorber le fer des végétaux.'],
    ['En dessert', 'Dans une salade de fruits'], ['Petit-déj', 'Snack']],
  ['poivron', 'vege', '🫑', 'Poivrons, tomates, carottes', 'Couleurs = vitamines.', 1, 30, '',
    'La moitié de ton assiette', ['Varier les couleurs, c\'est varier les vitamines.', 'Crus en bâtonnets, c\'est le snack le plus léger qui soit.'],
    ['Bâtonnets de légumes + houmous', 'Poêlée de légumes', 'Gaspacho en été'], ['Snack']],
];

// Conseils clés : [emoji, titre, texte, puces]
const FOOD_TIPS = [
  ['🍽️', 'L\'assiette équilibrée', 'Un repère simple pour chaque repas, sans rien peser :',
    ['½ assiette de légumes', '¼ de protéines (viande, poisson, œufs, tofu, légumineuses)', '¼ de féculents (riz, patate douce, quinoa, pain complet)', '+ 1 cuillère de bonne matière grasse']],
  ['⏰', 'Avant la séance', 'Mange 1 à 2 h avant pour avoir de l\'énergie sans être lourde.',
    ['Repas léger : glucides + un peu de protéines (ex. tartine + skyr)', 'Si tu as peu de temps : une banane 30 min avant', 'Évite les plats très gras ou très copieux juste avant']],
  ['🔁', 'Après la séance', 'Dans les 2 h qui suivent, aide tes muscles à récupérer :',
    ['Des protéines pour réparer le muscle (20 à 30 g)', 'Des glucides pour recharger l\'énergie', 'Ex. bowl poulet-riz, omelette + pain complet, skyr + banane']],
  ['💪', 'Les protéines dans la journée', 'Mieux vaut en avoir à chaque repas que tout le soir.',
    ['Repère : une portion de protéines à chaque repas', 'Un snack protéiné si tu as faim (skyr, œuf dur, edamame)', 'Les besoins varient selon chacune : un·e diététicien·ne peut t\'aider à les préciser']],
  ['💧', 'L\'hydratation', 'Même une petite déshydratation fait baisser la performance.',
    ['Environ 1,5 à 2 L d\'eau par jour, plus les jours de sport', 'Bois par petites gorgées pendant la séance', 'Urine claire = bien hydratée']],
  ['🛒', 'À limiter (sans s\'interdire)', 'Pas d\'aliment interdit, mais certains sont à garder pour le plaisir :',
    ['Sodas et jus sucrés', 'Plats ultra-transformés, biscuits industriels', 'Alcool : il freine la récupération musculaire', 'La règle des 80/20 : 80 % d\'aliments simples, 20 % de plaisir']],
];
