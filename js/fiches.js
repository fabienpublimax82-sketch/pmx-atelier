/* =====================================================================
   pmx-atelier · fiches.js — FICHES DE PROCESS (données de démo)
   ---------------------------------------------------------------------
   Une fiche = une procédure générique par type de produit, pas par dossier.
   Contenu FICTIF, à valider par l'atelier. Pour ajouter une fiche : une
   entrée de plus dans FICHES, rien d'autre.

   Forme d'une fiche :
     { code, titre, famille, resume, version, date, redige, valide (null = à valider),
       statut: 'valide' | 'a-valider' | 'brouillon', tempsType, a4 (page A4 ou null),
       critiques: [texte], oui: texte, non: texte,
       matieres: [{ element, matiere, reglage, remarque }], epi: [texte],
       etapes: [{ n, poste, sous, ops: [texte], reglages, controle,
                  ref (légende photo de référence), photo (légende photo dossier ou null) }],
       defauts: [{ defaut, cause, remede }], controleFinal: [texte],
       historique: [{ v, date, texte }] }
   ===================================================================== */
(function () {
  'use strict';

  var FICHES = [
    {
      code: 'PRC-DRA-JC', titre: 'Drapeau joint creux', famille: 'Drapeaux',
      resume: 'Enseigne drapeau double face, plateaux alu composite pliés, joint creux en périphérie.',
      version: 'v1', date: '16/12/2026', redige: 'Atelier', valide: null, statut: 'a-valider',
      tempsType: '≈ 6 h pour 600 x 600', a4: 'a4/PRC-DRA-JC.html',
      critiques: [
        'Joint creux constant sur tout le tour : il se voit à 20 m.',
        'Rainures de pliage : ne pas traverser la peau alu extérieure.',
        'Plateaux A et B symétriques (miroir) : vérifier le sens avant fraisage.',
        'Fixations jamais visibles sur les faces.',
        'Potence dimensionnée pour le vent : platine selon le support.'
      ],
      oui: 'Drapeau non lumineux double face, 400 à 1000 mm, finition « premium ».',
      non: 'Drapeau lumineux (autre fiche), très grand format, budget serré (Dibond plat + chant).',
      matieres: [
        { element: 'Plateaux A et B', matiere: 'Alu composite', reglage: '3 mm', remarque: 'Prélaqué ou à peindre' },
        { element: 'Ossature', matiere: 'Tube alu 20 x 20', reglage: 'paroi 2', remarque: 'Barres de 6 m, trait de scie 4 mm' },
        { element: 'Potence + platine', matiere: 'Tube alu 40 x 40', reglage: 'paroi 4', remarque: 'Selon support de pose' },
        { element: 'Contour', matiere: 'Fraise', reglage: '4,1', remarque: 'Moins de 10 mm d\'épaisseur' },
        { element: 'Rainures pliage', matiere: 'Fraise en V 90°', reglage: 'peau ≈ 0,5', remarque: 'Régler sur chute' },
        { element: 'Assemblage', matiere: 'Colle MS + rivets / vis inox', reglage: '-', remarque: 'Côté retour uniquement' }
      ],
      epi: ['Lunettes', 'Casque antibruit (CN, scie)', 'Gants anti-coupure (pliage)', 'Aspiration CN en marche'],
      etapes: [
        { n: 10, poste: 'Bureau', sous: 'Fichiers', ops: ['Plateau A = visuel + retours', 'Plateau B = miroir de A', 'Ossature = plateau - 2 x retour - jeu'],
          reglages: 'Export Méca EPS', controle: 'A et B bien en miroir', ref: 'Fichier type', photo: null },
        { n: 20, poste: 'CN', sous: 'Fraisage', ops: ['Rainures V côté dos', 'Coins dégagés (encoches)', 'Contour'],
          reglages: 'V 90° puis fraise 4,1', controle: 'Peau intacte côté face', ref: 'Rainure correcte', photo: 'Plateaux fraisés' },
        { n: 30, poste: 'Pliage', sous: 'Retours', ops: ['Plier à 90° à la main, d\'un geste', 'Renforcer les coins (équerres collées)'],
          reglages: 'Équerre de contrôle', controle: '90° partout, pas de fissure', ref: 'Coin bien plié', photo: 'Coins pliés' },
        { n: 40, poste: 'Débit', sous: 'Ossature', ops: ['Débit tubes, cadre', 'Potence + platine'],
          reglages: 'Trait de scie 4', controle: 'Cadre d\'équerre (diagonales)', ref: 'Cadre type', photo: null },
        { n: 50, poste: 'Montage', sous: 'Assemblage', ops: ['Plateau A sur cadre', 'Cales pour le joint', 'Plateau B, collage + fixations côté retour'],
          reglages: 'Cales = largeur joint', controle: 'Joint régulier, faces planes', ref: 'Joint régulier', photo: 'Joint creux' },
        { n: 60, poste: 'Finition', sous: 'Adhésif', ops: ['Adhésif / impression des faces', 'Nettoyage, film de protection'],
          reglages: 'Selon dossier', controle: 'Pas de bulle, recto = verso', ref: 'Drapeau fini', photo: 'Les 2 faces' },
        { n: 70, poste: 'Contrôle', sous: '+ emballage', ops: ['Contrôle final', 'Emballer, étiquette n° dossier'],
          reglages: '-', controle: 'Tout coché', ref: 'Colis type', photo: 'Colis étiqueté' }
      ],
      defauts: [
        { defaut: 'Joint qui varie', cause: 'Retours pas à 90°', remede: 'Recaler au pliage, cales au montage' },
        { defaut: 'Fissure au pli', cause: 'Rainure trop profonde', remede: 'Régler sur chute avant série' },
        { defaut: 'Face bombée', cause: 'Colle en surépaisseur', remede: 'Cordons fins, serrer à plat' },
        { defaut: 'Vis visible', cause: 'Fixation côté face', remede: 'Fixer côté retour' }
      ],
      controleFinal: ['Joint creux régulier sur tout le tour', 'Faces planes, aucune fixation visible', 'Recto et verso dans le bon sens', 'Potence et platine montées / fournies', 'Photos dossier prises'],
      historique: [{ v: 'v1', date: '16/12/2026', texte: 'Création (modèle de démo)' }]
    },
    {
      code: 'PRC-LET-PVC', titre: 'Lettres découpées PVC', famille: 'Lettres',
      resume: 'Lettres et logos découpés dans du PVC expansé, fixés à distance du mur sur tiges.',
      version: 'v1', date: '16/12/2026', redige: 'Atelier', valide: null, statut: 'a-valider',
      tempsType: '≈ 3 h pour 10 lettres de 300', a4: null,
      critiques: [
        'Fraise 4,1 sous 10 mm d\'épaisseur, 6,1 à partir de 10 mm.',
        'Karpas : un à chaque bout de trait (ex. barre du milieu du E), sinon ça plie.',
        'PVC = noir ou blanc seulement : toute autre teinte part en peinture.',
        'Gabarit de pose 1:1 avec perçages, fourni avec les lettres.'
      ],
      oui: 'Lettres non lumineuses intérieur ou extérieur abrité, 19 mm en standard.',
      non: 'Lettres lumineuses (lettres boîtiers), très grandes lettres exposées au soleil (dilatation).',
      matieres: [
        { element: 'Lettres', matiere: 'PVC expansé (KOMACEL)', reglage: '19 mm', remarque: 'Blanc ou noir, sinon peinture' },
        { element: 'Contour', matiere: 'Fraise', reglage: '6,1', remarque: 'Épaisseur 10 mm et plus' },
        { element: 'Fixation', matiere: 'Tiges filetées M5 + entretoises', reglage: '-', remarque: '2 par lettre minimum' },
        { element: 'Gabarit', matiere: 'Papier traceur', reglage: '1:1', remarque: 'Repères + perçages' }
      ],
      epi: ['Lunettes', 'Casque antibruit (CN)', 'Masque (ponçage, peinture)'],
      etapes: [
        { n: 10, poste: 'Bureau', sous: 'Fichiers', ops: ['Placer les Karpas', 'Placer les perçages de tiges', 'Imprimer le gabarit 1:1'],
          reglages: 'Specs Corel', controle: 'Un Karpa à chaque bout de trait', ref: 'Karpas bien placés', photo: null },
        { n: 20, poste: 'CN', sous: 'Fraisage', ops: ['Perçages', 'Contour des lettres'],
          reglages: 'Fraise 6,1', controle: 'Lettres qui ne bougent pas', ref: 'Plaque fraisée', photo: 'Lettres fraisées' },
        { n: 30, poste: 'Ébavurage', sous: 'Finition', ops: ['Casser les Karpas', 'Poncer les chants'],
          reglages: 'Grain 120', controle: 'Chants propres, sans trace de Karpa', ref: 'Chant propre', photo: null },
        { n: 40, poste: 'Peinture', sous: 'Si teinte', ops: ['Laquer selon formule (appli Teintes)'],
          reglages: 'Formule Teintes', controle: 'Teinte = nuancier', ref: 'Teinte conforme', photo: 'Teinte + nuancier' },
        { n: 50, poste: 'Montage', sous: 'Tiges', ops: ['Coller / visser tiges et entretoises', 'Présenter sur le gabarit'],
          reglages: 'Tiges M5', controle: 'Tiges = perçages du gabarit', ref: 'Lettres sur gabarit', photo: 'Lettres sur gabarit' },
        { n: 60, poste: 'Contrôle', sous: '+ emballage', ops: ['Compter les lettres', 'Emballer avec le gabarit'],
          reglages: '-', controle: 'Nb lettres = fichier', ref: 'Colis type', photo: 'Colis étiqueté' }
      ],
      defauts: [
        { defaut: 'Lettre qui bouge au fraisage', cause: 'Karpa manquant', remede: 'Ajouter un Karpa par bout de trait' },
        { defaut: 'Chant brûlé', cause: 'Avance trop lente', remede: 'Revoir les vitesses' },
        { defaut: 'Tige de travers', cause: 'Collage sans gabarit', remede: 'Coller sur le gabarit' }
      ],
      controleFinal: ['Toutes les lettres présentes', 'Chants propres', 'Gabarit dans le colis', 'Photos dossier prises'],
      historique: [{ v: 'v1', date: '16/12/2026', texte: 'Création (modèle de démo)' }]
    },
    {
      code: 'PRC-TOL-TAB', titre: 'Tôle tablette', famille: 'Tôlerie',
      resume: 'BROUILLON : contenu à écrire avec l\'atelier. Seule la structure est en place.',
      version: 'v0', date: '16/12/2026', redige: '-', valide: null, statut: 'brouillon',
      tempsType: 'à mesurer', a4: null,
      critiques: ['À compléter par l\'atelier.'],
      oui: 'À compléter.', non: 'À compléter.',
      matieres: [{ element: 'Tôle', matiere: 'Alu (à préciser)', reglage: '?', remarque: 'À compléter' }],
      epi: ['Lunettes', 'Gants anti-coupure'],
      etapes: [
        { n: 10, poste: 'Bureau', sous: 'Fichiers', ops: ['À compléter'], reglages: '-', controle: '-', ref: 'À fournir', photo: null },
        { n: 20, poste: 'Découpe', sous: '', ops: ['À compléter'], reglages: '-', controle: '-', ref: 'À fournir', photo: 'Pièce découpée' },
        { n: 30, poste: 'Pliage', sous: '', ops: ['À compléter'], reglages: '-', controle: '-', ref: 'À fournir', photo: 'Pièce pliée' },
        { n: 40, poste: 'Contrôle', sous: '+ emballage', ops: ['À compléter'], reglages: '-', controle: '-', ref: 'À fournir', photo: 'Colis étiqueté' }
      ],
      defauts: [], controleFinal: ['À compléter'],
      historique: [{ v: 'v0', date: '16/12/2026', texte: 'Squelette vide' }]
    }
  ];

  // Dossiers en fabrication (copie fictive des données du hub, démo).
  var DOSSIERS = [
    { numero: '26-0151', client: 'Boulangerie Fictive', objet: 'Enseigne drapeau lumineuse', fiche: 'PRC-DRA-JC' },
    { numero: '26-0155', client: 'Pharmacie Démo', objet: 'Croix LED + lettres boîtiers', fiche: null },
    { numero: '26-0158', client: 'Garage Test', objet: 'Totem double face', fiche: null },
    { numero: '26-0161', client: 'Restaurant Exemple', objet: 'Lettres découpées façade', fiche: 'PRC-LET-PVC' },
    { numero: '26-0142', client: 'Carrefour Market', objet: 'Signalétique intérieure rayons', fiche: null }
  ];

  window.PMX_FICHES = FICHES;
  window.PMX_DOSSIERS = DOSSIERS;
})();
