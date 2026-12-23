'use strict';

/* Catalogue d'exercices : matériel + conseils pour débutante.
   Les schémas animés sont dans diagrams.js (même nom d'exercice). */

// [nom, muscle, matériel, conseils]
const CATALOG = [
  // Pectoraux
  ['Développé couché', 'Pectoraux', 'Banc plat avec un support pour la barre (rack) au-dessus de la tête.',
    ['Allongée, les yeux sous la barre, pieds bien à plat au sol.', 'Descends la barre jusqu\'au milieu de la poitrine, puis pousse.', 'Commence avec la barre seule (20 kg) ou demande à quelqu\'un de te surveiller.']],
  ['Chest press (machine)', 'Pectoraux', 'Machine assise avec deux poignées à hauteur de poitrine que l\'on pousse devant soi.',
    ['Règle le siège pour que les poignées arrivent au milieu de ta poitrine.', 'Pousse sans verrouiller complètement les coudes.', 'Idéal pour débuter avant le développé couché.']],
  ['Développé incliné haltères', 'Pectoraux', 'Banc réglable incliné (environ 30°) + deux haltères.',
    ['Pose les haltères sur les cuisses puis allonge-toi en les ramenant à la poitrine.', 'Pousse vers le haut en rapprochant légèrement les haltères.']],
  ['Pec deck (butterfly)', 'Pectoraux', 'Machine assise avec deux bras/coussins qui se referment devant toi, comme des ailes.',
    ['Règle le siège pour que les poignées soient à hauteur d\'épaules.', 'Ferme les bras devant toi en gardant les coudes légèrement fléchis.']],
  ['Écarté poulie', 'Pectoraux', 'Grande cage avec deux poulies (câbles) en hauteur, une de chaque côté.',
    ['Place-toi au milieu, un pied devant l\'autre, buste légèrement penché.', 'Ramène les poignées devant toi en arc de cercle, comme pour faire un câlin.']],
  ['Pompes', 'Pectoraux', 'Aucun matériel, au sol (sur un tapis).',
    ['Corps gainé en planche, mains un peu plus larges que les épaules.', 'Débutante : fais-les sur les genoux ou les mains sur un banc.']],

  // Dos
  ['Tirage vertical', 'Dos', 'Machine assise avec une longue barre suspendue à un câble au-dessus de la tête et des coussins pour bloquer les cuisses.',
    ['Cale les cuisses sous les coussins, saisis la barre plus large que les épaules.', 'Tire la barre vers le haut de la poitrine en sortant la poitrine.', 'Remonte lentement, sans te laisser tirer.']],
  ['Tirage horizontal', 'Dos', 'Poulie basse avec un banc long, un repose-pieds et une poignée en triangle.',
    ['Pieds sur les cales, genoux légèrement fléchis, dos droit.', 'Tire la poignée vers le nombril en serrant les omoplates.']],
  ['Rowing machine', 'Dos', 'Machine assise avec un coussin contre la poitrine et des poignées devant toi que tu tires vers toi.',
    ['Poitrine contre le coussin, bras tendus devant.', 'Tire les coudes vers l\'arrière en serrant le dos.']],
  ['Rowing haltère', 'Dos', 'Banc plat + un haltère.',
    ['Un genou et une main sur le banc, dos plat.', 'Tire l\'haltère vers la hanche, coude près du corps.']],
  ['Tractions', 'Dos', 'Barre fixe en hauteur (souvent sur la cage à squat ou une station dédiée).',
    ['Débutante : utilise la machine à tractions assistées ou un élastique.', 'Tire jusqu\'à ce que le menton passe la barre.']],
  ['Tractions assistées (élastique)', 'Dos', 'Barre de traction + un gros élastique accroché à la barre, sous les pieds ou les genoux.',
    ['Plus l\'élastique est épais, plus il t\'aide.', 'Descends lentement jusqu\'aux bras tendus.']],

  // Épaules
  ['Développé militaire', 'Épaules', 'Barre posée sur un rack à hauteur d\'épaules (cage à squat).',
    ['Barre posée sur le haut de la poitrine, gaine les abdos et les fessiers.', 'Pousse la barre au-dessus de la tête, sans cambrer le dos.']],
  ['Développé épaules haltères', 'Épaules', 'Banc réglable en position droite + deux haltères.',
    ['Dos bien collé au dossier, haltères à hauteur des oreilles.', 'Pousse au-dessus de la tête puis redescends contrôlé.']],
  ['Shoulder press (machine)', 'Épaules', 'Machine assise avec deux poignées au niveau des épaules que l\'on pousse vers le haut.',
    ['Règle le siège pour que les poignées soient à hauteur d\'épaules.', 'Pousse vers le haut sans décoller le dos.']],
  ['Élévations latérales', 'Épaules', 'Deux petits haltères (debout).',
    ['Coudes légèrement fléchis, monte les bras sur les côtés jusqu\'à l\'horizontale.', 'Prends léger : 2 à 5 kg suffisent largement au début.']],
  ['Oiseau', 'Épaules', 'Banc + deux petits haltères.',
    ['Assise au bout du banc, buste penché vers les cuisses.', 'Ouvre les bras sur les côtés en serrant l\'arrière des épaules.']],

  // Bras
  ['Curl biceps', 'Biceps', 'Deux haltères (debout).',
    ['Coudes collés au corps, monte les haltères en tournant les paumes vers le haut.', 'Ne te balance pas : descends lentement.']],
  ['Curl marteau', 'Biceps', 'Deux haltères (debout).',
    ['Paumes face à face (comme si tu tenais un marteau).', 'Coudes fixes le long du corps.']],
  ['Curl pupitre (machine)', 'Biceps', 'Machine assise avec un pupitre incliné où l\'on pose l\'arrière des bras.',
    ['Arrière des bras bien à plat sur le pupitre.', 'Monte puis redescends lentement sans tendre brutalement.']],
  ['Extension triceps poulie', 'Triceps', 'Poulie haute avec une corde (ou une barre courte).',
    ['Coudes collés au corps, pousse la corde vers le bas jusqu\'aux bras tendus.', 'Écarte légèrement la corde en bas du mouvement.']],
  ['Dips', 'Triceps', 'Deux barres parallèles (station à dips), ou machine à dips assistés.',
    ['Débutante : utilise la machine assistée ou fais-les sur un banc.', 'Descends jusqu\'à ce que les coudes forment un angle droit.']],

  // Jambes
  ['Squat', 'Jambes', 'Cage à squat (grand rack avec des supports réglables pour la barre).',
    ['Barre posée sur le haut du dos (pas sur la nuque), pieds largeur d\'épaules.', 'Descends comme pour t\'asseoir, genoux dans l\'axe des pieds.', 'Commence avec la barre seule pour apprendre le mouvement.']],
  ['Goblet squat', 'Jambes', 'Un haltère ou un kettlebell tenu contre la poitrine.',
    ['Parfait pour apprendre le squat.', 'Garde le buste droit et descends entre tes jambes.']],
  ['Squat Smith machine', 'Jambes', 'Barre guidée sur des rails verticaux (Smith machine / cadre guidé).',
    ['La barre est guidée : plus rassurant pour débuter.', 'Pieds légèrement en avant de la barre.']],
  ['Presse à cuisses', 'Jambes', 'Grosse machine inclinée : tu es assise ou allongée et tu pousses une plateforme avec les pieds.',
    ['Pieds largeur d\'épaules au milieu de la plateforme.', 'Ne verrouille jamais les genoux en haut.', 'Garde le bas du dos collé au dossier.']],
  ['Hack squat', 'Jambes', 'Machine inclinée avec des coussins sur les épaules : tu as le dos contre le dossier et tu fais un squat.',
    ['Dos et épaules bien calés contre les coussins.', 'Descends jusqu\'à ce que les cuisses soient parallèles à la plateforme.']],
  ['Fentes', 'Jambes', 'Deux haltères (ou sans charge au début).',
    ['Grand pas en avant, descends le genou arrière vers le sol.', 'Le genou avant reste au-dessus de la cheville.']],
  ['Step-up', 'Jambes', 'Un banc ou une box + haltères (facultatif).',
    ['Monte sur le banc en poussant sur la jambe avant.', 'Redescends en contrôlant.']],
  ['Leg curl', 'Jambes', 'Machine assise avec un rouleau sous les mollets que l\'on ramène sous le siège (existe aussi en version allongée).',
    ['Règle le rouleau juste au-dessus des talons.', 'Ramène les talons sous toi, puis remonte lentement.']],
  ['Leg extension', 'Jambes', 'Machine assise avec un rouleau devant les chevilles que l\'on monte en tendant les jambes.',
    ['Genoux alignés avec l\'axe de rotation de la machine.', 'Tends les jambes, marque une pause en haut, redescends lentement.']],
  ['Soulevé de terre roumain', 'Jambes', 'Une barre (ou deux haltères), debout.',
    ['Jambes presque tendues, pousse les fesses en arrière en descendant la barre le long des jambes.', 'Dos toujours plat ; remonte en serrant les fessiers.']],
  ['Mollets debout', 'Jambes', 'Machine à mollets debout (coussins sur les épaules) ou une marche.',
    ['Monte le plus haut possible sur la pointe des pieds.', 'Descends les talons sous le niveau de la marche.']],

  // Fessiers
  ['Hip thrust', 'Fessiers', 'Banc plat + barre avec un coussin (ou machine hip thrust dédiée).',
    ['Haut du dos appuyé sur le banc, barre sur les hanches (avec un coussin !).', 'Pousse les hanches vers le haut en serrant fort les fessiers.']],
  ['Abduction machine', 'Fessiers', 'Machine assise avec des coussins à l\'extérieur des genoux que l\'on écarte.',
    ['Écarte les jambes vers l\'extérieur, puis reviens lentement.', 'Penche-toi un peu en avant pour cibler davantage les fessiers.']],
  ['Adduction machine', 'Jambes', 'Même machine que l\'abduction, coussins à l\'intérieur des genoux que l\'on resserre.',
    ['Resserre les jambes puis rouvre lentement.', 'Travaille l\'intérieur des cuisses.']],
  ['Kickback poulie', 'Fessiers', 'Poulie basse avec une sangle de cheville.',
    ['Attache la sangle à la cheville, tiens-toi à la machine.', 'Pousse la jambe vers l\'arrière en serrant le fessier, sans cambrer.']],
  ['Kickback au sol', 'Fessiers', 'Au sol, à quatre pattes (tapis).',
    ['Monte une jambe vers l\'arrière, genou plié, comme pour pousser le plafond avec le pied.']],

  // Abdos
  ['Gainage', 'Abdos', 'Au sol, sur un tapis.',
    ['Sur les avant-bras, corps bien aligné de la tête aux pieds.', 'Note le temps tenu en secondes dans la colonne « sec ».']],
  ['Crunch', 'Abdos', 'Au sol, sur un tapis.',
    ['Enroule le haut du dos en rapprochant les côtes du bassin.', 'Ne tire pas sur la nuque avec les mains.']],
  ['Crunch machine', 'Abdos', 'Machine assise avec des poignées ou coussins au niveau des épaules.',
    ['Enroule le buste vers l\'avant en contractant les abdos.']],
  ['Relevé de jambes', 'Abdos', 'Banc plat (ou au sol).',
    ['Allongée, mains sous les fesses ou agrippées au banc.', 'Monte les jambes tendues puis redescends sans toucher le sol.']],

  // Cardio
  ['Tapis de course', 'Cardio', 'Tapis roulant.',
    ['Note la durée en minutes, et la distance si tu veux.', 'Une pente de 5 à 10 % en marchant, c\'est aussi un excellent cardio.']],
  ['Vélo', 'Cardio', 'Vélo d\'appartement.',
    ['Règle la selle : jambe presque tendue quand la pédale est en bas.']],
  ['Vélo elliptique', 'Cardio', 'Elliptique : machine avec deux grandes pédales et deux poignées mobiles.',
    ['Mouvement doux pour les articulations, pousse et tire avec les bras.']],
  ['Escalier (stepper)', 'Cardio', 'Machine avec un escalier qui défile.',
    ['Tiens-toi légèrement aux rampes sans t\'y appuyer.']],
  ['Rameur', 'Cardio', 'Rameur : siège sur un rail avec une poignée reliée à un câble.',
    ['Pousse d\'abord avec les jambes, puis tire avec les bras.']],
];

const CATALOG_BY_NAME = Object.fromEntries(CATALOG.map(([name, muscle, gear, tips]) => [name, { muscle, gear, tips }]));
