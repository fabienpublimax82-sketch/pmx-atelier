/* =====================================================================
   pmx-atelier · app.js — écrans (navigation par #)
     connexion : code atelier, puis prénom
     #/                accueil
     #/fiches          bibliothèque des fiches de process
     #/fiche/CODE      une fiche
     #/dossiers        dossiers en cours (Suivi_Production, lecture seule)
     #/dossier/CLE     photos du dossier
   Fiches et photos sont deux fonctions séparées.
   Entrée depuis le hub : ?dossier=N (pré-remplit la recherche).
   ===================================================================== */
(function () {
  'use strict';

  var A = window.PMX_API, app = document.getElementById('app');
  var D = null;            // { operateurs, dossiers, fiches, horsLigne }
  var filtre = new URLSearchParams(location.search).get('dossier') || '';
  var urlsLocales = [];
  var ICO_CAM = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M9 3 7.2 5H4a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-3.2L15 3H9zm3 5a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"/></svg>';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function $(id) { return document.getElementById(id); }
  function dateFr(iso) {
    var d = new Date(iso);
    return d.toLocaleDateString('fr-FR') + ' ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  }
  function jourTri(s) { var m = String(s).match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/); return m ? m[3] + m[2].padStart(2, '0') + m[1].padStart(2, '0') : '99999999'; }
  function liberer() { urlsLocales.forEach(function (u) { URL.revokeObjectURL(u); }); urlsLocales = []; }
  function fait(p) { return /^fait/i.test(String(p.statut).trim()); }

  function barre(retour, titre) {
    return '<header class="barre">' +
      (retour ? '<a class="retour" href="' + retour + '" aria-label="Retour">‹</a>' : '<img class="logo" src="img/logo-blanc.png" alt="Publimax">') +
      '<span class="titre-barre">' + esc(titre) + '</span>' +
      '<span class="envoi" id="envoi" hidden></span></header>' +
      (A.demo() ? '<div class="bandeau-demo">Mode démo : dossiers fictifs, photos gardées sur ce téléphone</div>' : '') +
      (D && D.horsLigne ? '<div class="horsligne">Hors ligne : données du ' + esc(dateFr(D.horsLigne)) + '</div>' : '');
  }

  /* ---------- connexion ---------- */
  function ecranCode(msg) {
    app.innerHTML = '<main class="connexion"><img class="logo-grand" src="img/logo.png" alt="Publimax">' +
      '<h1>Atelier</h1>' + (msg ? '<p class="erreur">' + esc(msg) + '</p>' : '') +
      (A.demo() ? '<p class="info">Mode démo : le code est <b>' + esc(window.PMX_SIMU.CODE) + '</b></p>' : '') +
      '<form id="f"><input id="code" type="password" autocomplete="current-password" placeholder="Code atelier" required>' +
      '<button class="bouton grand">Entrer</button></form></main>';
    $('f').onsubmit = function (e) {
      e.preventDefault();
      var b = this.querySelector('button'); b.disabled = true; b.textContent = 'Vérification…';
      A.connecter($('code').value.trim()).then(function (d) { D = d; ecranPrenom(); })
        .catch(function (err) { ecranCode(/fetch|network/i.test(err.message) ? 'Pas de réseau.' : err.message); });
    };
  }

  function ecranPrenom() {
    app.innerHTML = '<main class="connexion"><img class="logo-grand" src="img/logo.png" alt="Publimax"><h1>Qui es-tu ?</h1>' +
      '<div class="prenoms">' + D.operateurs.map(function (p) { return '<button class="carte-prenom" data-p="' + esc(p) + '">' + esc(p) + '</button>'; }).join('') +
      '</div><p class="petit">Ton prénom signe tes photos.</p></main>';
    [].forEach.call(document.querySelectorAll('.carte-prenom'), function (b) {
      b.onclick = function () {
        A.majSession({ prenom: b.getAttribute('data-p') });
        if (filtre) location.hash = '#/dossiers'; else if (location.hash) location.hash = '#/';
        route(); A.envoyer();
      };
    });
  }

  /* ---------- accueil ---------- */
  function ecranAccueil() {
    app.innerHTML = barre(null, 'Atelier') + '<main class="page">' +
      '<p class="bonjour">Salut <b>' + esc(A.session().prenom) + '</b></p>' +
      '<div class="grandes">' +
      '<a class="grande" href="#/dossiers">' + ICO_CAM + '<b>Photos dossiers</b><span>Ce que tu as produit, rangé par dossier</span></a>' +
      '<a class="grande" href="#/fiches"><b>Fiches de process</b><span>Comment on fabrique : étapes, réglages, contrôles</span></a>' +
      '</div>' +
      '<p class="petit"><button class="lien" id="actu">Actualiser</button> · <button class="lien" id="qui">Changer de prénom</button> · ' +
      '<button class="lien" id="sortir">Se déconnecter</button></p>' +
      (A.demo() ? '<p class="petit"><button class="lien" id="raz">Effacer les photos de démo</button></p>' : '') +
      '<p class="petit">Version ' + esc(window.PMX_CONFIG.VERSION) + (A.demo() ? ' · démo' : '') + ' · <a href="https://fabienpublimax82-sketch.github.io/pmx-hub/">Hub</a></p></main>';
    $('actu').onclick = function () { recharger(true); };
    $('qui').onclick = function () { A.majSession({ prenom: '' }); ecranPrenom(); };
    $('sortir').onclick = function () {
      A.enAttente().catch(function () { return []; }).then(function (l) {
        if (l.length && !confirm(l.length + ' photo(s) pas encore envoyée(s). Elles partiront à la prochaine connexion. Se déconnecter ?')) return;
        A.deconnecter(); D = null; ecranCode();
      });
    };
    if ($('raz')) $('raz').onclick = function () {
      if (confirm('Effacer toutes les photos de démo de ce téléphone ?')) window.PMX_SIMU.toutEffacer().then(function () { toast('Photos de démo effacées'); });
    };
    majEnvoi();
  }

  /* ---------- fiches de process ---------- */
  var STATUTS = { 'validee': 'ok', 'a valider': 'att', 'brouillon': 'gris' };
  function pastille(s) {
    var k = String(s || 'Brouillon').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    return '<span class="pill ' + (STATUTS[k] || 'gris') + '">' + esc(s || 'Brouillon') + '</span>';
  }
  function fiche(code) { return D.fiches.filter(function (f) { return f.code === code; })[0]; }

  function ecranFiches() {
    var fam = {};
    D.fiches.forEach(function (f) { (fam[f.famille] = fam[f.famille] || []).push(f); });
    app.innerHTML = barre('#/', 'Fiches de process') + '<main class="page">' +
      '<input class="recherche" id="q" type="search" placeholder="Chercher une fiche">' +
      (D.fiches.length ? '' : '<p class="petit">Aucune fiche pour l\'instant.</p>') +
      Object.keys(fam).sort().map(function (k) {
        return '<h2>' + esc(k) + '</h2>' + fam[k].map(function (f) {
          return '<a class="carte" data-t="' + esc((f.code + ' ' + f.titre + ' ' + f.famille + ' ' + f.resume).toLowerCase()) + '" href="#/fiche/' + encodeURIComponent(f.code) + '">' +
            '<span class="code">' + esc(f.code) + (f.version ? ' · ' + esc(f.version) : '') + '</span> ' + pastille(f.statut) +
            '<b>' + esc(f.titre) + '</b><span class="sous">' + esc(f.resume) + '</span></a>';
        }).join('');
      }).join('') + '</main>';
    $('q').oninput = function () {
      var q = this.value.trim().toLowerCase();
      [].forEach.call(document.querySelectorAll('.carte'), function (c) { c.hidden = q && c.getAttribute('data-t').indexOf(q) < 0; });
    };
  }

  function liste(titre, l, cls) {
    return l && l.length ? '<h2>' + titre + '</h2><ul class="' + (cls || 'puces') + '">' + l.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '';
  }

  function ecranFiche(code) {
    var f = fiche(code);
    if (!f) { app.innerHTML = barre('#/fiches', 'Fiche') + '<main class="page"><p>Fiche introuvable.</p></main>'; return; }
    app.innerHTML = barre('#/fiches', f.code) + '<main class="page">' +
      '<div class="entete"><span class="code">' + esc(f.code) + (f.version ? ' · ' + esc(f.version) : '') + (f.date ? ' du ' + esc(f.date) : '') + '</span> ' + pastille(f.statut) +
      '<h1>' + esc(f.titre) + '</h1><p>' + esc(f.resume) + '</p>' +
      '<dl><dt>Famille</dt><dd>' + esc(f.famille) + '</dd>' + (f.tempsType ? '<dt>Temps type</dt><dd>' + esc(f.tempsType) + '</dd>' : '') +
      '<dt>Rédigé par</dt><dd>' + esc(f.redige || '—') + '</dd><dt>Validé par</dt><dd>' + esc(f.valide || '—') + '</dd></dl></div>' +
      (f.critiques.length ? '<div class="crit"><h3>⚠ À lire avant de commencer</h3><ul>' + f.critiques.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ul></div>' : '') +
      (f.oui || f.non ? '<div class="bloc">' + (f.oui ? '<p><b class="ok">✔ Oui</b> ' + esc(f.oui) + '</p>' : '') + (f.non ? '<p><b class="ko">✘ Non</b> ' + esc(f.non) + '</p>' : '') + '</div>' : '') +
      liste('Matières et outillage', f.matieres) +
      (f.epi.length ? '<h2>Sécurité</h2><p>' + f.epi.map(function (e) { return '<span class="tag">' + esc(e) + '</span>'; }).join('') + '</p>' : '') +
      (f.etapes.length ? '<h2>Étapes</h2>' : '') +
      f.etapes.map(function (e) {
        return '<section class="etape"><div class="num">' + esc(e.n) + '</div><div class="corps"><h3>' + esc(e.poste) + '</h3>' +
          '<ul>' + e.ops.map(function (o) { return '<li>' + esc(o) + '</li>'; }).join('') + '</ul>' +
          (e.reglages ? '<p><b>Réglages :</b> ' + esc(e.reglages) + '</p>' : '') +
          (e.controle ? '<p class="ctl"><b>Contrôle :</b> ' + esc(e.controle) + '</p>' : '') +
          (e.ref ? '<button class="ref" data-id="' + esc(e.ref) + '"><span>Photo de référence…</span></button>' : '') +
          '</div></section>';
      }).join('') +
      liste('Défauts fréquents', f.defauts) + liste('Contrôle final', f.controleFinal, 'coches') + liste('Historique', f.historique, 'puces petit') +
      '</main>';
    [].forEach.call(document.querySelectorAll('button.ref'), function (b) {
      var id = b.getAttribute('data-id');
      A.image(id, true).then(function (u) { b.innerHTML = '<img src="' + u + '" alt="Photo de référence">'; })
        .catch(function () { b.innerHTML = '<span>Photo de référence indisponible</span>'; });
      b.onclick = function () { voir({ id: id, auteur: '', commentaire: 'Photo de référence' }, null); };
    });
  }

  /* ---------- dossiers ---------- */
  function ecranDossiers() {
    var l = D.dossiers.slice().sort(function (a, b) { return jourTri(a.livraison) < jourTri(b.livraison) ? -1 : 1; });
    A.enAttente().catch(function () { return []; }).then(function (att) {
      var n = {}; att.forEach(function (x) { n[x.ref] = (n[x.ref] || 0) + 1; });
      app.innerHTML = barre('#/', 'Dossiers en cours') + '<main class="page">' +
        '<input class="recherche" id="q" type="search" placeholder="N° ou client" value="' + esc(filtre) + '">' +
        l.map(function (d) {
          return '<a class="carte" data-t="' + esc((d.reference + ' ' + d.client).toLowerCase()) + '" href="#/dossier/' + encodeURIComponent(d.cle) + '">' +
            '<b>' + esc(d.reference) + '</b><span class="sous">' + esc(d.client) + (d.livraison ? ' · livraison ' + esc(d.livraison) : '') + '</span>' +
            '<span class="postes">' + d.postes.map(function (p) { return '<span class="poste' + (fait(p) ? ' fait' : '') + '">' + esc(p.fiche) + '</span>'; }).join('') + '</span>' +
            (n[d.reference] ? '<em class="attente">' + n[d.reference] + ' photo(s) à envoyer</em>' : '') + '</a>';
        }).join('') +
        (l.length ? '' : '<p class="petit">Aucun dossier en cours dans le Suivi.</p>') +
        '<p class="petit" id="rien" hidden>Aucun dossier ne correspond.</p></main>';
      function appliquer() {
        var q = $('q').value.trim().toLowerCase(), vus = 0; filtre = $('q').value;
        [].forEach.call(document.querySelectorAll('.carte'), function (c) { c.hidden = q && c.getAttribute('data-t').indexOf(q) < 0; if (!c.hidden) vus++; });
        $('rien').hidden = !(q && !vus);
      }
      $('q').oninput = appliquer; appliquer();
      majEnvoi();
    });
  }

  function ecranDossier(cle) {
    var d = D.dossiers.filter(function (x) { return x.cle === cle; })[0];
    if (!d) { app.innerHTML = barre('#/dossiers', 'Dossier') + '<main class="page"><p>Ce dossier n\'est plus dans le Suivi (terminé ou archivé).</p></main>'; return; }
    liberer();
    app.innerHTML = barre('#/dossiers', d.reference) + '<main class="page">' +
      '<div class="entete-dossier"><b>' + esc(d.reference) + '</b><span>' + esc(d.client) + (d.livraison ? ' · livraison ' + esc(d.livraison) : '') + '</span>' +
      '<span class="postes">' + d.postes.map(function (p) {
        return '<span class="poste' + (fait(p) ? ' fait' : '') + '">' + esc(p.fiche) + (p.operateur ? ' · ' + esc(p.operateur) : '') + '</span>';
      }).join('') + '</span></div>' +
      '<input class="champ" id="com" placeholder="Commentaire (facultatif)" maxlength="300">' +
      '<div class="actions"><button class="bouton grand" id="cam">' + ICO_CAM + ' Prendre une photo</button>' +
      '<button class="bouton secondaire" id="gal">Galerie</button></div>' +
      '<div id="attente"></div><h2 id="titre-photos">Photos</h2><div id="photos"><p class="petit">Chargement…</p></div></main>';
    $('cam').onclick = function () { prendre(d, true); };
    $('gal').onclick = function () { prendre(d, false); };
    afficherAttente(d);
    var ici = location.hash;
    A.photos(d.reference).then(function (l) {
      if (location.hash !== ici || !$('photos')) return;
      $('titre-photos').textContent = l.length + ' photo' + (l.length > 1 ? 's' : '') + (A.demo() ? ' (démo, sur ce téléphone)' : ' sur le Drive');
      $('photos').innerHTML = l.length ? '<div class="galerie">' + l.map(function (p) {
        return '<button class="vignette" data-id="' + esc(p.id) + '"><span class="img"></span><span class="leg">' + esc(p.auteur) + ' · ' + esc(dateFr(p.date)) + '</span></button>';
      }).join('') + '</div>' : '<p class="petit">Pas encore de photo pour ce dossier.</p>';
      [].forEach.call(document.querySelectorAll('#photos .vignette'), function (b) {
        var p = l.filter(function (x) { return x.id === b.getAttribute('data-id'); })[0];
        A.image(p.id, true).then(function (u) { b.querySelector('.img').innerHTML = '<img src="' + u + '" alt="">'; }).catch(function () {});
        b.onclick = function () { voir(p, d); };
      });
    }).catch(function (e) {
      if (!$('photos')) return;
      $('photos').innerHTML = '<p class="petit">Photos du Drive indisponibles (' + esc(e.message) + '). Tu peux quand même en prendre : elles partiront plus tard.</p>';
    });
  }

  function afficherAttente(d) {
    A.enAttente(d.reference).then(function (l) {
      var z = $('attente'); if (!z) return;
      z.innerHTML = l.length ? '<h2>' + l.length + ' en attente d\'envoi</h2><div class="galerie">' + l.map(function (x) {
        var u = URL.createObjectURL(x.blob); urlsLocales.push(u);
        return '<div class="vignette attente"><span class="img"><img src="' + u + '" alt=""></span><span class="leg">En attente…</span></div>';
      }).join('') + '</div>' : '';
    }).catch(function () {});
  }

  /* ---------- prise de photo ---------- */
  var inCam = $('in-cam'), inGal = $('in-gal'), cible = null;
  function prendre(d, camera) {
    cible = { ref: d.reference, cle: d.cle, commentaire: ($('com') || {}).value || '' };
    var i = camera ? inCam : inGal; i.value = ''; i.click();
  }
  function recu(ev) {
    var fs = [].slice.call(ev.target.files || []), infos = cible; cible = null;
    if (!fs.length || !infos) return;
    toast('Préparation…');
    fs.reduce(function (p, f) { return p.then(function () { return A.mettreEnFile(f, infos); }); }, Promise.resolve())
      .then(function () {
        toast(fs.length > 1 ? fs.length + ' photos prêtes, envoi…' : 'Photo prête, envoi…');
        route(); A.envoyer();
      }).catch(function (e) { toast('Erreur : ' + e.message); });
  }
  inCam.onchange = recu; inGal.onchange = recu;

  A.surChangement(function (info) {
    if (info.erreur && info.erreur.code === 'code') { A.deconnecter(); D = null; ecranCode('Le code atelier a changé, retape-le.'); return; }
    if (info.fin && info.n) { toast(info.n > 1 ? info.n + ' photos envoyées' : 'Photo envoyée'); if (/^#\/dossier\//.test(location.hash)) route(); }
    majEnvoi();
  });
  function majEnvoi() {
    A.enAttente().then(function (l) {
      var e = $('envoi'); if (!e) return;
      e.hidden = !l.length; e.textContent = l.length + ' à envoyer';
    }).catch(function () {});
  }

  /* ---------- visionneuse ---------- */
  function voir(p, d) {
    var v = $('visio');
    v.innerHTML = '<div class="visio-haut"><button id="v-x" aria-label="Fermer">✕</button></div><div class="visio-img" id="v-img"><p>Chargement…</p></div>' +
      '<div class="visio-bas"><b>' + esc(p.commentaire || (d ? d.reference : '')) + '</b><span>' + esc(p.auteur ? p.auteur + ' · ' : '') + (p.date ? esc(dateFr(p.date)) : '') + '</span>' +
      (d && p.auteur && p.auteur === A.session().prenom ? '<div class="actions"><button class="bouton danger" id="v-suppr">Supprimer ma photo</button></div>' : '') + '</div>';
    v.hidden = false;
    A.image(p.id, false).then(function (u) { if (!v.hidden && $('v-img')) $('v-img').innerHTML = '<img src="' + u + '" alt="">'; })
      .catch(function (e) { if ($('v-img')) $('v-img').innerHTML = '<p>' + esc(e.message) + '</p>'; });
    $('v-x').onclick = function () { v.hidden = true; v.innerHTML = ''; };
    if ($('v-suppr')) $('v-suppr').onclick = function () {
      if (!confirm('Supprimer cette photo ? (elle part dans la corbeille du Drive)')) return;
      A.supprimer(p.id).then(function () { v.hidden = true; v.innerHTML = ''; toast('Photo supprimée'); route(); })
        .catch(function (e) { toast('Erreur : ' + e.message); });
    };
  }

  /* ---------- message ---------- */
  var tt;
  function toast(t) { var el = $('toast'); el.textContent = t; el.hidden = false; clearTimeout(tt); tt = setTimeout(function () { el.hidden = true; }, 2800); }

  /* ---------- navigation ---------- */
  function route() {
    var s = A.session();
    if (!s.jeton) return ecranCode();
    if (!D) return recharger(false);
    if (!s.prenom || D.operateurs.indexOf(s.prenom) < 0) return ecranPrenom();
    var h = location.hash.replace(/^#/, ''), m;
    window.scrollTo(0, 0);
    if ((m = h.match(/^\/fiche\/(.+)$/))) return ecranFiche(decodeURIComponent(m[1]));
    if (h === '/fiches') return ecranFiches();
    if (h === '/dossiers') return ecranDossiers();
    if ((m = h.match(/^\/dossier\/(.+)$/))) return ecranDossier(decodeURIComponent(m[1]));
    return ecranAccueil();
  }
  function recharger(msg) {
    if (!D) app.innerHTML = '<p class="petit centre" style="padding:40px">Chargement…</p>';
    A.charger().then(function (d) { D = d; if (msg) toast(d.horsLigne ? 'Hors ligne : rien de nouveau' : 'À jour'); route(); A.envoyer(); })
      .catch(function (e) {
        if (e.code === 'code') { A.deconnecter(); return ecranCode('Code atelier refusé.'); }
        app.innerHTML = '<main class="connexion"><p class="erreur">Impossible de charger : ' + esc(e.message) + '</p><button class="bouton" id="re">Réessayer</button></main>';
        $('re').onclick = function () { recharger(false); };
      });
  }
  window.addEventListener('hashchange', route);
  if (filtre && !location.hash) history.replaceState(null, '', location.pathname + location.search + '#/dossiers');
  route();
})();
