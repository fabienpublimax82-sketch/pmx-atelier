/* =====================================================================
   pmx-atelier · app.js — écrans de l'appli (navigation par #)
     #/                accueil
     #/fiches          liste des fiches de process
     #/fiche/CODE      une fiche, étape par étape
     #/dossiers        choix du dossier
     #/dossier/NUMERO  photos du dossier
   Entrée depuis le hub : ?dossier=N (devient le dossier en cours).
   ===================================================================== */
(function () {
  'use strict';

  var F = window.PMX_FICHES, DOS = window.PMX_DOSSIERS, P = window.PMX_PHOTOS;
  var CLE_DOSSIER = 'pmx-atelier-dossier';
  var app = document.getElementById('app');
  var urls = [];          // object URLs à libérer à chaque écran
  var enAttente = null;   // infos de la prochaine photo { dossier, fiche, etape, legende }
  var presel = null;      // étape à présélectionner sur l'écran dossier ('CODE|n')

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function fiche(code) { return F.filter(function (f) { return f.code === code; })[0] || null; }
  function dossierInfo(n) { return DOS.filter(function (d) { return d.numero === n; })[0] || null; }
  function dossierEnCours() { try { return localStorage.getItem(CLE_DOSSIER) || ''; } catch (e) { return ''; } }
  function choisirDossier(n) { try { localStorage.setItem(CLE_DOSSIER, n); } catch (e) {} }
  function normaliser(n) { return String(n || '').trim().toUpperCase().replace(/\s+/g, ''); }
  function dateFr(iso) {
    var d = new Date(iso);
    return d.toLocaleDateString('fr-FR') + ' ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  }
  var ICO_CAM = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M9 3 7.2 5H4a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-3.2L15 3H9zm3 5a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"/></svg>';
  var STATUTS = { 'valide': ['ok', 'Validée'], 'a-valider': ['att', 'À valider'], 'brouillon': ['gris', 'Brouillon'] };
  function pastille(f) { var s = STATUTS[f.statut] || STATUTS.brouillon; return '<span class="pill ' + s[0] + '">' + s[1] + '</span>'; }

  function barre(retour, titre) {
    return '<header class="barre">' +
      (retour ? '<a class="retour" href="' + retour + '" aria-label="Retour">‹</a>' : '<img class="logo" src="img/logo-blanc.png" alt="Publimax">') +
      '<span class="titre-barre">' + esc(titre || 'Atelier') + '</span><span class="demo">démo</span></header>';
  }

  function bandeauDossier() {
    var n = dossierEnCours();
    if (!n) return '<a class="bandeau vide" href="#/dossiers">Aucun dossier en cours · <b>choisir</b></a>';
    var d = dossierInfo(n);
    return '<a class="bandeau" href="#/dossier/' + encodeURIComponent(n) + '">Dossier en cours <b>' + esc(n) + '</b>' +
      (d ? ' · ' + esc(d.client) : '') + '<span>changer ›</span></a>';
  }

  function liberer() { urls.forEach(function (u) { URL.revokeObjectURL(u); }); urls = []; }

  /* ---------- accueil ---------- */
  function ecranAccueil() {
    app.innerHTML = barre(null, 'Atelier') + '<main class="page">' + bandeauDossier() +
      '<div class="grandes">' +
      '<a class="grande" href="#/fiches"><b>Fiches de process</b><span>Comment on fabrique : étapes, réglages, contrôles</span></a>' +
      '<a class="grande" href="' + (dossierEnCours() ? '#/dossier/' + encodeURIComponent(dossierEnCours()) : '#/dossiers') + '">' +
      ICO_CAM + '<b>Photos dossier</b><span>Ce que tu as produit, rangé par n° de dossier</span></a>' +
      '</div>' +
      '<p class="petit">Démo interne. Les photos restent sur ce téléphone, rien n\'est envoyé. ' +
      '<button class="lien" id="effacer">Effacer les photos de démo</button></p>' +
      '<p class="petit"><a href="https://fabienpublimax82-sketch.github.io/pmx-hub/">‹ Retour au hub</a></p></main>';
    document.getElementById('effacer').onclick = function () {
      if (confirm('Effacer toutes les photos de cette appli sur ce téléphone ?')) P.toutEffacer().then(function () { toast('Photos effacées'); });
    };
  }

  /* ---------- liste des fiches ---------- */
  function ecranFiches() {
    var familles = {};
    F.forEach(function (f) { (familles[f.famille] = familles[f.famille] || []).push(f); });
    app.innerHTML = barre('#/', 'Fiches de process') + '<main class="page">' +
      '<input class="recherche" id="q" type="search" placeholder="Chercher une fiche (drapeau, lettres…)">' +
      '<div id="liste">' + Object.keys(familles).sort().map(function (fam) {
        return '<h2>' + esc(fam) + '</h2>' + familles[fam].map(function (f) {
          return '<a class="carte-fiche" data-txt="' + esc((f.titre + ' ' + f.code + ' ' + f.famille + ' ' + f.resume).toLowerCase()) + '" href="#/fiche/' + esc(f.code) + '">' +
            '<span class="code">' + esc(f.code) + ' · ' + esc(f.version) + '</span>' + pastille(f) +
            '<b>' + esc(f.titre) + '</b><span class="resume">' + esc(f.resume) + '</span></a>';
        }).join('');
      }).join('') + '</div></main>';
    document.getElementById('q').oninput = function () {
      var q = this.value.trim().toLowerCase();
      [].forEach.call(document.querySelectorAll('.carte-fiche'), function (c) { c.hidden = q && c.getAttribute('data-txt').indexOf(q) < 0; });
    };
  }

  /* ---------- une fiche ---------- */
  function ecranFiche(code) {
    var f = fiche(code);
    if (!f) { app.innerHTML = barre('#/fiches', 'Fiche') + '<main class="page"><p>Fiche introuvable.</p></main>'; return; }
    var n = dossierEnCours();
    app.innerHTML = barre('#/fiches', f.code) + '<main class="page fiche">' +
      '<div class="entete-fiche"><span class="code">' + esc(f.code) + ' · ' + esc(f.version) + ' du ' + esc(f.date) + '</span>' + pastille(f) +
      '<h1>' + esc(f.titre) + '</h1><p>' + esc(f.resume) + '</p>' +
      '<dl><dt>Famille</dt><dd>' + esc(f.famille) + '</dd><dt>Temps type</dt><dd>' + esc(f.tempsType) + '</dd>' +
      '<dt>Rédigé par</dt><dd>' + esc(f.redige) + '</dd><dt>Validé par</dt><dd>' + esc(f.valide || '—') + '</dd></dl>' +
      (f.a4 ? '<a class="bouton secondaire" href="' + esc(f.a4) + '" target="_blank" rel="noopener">Version A4 à imprimer</a>' : '') + '</div>' +
      '<div class="crit"><h3>⚠ À lire avant de commencer</h3><ul>' + f.critiques.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ul></div>' +
      '<div class="ouinon"><p><b class="ok">✔ Oui</b> ' + esc(f.oui) + '</p><p><b class="ko">✘ Non</b> ' + esc(f.non) + '</p></div>' +
      '<h2>Matières et outillage</h2><div class="tableau"><table><tr><th>Élément</th><th>Matière / outil</th><th>Réglage</th><th>Remarque</th></tr>' +
      f.matieres.map(function (m) { return '<tr><td><b>' + esc(m.element) + '</b></td><td>' + esc(m.matiere) + '</td><td>' + esc(m.reglage) + '</td><td>' + esc(m.remarque) + '</td></tr>'; }).join('') +
      '</table></div>' +
      '<h2>Sécurité</h2><p>' + f.epi.map(function (e) { return '<span class="tag">' + esc(e) + '</span>'; }).join('') + '</p>' +
      '<h2>Étapes</h2>' + (n ? '<p class="petit">Les photos iront dans le dossier <b>' + esc(n) + '</b>. <a href="#/dossiers">Changer</a></p>' : '<p class="petit">Choisis un dossier pour prendre les photos. <a href="#/dossiers">Choisir</a></p>') +
      f.etapes.map(function (e, i) {
        return '<section class="etape"><div class="num">' + e.n + '</div><div class="corps">' +
          '<h3>' + esc(e.poste) + (e.sous ? ' <small>' + esc(e.sous) + '</small>' : '') + '</h3>' +
          '<ul>' + e.ops.map(function (o) { return '<li>' + esc(o) + '</li>'; }).join('') + '</ul>' +
          '<p class="reg"><b>Réglages :</b> ' + esc(e.reglages) + '</p>' +
          '<p class="ctl"><b>Contrôle :</b> ' + esc(e.controle) + '</p>' +
          '<div class="pied-etape"><div class="ref">' + ICO_CAM + '<span>Photo de réf.<br>' + esc(e.ref) + '</span></div>' +
          (e.photo ? '<button class="bouton photo" data-etape="' + i + '">' + ICO_CAM + ' ' + esc(e.photo) + '</button>' : '<span class="petit">Pas de photo dossier</span>') +
          '</div></div></section>';
      }).join('') +
      (f.defauts.length ? '<h2>Défauts fréquents</h2><div class="tableau"><table><tr><th>Défaut</th><th>Cause</th><th>Remède</th></tr>' +
        f.defauts.map(function (d) { return '<tr><td class="ko">' + esc(d.defaut) + '</td><td>' + esc(d.cause) + '</td><td>' + esc(d.remede) + '</td></tr>'; }).join('') + '</table></div>' : '') +
      '<h2>Contrôle final</h2><ul class="coches">' + f.controleFinal.map(function (c) { return '<li><label><input type="checkbox"> ' + esc(c) + '</label></li>'; }).join('') + '</ul>' +
      '<h2>Historique</h2><ul class="petit">' + f.historique.map(function (h) { return '<li><b>' + esc(h.v) + '</b> · ' + esc(h.date) + ' · ' + esc(h.texte) + '</li>'; }).join('') + '</ul>' +
      '</main>';
    [].forEach.call(document.querySelectorAll('button.photo'), function (b) {
      b.onclick = function () {
        var e = f.etapes[+b.getAttribute('data-etape')];
        var infos = { fiche: f.code, etape: e.n, legende: e.photo };
        if (!dossierEnCours()) { enAttente = infos; location.hash = '#/dossiers'; toast('Choisis d\'abord le dossier'); return; }
        infos.dossier = dossierEnCours();
        prendre(infos, true);
      };
    });
  }

  /* ---------- choix du dossier ---------- */
  function ecranDossiers() {
    P.compter().catch(function () { return {}; }).then(function (c) {
      app.innerHTML = barre('#/', 'Choisir le dossier') + '<main class="page">' +
        (enAttente ? '<p class="info">Choisis le dossier pour la photo « ' + esc(enAttente.legende) + ' ».</p>' : '') +
        '<form class="saisie" id="f"><input id="num" inputmode="text" placeholder="N° de dossier (ex. 26-0170)" autocomplete="off"><button class="bouton">OK</button></form>' +
        '<h2>Dossiers en fabrication</h2>' +
        DOS.map(function (d) {
          return '<a class="carte-dossier' + (d.numero === dossierEnCours() ? ' actif' : '') + '" href="#" data-n="' + esc(d.numero) + '"><b>' + esc(d.numero) + '</b>' +
            '<span>' + esc(d.client) + ' · ' + esc(d.objet) + '</span>' + (c[d.numero] ? '<em>' + c[d.numero] + ' photo' + (c[d.numero] > 1 ? 's' : '') + '</em>' : '') + '</a>';
        }).join('') +
        Object.keys(c).filter(function (n) { return !dossierInfo(n); }).map(function (n) {
          return '<a class="carte-dossier" href="#" data-n="' + esc(n) + '"><b>' + esc(n) + '</b><span>Saisi à la main</span><em>' + c[n] + ' photo(s)</em></a>';
        }).join('') + '</main>';
      function aller(n) {
        n = normaliser(n); if (!n) return;
        choisirDossier(n);
        // Venu d'une fiche : on ouvre le dossier avec l'étape déjà choisie, il reste à appuyer sur « Prendre une photo ».
        if (enAttente) { presel = enAttente.fiche + '|' + enAttente.etape; enAttente = null; }
        location.hash = '#/dossier/' + encodeURIComponent(n);
      }
      document.getElementById('f').onsubmit = function (ev) { ev.preventDefault(); aller(document.getElementById('num').value); };
      [].forEach.call(document.querySelectorAll('.carte-dossier'), function (a) {
        a.onclick = function (ev) { ev.preventDefault(); aller(a.getAttribute('data-n')); };
      });
    });
  }

  /* ---------- photos d'un dossier ---------- */
  function ecranDossier(n) {
    choisirDossier(n);
    var d = dossierInfo(n), fLiee = d && d.fiche ? fiche(d.fiche) : null;
    P.duDossier(n).catch(function (e) { toast('Stockage indisponible : ' + e.message); return []; }).then(function (photos) {
      liberer();
      // Étape présélectionnée : celle demandée depuis une fiche, sinon la 1re de la fiche liée.
      var choix = presel || (fLiee ? fLiee.code + '|' + fLiee.etapes.filter(function (e) { return e.photo; })[0].n : '');
      presel = null;
      var opts = '<option value="">Photo libre (remarque, défaut…)</option>' + F.map(function (f) {
        return '<optgroup label="' + esc(f.titre) + '">' + f.etapes.filter(function (e) { return e.photo; }).map(function (e) {
          var v = f.code + '|' + e.n;
          return '<option value="' + esc(v) + '"' + (v === choix ? ' selected' : '') + '>' + e.n + ' · ' + esc(e.photo) + '</option>';
        }).join('') + '</optgroup>';
      }).join('');
      var groupes = {}, ordre = [];
      photos.forEach(function (p) {
        var f = p.fiche ? fiche(p.fiche) : null;
        var k = p.fiche ? (f ? f.titre : p.fiche) + ' · étape ' + p.etape : 'Photos libres';
        if (!groupes[k]) { groupes[k] = []; ordre.push(k); }
        groupes[k].push(p);
      });
      ordre.sort();
      app.innerHTML = barre('#/', 'Dossier ' + n) + '<main class="page">' +
        '<div class="entete-dossier"><b>' + esc(n) + '</b><span>' + (d ? esc(d.client) + ' · ' + esc(d.objet) : 'Dossier saisi à la main') + '</span>' +
        (fLiee ? '<a href="#/fiche/' + esc(fLiee.code) + '">Fiche : ' + esc(fLiee.titre) + ' ›</a>' : '') +
        '<a class="petit" href="#/dossiers">Changer de dossier</a></div>' +
        '<label class="champ">Étape photographiée<select id="etape">' + opts + '</select></label>' +
        '<input class="champ" id="leg" placeholder="Commentaire (facultatif)">' +
        '<div class="actions"><button class="bouton grand" id="cam">' + ICO_CAM + ' Prendre une photo</button>' +
        '<button class="bouton secondaire" id="gal">Depuis la galerie</button></div>' +
        '<h2>' + photos.length + ' photo' + (photos.length > 1 ? 's' : '') + '</h2>' +
        (photos.length ? '' : '<p class="petit">Aucune photo pour ce dossier sur ce téléphone.</p>') +
        ordre.map(function (k) {
          return '<h3 class="groupe">' + esc(k) + '</h3><div class="galerie">' + groupes[k].map(function (p) {
            var u = URL.createObjectURL(p.blob); urls.push(u);
            return '<button class="vignette" data-id="' + esc(p.id) + '"><img src="' + u + '" alt=""><span>' + esc(p.legende || 'Photo') + '</span></button>';
          }).join('') + '</div>';
        }).join('') + '</main>';
      function infos() {
        var v = document.getElementById('etape').value.split('|'), leg = document.getElementById('leg').value.trim();
        var f = v[0] ? fiche(v[0]) : null, e = f ? f.etapes.filter(function (x) { return String(x.n) === v[1]; })[0] : null;
        return { dossier: n, fiche: f ? f.code : null, etape: e ? e.n : null, legende: leg || (e ? e.photo : 'Photo libre') };
      }
      document.getElementById('cam').onclick = function () { prendre(infos(), true); };
      document.getElementById('gal').onclick = function () { prendre(infos(), false); };
      [].forEach.call(document.querySelectorAll('.vignette'), function (b) {
        b.onclick = function () { voir(photos.filter(function (p) { return p.id === b.getAttribute('data-id'); })[0], n); };
      });
    });
  }

  /* ---------- prise de photo ---------- */
  var inCam = document.getElementById('in-cam'), inGal = document.getElementById('in-gal');
  function prendre(infos, camera) {
    enAttente = infos;
    var i = camera ? inCam : inGal; i.value = ''; i.click();
  }
  function recu(ev) {
    var fichiers = [].slice.call(ev.target.files || []), infos = enAttente; enAttente = null;
    if (!fichiers.length || !infos) return;
    toast('Enregistrement…');
    fichiers.reduce(function (pr, f) { return pr.then(function () { return P.ajouter(f, infos); }); }, Promise.resolve())
      .then(function () {
        toast(fichiers.length > 1 ? fichiers.length + ' photos ajoutées au ' + infos.dossier : 'Photo ajoutée au dossier ' + infos.dossier);
        if (location.hash.indexOf('#/dossier/') === 0) route();
      })
      .catch(function (e) { toast('Erreur : ' + e.message); });
  }
  inCam.onchange = recu; inGal.onchange = recu;

  /* ---------- visionneuse ---------- */
  function voir(p, n) {
    if (!p) return;
    var f = p.fiche ? fiche(p.fiche) : null, u = URL.createObjectURL(p.blob);
    var v = document.getElementById('visio');
    v.innerHTML = '<div class="visio-haut"><button id="v-fermer" aria-label="Fermer">✕</button></div>' +
      '<img src="' + u + '" alt="">' +
      '<div class="visio-bas"><b>' + esc(p.legende || 'Photo') + '</b><span>' + esc(n) + (f ? ' · ' + esc(f.titre) + ' · étape ' + p.etape : '') + ' · ' + dateFr(p.date) + '</span>' +
      '<div class="actions"><a class="bouton secondaire" download="' + esc(n + '_' + (p.etape || 'libre') + '_' + p.id) + '.jpg" href="' + u + '">Télécharger</a>' +
      '<button class="bouton danger" id="v-suppr">Supprimer</button></div></div>';
    v.hidden = false;
    function fermer() { v.hidden = true; v.innerHTML = ''; URL.revokeObjectURL(u); }
    document.getElementById('v-fermer').onclick = fermer;
    document.getElementById('v-suppr').onclick = function () {
      if (!confirm('Supprimer cette photo ?')) return;
      P.supprimer(p.id).then(function () { fermer(); route(); toast('Photo supprimée'); });
    };
  }

  /* ---------- petit message ---------- */
  var tt;
  function toast(t) {
    var el = document.getElementById('toast'); el.textContent = t; el.hidden = false;
    clearTimeout(tt); tt = setTimeout(function () { el.hidden = true; }, 2600);
  }

  /* ---------- navigation ---------- */
  function route() {
    var h = decodeURIComponent(location.hash.replace(/^#/, '')), m;
    window.scrollTo(0, 0);
    if ((m = h.match(/^\/fiche\/(.+)$/))) return ecranFiche(m[1]);
    if (h === '/fiches') return ecranFiches();
    if (h === '/dossiers') return ecranDossiers();
    if ((m = h.match(/^\/dossier\/(.+)$/))) return ecranDossier(normaliser(m[1]));
    return ecranAccueil();
  }
  window.addEventListener('hashchange', route);

  // Entrée depuis le hub : ?dossier=N
  var q = new URLSearchParams(location.search).get('dossier');
  if (q) {
    choisirDossier(normaliser(q));
    history.replaceState(null, '', location.pathname + (location.hash || '#/dossier/' + encodeURIComponent(normaliser(q))));
  }
  route();
})();
