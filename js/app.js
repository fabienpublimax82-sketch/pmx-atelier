/* =====================================================================
   pmx-atelier · app.js — écrans (même ergonomie que le Pilote des poseurs)
     accès : écran photo + code atelier, puis prénom
     #/ ou #/dossiers  dossiers en cours (Suivi_Production, lecture seule)
     #/dossier/CLE     fiche dossier : livraison, postes, photos
     #/fiches          bibliothèque des fiches de process
     #/fiche/CODE      une fiche
     #/moi             réglages (prénom, actualiser, déconnexion)
   Fiches et photos sont deux fonctions séparées.
   Bouton photo flottant : un appui = photo dans le dossier ouvert
   (sur la liste : dans le dernier dossier ouvert).
   Entrée depuis le hub : ?dossier=N (pré-remplit la recherche).
   ===================================================================== */
(function () {
  'use strict';

  var A = window.PMX_API, app = document.getElementById('app');
  var D = null;
  var filtre = new URLSearchParams(location.search).get('dossier') || '';
  var choixListe = 'tous';
  var urlsLocales = [];
  var CLE_DERNIER = 'pmx-atelier-dernier', CLE_POSTE = 'pmx-atelier-poste';
  var ORDRE_POSTES = ['Meca', 'Chassis', 'Bender', 'Peinture', 'Montage', 'Calepinage', 'Plan de Pose'];
  var ICO_CAM = '<svg class="i" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M9 3 7.2 5H4a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-3.2L15 3H9zm3 5a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"/></svg>';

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
  function dateDe(s) { var m = String(s).match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/); return m ? new Date(+m[3], +m[2] - 1, +m[1]) : null; }
  function jours(s) {   // jours restants avant livraison (négatif = retard)
    var d = dateDe(s); if (!d) return null;
    var a = new Date(); a.setHours(0, 0, 0, 0);
    return Math.round((d - a) / 864e5);
  }
  function urgence(s) { var j = jours(s); return j == null ? 'ok' : j < 0 ? 'res' : j <= 3 ? 'np' : 'ok'; }
  function texteJours(s) {
    var j = jours(s); if (j == null) return '';
    return j < 0 ? 'Retard ' + (-j) + ' j' : j === 0 ? 'Aujourd\'hui' : 'J-' + j;
  }
  function fait(p) { return /^fait/i.test(String(p.statut).trim()); }
  function decoupeRef(ref) { var m = String(ref).match(/^(\d{5,})\s*(.*)$/); return m ? { num: m[1], nom: m[2] } : { num: '', nom: ref }; }
  function refHtml(ref) { var r = decoupeRef(ref); return (r.num ? '<span class="num">' + esc(r.num) + '</span> ' : '') + esc(r.nom); }
  function liberer() { urlsLocales.forEach(function (u) { URL.revokeObjectURL(u); }); urlsLocales = []; }
  function dossierDe(cle) { return D.dossiers.filter(function (x) { return x.cle === cle; })[0]; }
  function monPoste() { try { return localStorage.getItem(CLE_POSTE) || ''; } catch (e) { return ''; } }
  function nomPoste(p) { return ({ Meca: 'Méca', Chassis: 'Châssis' })[p] || p; }
  function listePostes() {   // postes présents dans le Suivi, dans l'ordre de l'atelier
    var vus = {}; D.dossiers.forEach(function (d) { d.postes.forEach(function (p) { vus[p.fiche] = 1; }); });
    return Object.keys(vus).sort(function (a, b) {
      var i = ORDRE_POSTES.indexOf(a), j = ORDRE_POSTES.indexOf(b);
      return (i < 0 ? 99 : i) - (j < 0 ? 99 : j) || a.localeCompare(b);
    });
  }
  function posteDe(d, nom) { return d.postes.filter(function (p) { return p.fiche === nom; })[0]; }
  function dernier() { try { return localStorage.getItem(CLE_DERNIER) || ''; } catch (e) { return ''; } }

  /* ---------- écran d'accès (photo + carte blanche, comme le Pilote) ---------- */
  function gate(contenu, splash) {
    app.innerHTML = '<div id="gate"' + (splash ? ' class="splash"' : '') + '><div class="gbg"></div>' +
      '<div id="gsplash"><img src="img/logo-blanc.png" alt="Publimax"><div class="gbar"><i></i></div><div class="gtag">Bonne prod,<br><b>l\'atelier !</b></div></div>' +
      '<div class="gate-box"><img class="glogo" src="img/logo.png" alt="Publimax">' + contenu + '</div></div>';
    if (splash) {
      try { sessionStorage.setItem('pmx-atelier-splash', '1'); } catch (e) {}
      setTimeout(function () { var g = $('gate'); if (g) g.classList.add('sout'); }, 1300);
      setTimeout(function () { var g = $('gate'); if (g) g.classList.remove('splash', 'sout'); }, 1800);
    }
  }

  function ecranCode(msg) {
    var splash = false; try { splash = !sessionStorage.getItem('pmx-atelier-splash'); } catch (e) {}
    gate('<h2>Bonne prod, l\'atelier !</h2><p class="gsub">Photos des dossiers et fiches de process</p>' +
      '<form class="gcard" id="f">' + (A.demo() ? '<div class="gdemo">Mode démo : le code est <b>' + esc(window.PMX_SIMU.CODE) + '</b></div>' : '') +
      '<label class="t" for="code">Code d\'accès</label>' +
      '<input class="code" id="code" type="text" inputmode="text" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="go">' +
      '<label class="gshow"><input type="checkbox" id="voir"> Afficher le code</label>' +
      '<button class="btn big" id="go">Se connecter ›</button><p class="gmsg" id="msg">' + esc(msg || '') + '</p></form>', splash);
    $('voir').onchange = function () { $('code').classList.toggle('vis', this.checked); };
    $('f').onsubmit = function (e) {
      e.preventDefault();
      var c = $('code').value.trim();
      if (!c) { $('msg').textContent = 'Saisis le code d\'accès.'; return; }
      $('go').disabled = true; $('go').textContent = 'Vérification…';
      A.connecter(c).then(function (d) { D = d; ecranPrenom(); })
        .catch(function (err) { ecranCode(/fetch|network/i.test(err.message) ? 'Pas de réseau.' : err.message); });
    };
  }

  function ecranPrenom() {
    gate('<h2>Qui es-tu ?</h2><p class="gsub">Ton prénom signe tes photos.</p><div class="gcard"><div class="prenoms">' +
      D.operateurs.map(function (p) { return '<button data-p="' + esc(p) + '">' + esc(p) + '</button>'; }).join('') + '</div></div>');
    [].forEach.call(document.querySelectorAll('.prenoms button'), function (b) {
      b.onclick = function () {
        A.majSession({ prenom: b.getAttribute('data-p') });
        if (location.hash !== '#/dossiers') location.hash = '#/dossiers'; else route();
        A.envoyer();
      };
    });
  }

  /* ---------- cadre commun : en-tête, onglets, bouton photo ---------- */
  function cadre(onglet, haut, corps, fab) {
    var s = A.session();
    app.innerHTML = '<div class="wrap">' +
      '<header class="head"><div class="logos"><img src="img/logo.png" alt="Publimax"><h1>Atelier</h1></div>' +
      '<div class="sync"><span class="dot" id="dot"></span><span id="etat">…</span>' +
      '<a class="qui" href="#/moi"><b>' + esc(s.prenom) + '</b> ▾</a></div></header>' +
      (A.demo() ? '<div class="demo-bar">Mode démo : dossiers fictifs, photos gardées sur ce téléphone</div>' : '') +
      (D.horsLigne ? '<div class="demo-bar">Hors réseau : données du ' + esc(dateFr(D.horsLigne)) + '</div>' : '') +
      '<div class="top"><nav class="tabs"><a class="tab' + (onglet === 'dossiers' ? ' on' : '') + '" href="#/dossiers">' + ICO_CAM + ' Dossiers</a>' +
      '<a class="tab' + (onglet === 'fiches' ? ' on' : '') + '" href="#/fiches">Fiches de process</a></nav>' + (haut || '') + '</div>' +
      corps + '</div>' + (fab || '');
    majEnvoi();
  }

  function boutonsPhoto(d, etiquette) {
    return '<button class="btn sec gal" id="gal">Galerie</button>' +
      '<button class="fab" id="fab" aria-label="Prendre une photo">' + ICO_CAM + (etiquette ? '<span class="lbl">' + esc(etiquette) + '</span>' : '') + '</button>';
  }
  function brancherPhoto(d) {
    if ($('fab')) $('fab').onclick = function () { prendre(d, true); };
    if ($('gal')) $('gal').onclick = function () { prendre(d, false); };
  }

  /* ---------- dossiers ---------- */
  function ecranDossiers() {
    var l = D.dossiers.slice().sort(function (a, b) { return (jours(a.livraison) == null ? 1e4 : jours(a.livraison)) - (jours(b.livraison) == null ? 1e4 : jours(b.livraison)); });
    var der = dossierDe(dernier()), postes = listePostes(), mp = monPoste();
    if (mp && postes.indexOf(mp) < 0) mp = '';
    var aFaire = {}; postes.forEach(function (p) { aFaire[p] = D.dossiers.filter(function (d) { var x = posteDe(d, p); return x && !fait(x); }).length; });
    A.enAttente().catch(function () { return []; }).then(function (att) {
      var n = {}; att.forEach(function (x) { n[x.ref] = (n[x.ref] || 0) + 1; });
      cadre('dossiers',
        '<div class="postes-choix" id="pc"><button class="pc' + (mp ? '' : ' on') + '" data-p="">Tous les postes</button>' + postes.map(function (p) {
          return '<button class="pc' + (mp === p ? ' on' : '') + '" data-p="' + esc(p) + '">' + esc(nomPoste(p)) + '<small>' + aFaire[p] + '</small></button>';
        }).join('') + '</div>' +
        '<input class="search" id="q" type="search" placeholder="N° de dossier ou client" value="' + esc(filtre) + '">' +
        '<div class="chips">' + [['tous', 'Tous'], ['retard', 'En retard'], ['proche', '≤ 3 jours']].map(function (c) {
          return '<button class="chip' + (choixListe === c[0] ? ' on' : '') + '" data-c="' + c[0] + '">' + c[1] + '</button>';
        }).join('') + '</div>',
        '<div class="zone"><h2 id="titre-liste">Dossiers en cours</h2></div><div id="liste">' + l.map(function (d) {
          var f = d.postes.filter(fait).length, t = d.postes.length, u = urgence(d.livraison);
          var po = d.postes.map(function (p) { return p.fiche + '=' + (fait(p) ? 1 : 0); }).join('|');
          return '<a class="item ' + u + '" data-u="' + u + '" data-po="' + esc(po) + '" data-t="' + esc((d.reference + ' ' + d.client).toLowerCase()) + '" href="#/dossier/' + encodeURIComponent(d.cle) + '">' +
            '<span class="l1"><span class="ref">' + refHtml(d.reference) + '</span><span class="badge ' + (u === 'ok' ? 'ok' : u) + '">' + esc(texteJours(d.livraison) || '—') + '</span></span>' +
            '<span class="sub">' + esc(d.client) + (d.livraison ? ' · livraison ' + esc(d.livraison) : '') + '</span>' +
            '<span class="prog"><span class="bar"><i style="width:' + (t ? Math.round(100 * f / t) : 0) + '%"></i></span>' + f + '/' + t + ' postes</span>' +
            '<span class="mp"></span>' + (n[d.reference] ? '<span class="badge">' + n[d.reference] + ' photo(s) à envoyer</span>' : '') + '</a>';
        }).join('') + '</div><div class="vide" id="rien" hidden>Aucun dossier ne correspond.</div>',
        der ? boutonsPhoto(der, 'Photo · ' + (decoupeRef(der.reference).num || der.reference)) : '');
      if (der) brancherPhoto(der);
      function appliquer() {
        var q = $('q').value.trim().toLowerCase(), vus = 0; filtre = $('q').value;
        [].forEach.call(document.querySelectorAll('#liste .item'), function (c) {
          var u = c.getAttribute('data-u');
          var po = '|' + c.getAttribute('data-po') + '|';
          c.hidden = (q && c.getAttribute('data-t').indexOf(q) < 0) || (choixListe === 'retard' && u !== 'res') || (choixListe === 'proche' && u === 'ok') ||
            (mp && po.indexOf('|' + mp + '=0|') < 0);
          c.querySelector('.mp').textContent = mp && !c.hidden ? nomPoste(mp) + ' : à faire' : '';
          if (!c.hidden) vus++;
        });
        $('rien').hidden = vus > 0;
        $('rien').textContent = mp ? 'Rien à faire au poste ' + nomPoste(mp) + (q || choixListe !== 'tous' ? ' avec ce filtre.' : '.') : 'Aucun dossier ne correspond.';
        $('titre-liste').textContent = mp ? 'À faire · ' + nomPoste(mp) : 'Dossiers en cours';
      }
      $('q').oninput = appliquer;
      [].forEach.call(document.querySelectorAll('.pc'), function (b) {
        b.onclick = function () {
          mp = b.getAttribute('data-p');
          try { localStorage.setItem(CLE_POSTE, mp); } catch (e) {}
          [].forEach.call(document.querySelectorAll('.pc'), function (x) { x.classList.toggle('on', x === b); });
          appliquer();
        };
      });
      [].forEach.call(document.querySelectorAll('.chip'), function (b) {
        b.onclick = function () { choixListe = b.getAttribute('data-c'); [].forEach.call(document.querySelectorAll('.chip'), function (x) { x.classList.toggle('on', x === b); }); appliquer(); };
      });
      appliquer();
    });
  }

  function ecranDossier(cle) {
    var d = dossierDe(cle);
    if (!d) { cadre('dossiers', '', '<div class="vide">Ce dossier n\'est plus dans le Suivi (terminé ou archivé).<br><a href="#/dossiers">‹ Retour aux dossiers</a></div>'); return; }
    try { localStorage.setItem(CLE_DERNIER, cle); } catch (e) {}
    liberer();
    var f = d.postes.filter(fait).length, t = d.postes.length, u = urgence(d.livraison);
    cadre('dossiers', '<a class="btn sec small" href="#/dossiers" style="align-self:flex-start">‹ Dossiers</a>',
      '<section class="fd"><div class="ref">' + refHtml(d.reference) + '</div><div class="cli">' + esc(d.client) + '</div>' +
      (d.livraison ? '<div class="livr ' + u + '"><div><span>Livraison</span><br><b>' + esc(d.livraison) + '</b></div><div class="j">' + esc(texteJours(d.livraison)) + '</div></div>' : '') +
      '<div class="kpis"><div class="ok"><b>' + f + '/' + t + '</b><span>Postes faits</span></div>' +
      '<div class="ac"><b id="k-ph">…</b><span>Photos</span></div><div class="np"><b id="k-att">0</b><span>À envoyer</span></div></div>' +
      '<div class="prog"><span class="bar"><i style="width:' + (t ? Math.round(100 * f / t) : 0) + '%"></i></span>' + (t ? Math.round(100 * f / t) : 0) + ' %</div></section>' +
      '<div class="ray">Photos <span class="mute" style="text-transform:none;letter-spacing:0;font-weight:600">' + (A.demo() ? 'démo : sur ce téléphone' : 'sur le Drive') + '</span></div>' +
      '<div class="com"><input id="com" placeholder="Commentaire pour la prochaine photo (facultatif)" maxlength="300"></div>' +
      '<div id="attente"></div><div id="photos"><div class="vide">Chargement des photos…</div></div>' +
      '<div class="ray">Postes</div><div class="postes">' + d.postes.map(function (p) {
        return '<div class="poste' + (fait(p) ? ' fait' : '') + (p.fiche === monPoste() ? ' moi' : '') + '"><div><b>' + esc(nomPoste(p.fiche)) + '</b>' + (p.fiche === monPoste() ? ' <span class="tag" style="margin:0">mon poste</span>' : '') + (p.operateur ? '<small>' + esc(p.operateur) + '</small>' : '') + '</div>' +
          '<span class="badge ' + (fait(p) ? 'ok' : '') + '">' + (fait(p) ? 'Fait' : 'À faire') + '</span></div>';
      }).join('') + '</div>',
      boutonsPhoto(d, ''));
    brancherPhoto(d);
    afficherAttente(d);
    var ici = location.hash;
    A.photos(d.reference).then(function (l) {
      if (location.hash !== ici || !$('photos')) return;
      $('k-ph').textContent = l.length;
      $('photos').innerHTML = l.length ? '<div class="galerie">' + l.map(function (p) {
        return '<button class="ph" data-id="' + esc(p.id) + '"><span class="img"></span><span class="leg"><b>' + esc(p.auteur) + '</b> · ' + esc(dateFr(p.date)) + (p.commentaire ? ' · ' + esc(p.commentaire) : '') + '</span></button>';
      }).join('') + '</div>' : '<div class="vide">Pas encore de photo. Appuie sur le bouton ' + ICO_CAM + ' en bas.</div>';
      [].forEach.call(document.querySelectorAll('#photos .ph'), function (b) {
        var p = l.filter(function (x) { return x.id === b.getAttribute('data-id'); })[0];
        A.image(p.id, true).then(function (u) { b.querySelector('.img').innerHTML = '<img src="' + u + '" alt="">'; }).catch(function () {});
        b.onclick = function () { voir(p, d); };
      });
    }).catch(function (e) {
      if ($('k-ph')) $('k-ph').textContent = '?';
      if ($('photos')) $('photos').innerHTML = '<div class="vide">Photos indisponibles (' + esc(e.message) + '). Tu peux quand même en prendre : elles partiront plus tard.</div>';
    });
  }

  function afficherAttente(d) {
    A.enAttente(d.reference).then(function (l) {
      if ($('k-att')) $('k-att').textContent = l.length;
      var z = $('attente'); if (!z) return;
      z.innerHTML = l.length ? '<div class="galerie">' + l.map(function (x) {
        var u = URL.createObjectURL(x.blob); urlsLocales.push(u);
        return '<div class="ph pend"><span class="img"><img src="' + u + '" alt=""></span><span class="leg">En attente d\'envoi…</span></div>';
      }).join('') + '</div>' : '';
    }).catch(function () {});
  }

  /* ---------- fiches de process ---------- */
  var STATUTS = { 'validee': 'ok', 'a valider': '', 'brouillon': 'gris' };
  function pastille(s) {
    var k = String(s || 'Brouillon').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    return '<span class="badge ' + (k in STATUTS ? STATUTS[k] : 'gris') + '">' + esc(s || 'Brouillon') + '</span>';
  }
  function fiche(code) { return D.fiches.filter(function (f) { return f.code === code; })[0]; }

  function ecranFiches() {
    var fam = {};
    D.fiches.forEach(function (f) { (fam[f.famille] = fam[f.famille] || []).push(f); });
    cadre('fiches', '<input class="search" id="q" type="search" placeholder="Chercher une fiche">',
      (D.fiches.length ? '' : '<div class="vide">Aucune fiche pour l\'instant.</div>') +
      Object.keys(fam).sort().map(function (k) {
        return '<div class="zone"><h2>' + esc(k) + '</h2></div><div>' + fam[k].map(function (f) {
          return '<a class="fiche-item" data-t="' + esc((f.code + ' ' + f.titre + ' ' + f.famille + ' ' + f.resume).toLowerCase()) + '" href="#/fiche/' + encodeURIComponent(f.code) + '">' +
            '<span style="display:flex;justify-content:space-between;gap:8px"><b>' + esc(f.titre) + '</b>' + pastille(f.statut) + '</span>' +
            '<span class="code">' + esc(f.code) + (f.version ? ' · ' + esc(f.version) : '') + '</span><span class="mute">' + esc(f.resume) + '</span></a>';
        }).join('') + '</div>';
      }).join(''));
    $('q').oninput = function () {
      var q = this.value.trim().toLowerCase();
      [].forEach.call(document.querySelectorAll('.fiche-item'), function (c) { c.hidden = q && c.getAttribute('data-t').indexOf(q) < 0; });
    };
  }

  function liste(titre, l) {
    return l && l.length ? '<div class="ray">' + titre + '</div><div class="liste"><ul>' + l.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>' : '';
  }

  function ecranFiche(code) {
    var f = fiche(code);
    if (!f) { cadre('fiches', '', '<div class="vide">Fiche introuvable.</div>'); return; }
    cadre('fiches', '<a class="btn sec small" href="#/fiches" style="align-self:flex-start">‹ Fiches</a>',
      '<section class="fx"><span class="mono mute">' + esc(f.code) + (f.version ? ' · ' + esc(f.version) : '') + (f.date ? ' du ' + esc(f.date) : '') + '</span> ' + pastille(f.statut) +
      '<h1>' + esc(f.titre) + '</h1><p>' + esc(f.resume) + '</p>' +
      '<dl><dt>Famille</dt><dd>' + esc(f.famille) + '</dd>' + (f.tempsType ? '<dt>Temps type</dt><dd>' + esc(f.tempsType) + '</dd>' : '') +
      '<dt>Rédigé par</dt><dd>' + esc(f.redige || '—') + '</dd><dt>Validé par</dt><dd>' + esc(f.valide || '—') + '</dd></dl></section>' +
      (f.critiques.length ? '<div class="crit"><h3>⚠ À lire avant de commencer</h3><ul>' + f.critiques.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ul></div>' : '') +
      (f.oui || f.non ? '<div class="liste" style="border-top:1px solid var(--line)">' + (f.oui ? '<p style="margin:4px 0"><span class="ok-t">✔ Oui</span> ' + esc(f.oui) + '</p>' : '') + (f.non ? '<p style="margin:4px 0"><span class="ko-t">✘ Non</span> ' + esc(f.non) + '</p>' : '') + '</div>' : '') +
      liste('Matières et outillage', f.matieres) +
      (f.epi.length ? '<div class="ray">Sécurité</div><div class="liste">' + f.epi.map(function (e) { return '<span class="tag">' + esc(e) + '</span>'; }).join('') + '</div>' : '') +
      (f.etapes.length ? '<div class="zone"><h2>Étapes</h2></div>' : '') +
      f.etapes.map(function (e) {
        return '<section class="etape"><div class="n">' + esc(e.n) + '</div><div><h3>' + esc(e.poste) + '</h3>' +
          '<ul>' + e.ops.map(function (o) { return '<li>' + esc(o) + '</li>'; }).join('') + '</ul>' +
          (e.reglages ? '<p><b>Réglages :</b> ' + esc(e.reglages) + '</p>' : '') +
          (e.controle ? '<p class="ctl"><b>Contrôle :</b> ' + esc(e.controle) + '</p>' : '') +
          (e.ref ? '<button class="ref" data-id="' + esc(e.ref) + '"><span>Photo de référence…</span></button>' : '') + '</div></section>';
      }).join('') +
      liste('Défauts fréquents', f.defauts) + liste('Contrôle final', f.controleFinal) + liste('Historique', f.historique));
    [].forEach.call(document.querySelectorAll('button.ref'), function (b) {
      var id = b.getAttribute('data-id');
      A.image(id, true).then(function (u) { b.innerHTML = '<img src="' + u + '" alt="Photo de référence">'; })
        .catch(function () { b.innerHTML = '<span>Photo de référence indisponible</span>'; });
      b.onclick = function () { voir({ id: id, auteur: '', commentaire: 'Photo de référence' }, null); };
    });
  }

  /* ---------- réglages ---------- */
  function ecranMoi() {
    cadre('', '', '<section class="menu"><h2 style="margin:0;color:var(--acc-f)">' + esc(A.session().prenom) + '</h2>' +
      '<button class="btn big" id="actu">Actualiser les dossiers</button>' +
      '<button class="btn big sec" id="qui">Changer de prénom</button>' +
      (A.demo() ? '<button class="btn big sec" id="raz" style="color:var(--res)">Effacer les photos de démo</button>' : '') +
      '<button class="btn big sec" id="sortir" style="color:var(--res)">Se déconnecter</button>' +
      '<p class="mute">Pour l\'installer : Android (Chrome) menu ⋮ → « Installer l\'application » ; iPhone (Safari) Partager → « Sur l\'écran d\'accueil ».</p>' +
      '<p class="mute">Atelier ' + esc(window.PMX_CONFIG.VERSION) + (A.demo() ? ' · démo' : '') + ' · <a href="https://fabienpublimax82-sketch.github.io/pmx-hub/">Hub</a></p></section>');
    $('actu').onclick = function () { recharger(true); };
    $('qui').onclick = function () { A.majSession({ prenom: '' }); ecranPrenom(); };
    if ($('raz')) $('raz').onclick = function () {
      if (confirm('Effacer toutes les photos de démo de ce téléphone ?')) window.PMX_SIMU.toutEffacer().then(function () { toast('Photos de démo effacées'); });
    };
    $('sortir').onclick = function () {
      A.enAttente().catch(function () { return []; }).then(function (l) {
        if (l.length && !confirm(l.length + ' photo(s) pas encore envoyée(s). Elles partiront à la prochaine connexion. Se déconnecter ?')) return;
        A.deconnecter(); D = null; ecranCode();
      });
    };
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
        toast((fs.length > 1 ? fs.length + ' photos' : 'Photo') + ' · ' + (decoupeRef(infos.ref).num || infos.ref) + ' · envoi…');
        if (/^#\/dossier\//.test(location.hash)) route(); else majEnvoi();
        A.envoyer();
      }).catch(function (e) { toast('Erreur : ' + e.message); });
  }
  inCam.onchange = recu; inGal.onchange = recu;

  var envoiEnCours = false;
  A.surChangement(function (info) {
    if (info.erreur && info.erreur.code === 'code') { A.deconnecter(); D = null; ecranCode('Le code atelier a changé, retape-le.'); return; }
    envoiEnCours = !info.fin;
    if (info.fin && info.n) { toast(info.n > 1 ? info.n + ' photos envoyées' : 'Photo envoyée'); if (/^#\/dossier\//.test(location.hash)) route(); }
    majEnvoi();
  });
  function majEnvoi() {
    A.enAttente().catch(function () { return []; }).then(function (l) {
      var dot = $('dot'), t = $('etat'); if (!dot) return;
      dot.className = 'dot ' + (envoiEnCours ? 'busy' : !navigator.onLine ? 'off' : l.length ? 'busy' : 'on');
      t.textContent = !navigator.onLine ? (l.length ? 'Hors réseau · ' + l.length + ' à envoyer' : 'Hors réseau') :
        l.length ? l.length + ' photo(s) à envoyer…' : (A.demo() ? 'Tout est enregistré' : 'Tout est envoyé au bureau');
    });
  }
  window.addEventListener('online', majEnvoi); window.addEventListener('offline', majEnvoi);

  /* ---------- visionneuse ---------- */
  function voir(p, d) {
    var v = $('visio');
    v.innerHTML = '<div class="visio-haut"><button id="v-x" aria-label="Fermer">✕</button></div><div class="visio-img" id="v-img"><p>Chargement…</p></div>' +
      '<div class="visio-bas"><b>' + esc(p.commentaire || (d ? d.reference : '')) + '</b><span>' + esc(p.auteur ? p.auteur + ' · ' : '') + (p.date ? esc(dateFr(p.date)) : '') + '</span>' +
      (d && p.auteur && p.auteur === A.session().prenom ? '<button class="btn danger" id="v-suppr" style="align-self:flex-start;margin-top:6px">Supprimer ma photo</button>' : '') + '</div>';
    v.hidden = false;
    A.image(p.id, false).then(function (u) { if (!v.hidden && $('v-img')) $('v-img').innerHTML = '<img src="' + u + '" alt="">'; })
      .catch(function (e) { if ($('v-img')) $('v-img').innerHTML = '<p>' + esc(e.message) + '</p>'; });
    $('v-x').onclick = function () { v.hidden = true; v.innerHTML = ''; };
    if ($('v-suppr')) $('v-suppr').onclick = function () {
      if (!confirm('Supprimer cette photo ?' + (A.demo() ? '' : ' (elle part dans la corbeille du Drive)'))) return;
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
    if (h === '/moi') return ecranMoi();
    if ((m = h.match(/^\/dossier\/(.+)$/))) return ecranDossier(decodeURIComponent(m[1]));
    return ecranDossiers();
  }
  function recharger(msg) {
    if (!D) app.innerHTML = '<p class="mute centre" style="padding:40px">Chargement…</p>';
    A.charger().then(function (d) { D = d; if (msg) toast(d.horsLigne ? 'Hors réseau : rien de nouveau' : 'Dossiers à jour'); route(); A.envoyer(); })
      .catch(function (e) {
        if (e.code === 'code') { A.deconnecter(); return ecranCode('Code atelier refusé.'); }
        app.innerHTML = '<div class="wrap"><div class="vide">Impossible de charger : ' + esc(e.message) + '<br><br><button class="btn" id="re">Réessayer</button></div></div>';
        $('re').onclick = function () { recharger(false); };
      });
  }
  window.addEventListener('hashchange', route);
  route();
})();
