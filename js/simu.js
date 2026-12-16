/* =====================================================================
   pmx-atelier · simu.js — FAUX SERVEUR (mode démo)
   ---------------------------------------------------------------------
   Actif tant que PMX_CONFIG.API est vide. Imite le script Apps Script
   (mêmes actions, mêmes réponses) pour que l'appli tourne sans rien installer :
     - dossiers et prénoms FICTIFS, au format de l'onglet Detail ;
     - fiches de process d'exemple ;
     - photos gardées sur CE téléphone (IndexedDB), pas de partage.
   Code atelier de démo : 1234.
   Le jour où API est renseignée, ce fichier n'est plus utilisé.
   ===================================================================== */
(function () {
  'use strict';

  var CODE_DEMO = '1234';

  function jour(dec) {   // dates relatives à aujourd'hui, pour une démo toujours « vivante »
    var d = new Date(); d.setDate(d.getDate() + dec);
    return ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2) + '/' + d.getFullYear();
  }
  function dossier(client, ref, livr, postes) {
    return { cle: client + '|' + ref, client: client, reference: ref, livraison: jour(livr), commercial: 'Commercial',
      postes: postes.map(function (p) { var x = p.split(':'); return { fiche: x[0], statut: x[1] ? 'Fait' : 'A faire', operateur: x[1] || '' }; }) };
  }

  var DONNEES = {
    operateurs: ['Hugo', 'Lucas', 'Nathan', 'Théo'],
    dossiers: [
      dossier('BOULANGERIE DEMO', '269001 ENSEIGNE DRAPEAU', 2, ['Meca:Hugo', 'Bender', 'Peinture', 'Montage']),
      dossier('GARAGE FICTIF', '269002 TOTEM', 4, ['Chassis:Lucas', 'Meca:Hugo', 'Peinture']),
      dossier('PHARMACIE TEST', '269003 CROIX LED', -1, ['Meca:Nathan', 'Montage']),
      dossier('RESTAURANT EXEMPLE', '269004 LETTRES DECOUPEES', 7, ['Meca', 'Peinture']),
      dossier('OPTICIEN DEMO', '269005 CAISSON + VITRO', 9, ['Meca', 'Bender', 'Calepinage', 'Plan de Pose'])
    ],
    fiches: [
      { code: 'PRC-DRA-JC', titre: 'Drapeau joint creux', famille: 'Drapeaux',
        resume: 'Enseigne drapeau double face, plateaux alu composite pliés, joint creux en périphérie.',
        version: 'v1', date: '16/12/2026', redige: 'Fabien', valide: '', statut: 'À valider', tempsType: '≈ 6 h pour 600 x 600',
        critiques: ['Joint creux constant sur tout le tour : il se voit à 20 m', 'Rainures de pliage : ne pas traverser la peau alu', 'Plateaux A et B en miroir : vérifier avant fraisage', 'Fixations jamais visibles sur les faces'],
        oui: 'Drapeau non lumineux double face, 400 à 1000 mm.', non: 'Drapeau lumineux, très grand format.',
        matieres: ['Plateaux : alu composite 3 mm', 'Ossature : tube alu 20 x 20, paroi 2', 'Potence : tube alu 40 x 40, paroi 4', 'Contour : fraise 4,1', 'Rainures : fraise en V 90°, peau ≈ 0,5'],
        epi: ['Lunettes', 'Casque antibruit', 'Gants anti-coupure'],
        defauts: ['Joint qui varie : retours pas à 90° → recaler au pliage', 'Fissure au pli : rainure trop profonde → régler sur chute', 'Face bombée : trop de colle → cordons fins'],
        controleFinal: ['Joint régulier sur tout le tour', 'Faces planes, aucune fixation visible', 'Recto et verso dans le bon sens'],
        historique: ['v1 · 16/12/2026 · Création'],
        etapes: [
          { n: '10', poste: 'Bureau', ops: ['Plateau A = visuel + retours', 'Plateau B = miroir de A'], reglages: 'Export Méca EPS', controle: 'A et B bien en miroir', ref: '' },
          { n: '20', poste: 'CN', ops: ['Rainures V côté dos', 'Coins dégagés', 'Contour'], reglages: 'V 90° puis fraise 4,1', controle: 'Peau intacte côté face', ref: '' },
          { n: '30', poste: 'Pliage', ops: ['Plier à 90° d\'un geste', 'Renforcer les coins'], reglages: 'Équerre de contrôle', controle: '90° partout, pas de fissure', ref: '' },
          { n: '40', poste: 'Montage', ops: ['Plateau A sur cadre', 'Cales pour le joint', 'Plateau B, fixations côté retour'], reglages: 'Cales = largeur du joint', controle: 'Joint régulier, faces planes', ref: '' }
        ] },
      { code: 'PRC-LET-PVC', titre: 'Lettres découpées PVC', famille: 'Lettres',
        resume: 'Lettres et logos découpés dans du PVC expansé, fixés à distance du mur sur tiges.',
        version: 'v1', date: '16/12/2026', redige: 'Fabien', valide: '', statut: 'Brouillon', tempsType: '≈ 3 h pour 10 lettres',
        critiques: ['Fraise 4,1 sous 10 mm, 6,1 à partir de 10 mm', 'Un Karpa à chaque bout de trait, sinon ça plie', 'Gabarit de pose 1:1 fourni avec les lettres'],
        oui: 'Lettres non lumineuses, 19 mm en standard.', non: 'Lettres lumineuses (lettres boîtiers).',
        matieres: ['Lettres : KOMACEL 19 mm', 'Contour : fraise 6,1', 'Fixation : tiges M5 + entretoises'],
        epi: ['Lunettes', 'Casque antibruit', 'Masque (ponçage)'],
        defauts: ['Lettre qui bouge au fraisage : Karpa manquant'], controleFinal: ['Toutes les lettres présentes', 'Gabarit dans le colis'],
        historique: ['v1 · 16/12/2026 · Création'],
        etapes: [
          { n: '10', poste: 'Bureau', ops: ['Placer les Karpas et les perçages', 'Imprimer le gabarit 1:1'], reglages: 'Specs Corel', controle: 'Un Karpa par bout de trait', ref: '' },
          { n: '20', poste: 'CN', ops: ['Perçages', 'Contour'], reglages: 'Fraise 6,1', controle: 'Lettres qui ne bougent pas', ref: '' },
          { n: '30', poste: 'Montage', ops: ['Tiges et entretoises', 'Présenter sur le gabarit'], reglages: 'Tiges M5', controle: 'Tiges = perçages du gabarit', ref: '' }
        ] }
    ]
  };

  /* ---------- photos sur le téléphone ---------- */
  var dbp = null;
  function db() {
    if (!dbp) dbp = new Promise(function (ok, ko) {
      var r = indexedDB.open('pmx-atelier-simu', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('photos', { keyPath: 'id' }); };
      r.onsuccess = function () { ok(r.result); };
      r.onerror = function () { ko(r.error); };
    });
    return dbp;
  }
  function tx(mode, fn) {
    return db().then(function (d) {
      return new Promise(function (ok, ko) {
        var t = d.transaction('photos', mode), res = fn(t.objectStore('photos'));
        t.oncomplete = function () { ok(res && 'result' in res ? res.result : undefined); };
        t.onerror = t.onabort = function () { ko(t.error || new Error('Stockage plein ?')); };
      });
    });
  }
  function b64VersBlob(b64) {
    var bin = atob(b64), u = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return new Blob([u], { type: 'image/jpeg' });
  }
  function blobVersB64(b) {
    return new Promise(function (ok) { var r = new FileReader(); r.onload = function () { ok(String(r.result).split(',')[1]); }; r.readAsDataURL(b); });
  }
  function err(m) { return Promise.reject(Object.assign(new Error(m === 'code' ? 'Code atelier refusé' : m), { code: m })); }
  function lent(x) { return new Promise(function (ok) { setTimeout(function () { ok(x); }, 250); }); }   // un peu de délai, comme un vrai serveur

  function jetonOk(j) {
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(window.PMX_CONFIG.SEL + CODE_DEMO)).then(function (h) {
      return [].map.call(new Uint8Array(h), function (x) { return ('0' + x.toString(16)).slice(-2); }).join('') === j;
    });
  }

  function get(p, j) {
    return jetonOk(j).then(function (ok) {
      if (!ok) return err('code');
      if (p.a === 'init') return lent(JSON.parse(JSON.stringify(DONNEES)));
      if (p.a === 'photos') return tx('readonly', function (s) { return s.getAll(); }).then(function (l) {
        return lent({ photos: l.filter(function (x) { return x.ref === p.ref && !x.trash; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; })
          .map(function (x) { return { id: x.id, nom: x.nom, date: x.date, auteur: x.auteur, commentaire: x.commentaire }; }) });
      });
      if (p.a === 'img') return tx('readonly', function (s) { return s.get(p.id); }).then(function (x) {
        if (!x) return err('fichier non autorisé');
        return blobVersB64(x.blob).then(function (d) { return { type: 'image/jpeg', data: d }; });
      });
      return err('action inconnue');
    });
  }

  function post(b) {
    return jetonOk(b.j).then(function (ok) {
      if (!ok) return err('code');
      if (b.a === 'photo') {
        if (DONNEES.operateurs.indexOf(b.auteur) < 0) return err('prénom inconnu');
        return tx('readonly', function (s) { return s.get(b.uid); }).then(function (deja) {
          if (deja) return { ok: true, id: b.uid, deja: true };
          var x = { id: b.uid, ref: b.ref, cle: b.cle, auteur: b.auteur, commentaire: b.commentaire || '', date: b.date || new Date().toISOString(),
            nom: b.ref + ' - ' + b.auteur + ' - ' + b.uid + '.jpg', blob: b64VersBlob(b.data) };
          return tx('readwrite', function (s) { s.put(x); }).then(function () { return lent({ ok: true, id: x.id }); });
        });
      }
      if (b.a === 'suppr') {
        return tx('readonly', function (s) { return s.get(b.id); }).then(function (x) {
          if (!x) return err('introuvable');
          if (x.auteur !== b.auteur) return err('seul l\'auteur peut supprimer sa photo');
          return tx('readwrite', function (s) { s.delete(b.id); }).then(function () { return { ok: true }; });
        });
      }
      return err('action inconnue');
    });
  }

  function toutEffacer() { return tx('readwrite', function (s) { s.clear(); }); }

  window.PMX_SIMU = { get: get, post: post, toutEffacer: toutEffacer, CODE: CODE_DEMO };
})();
