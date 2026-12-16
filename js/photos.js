/* =====================================================================
   pmx-atelier · photos.js — STOCKAGE DES PHOTOS (le seul fichier à remplacer)
   ---------------------------------------------------------------------
   Démo : photos gardées dans CE navigateur (IndexedDB), rien n'est envoyé.
   En vraie production, elles ne peuvent pas rester sur le téléphone :
   ces fonctions appelleront le serveur de l'entreprise (ou un Drive),
   le reste de l'appli ne change pas.

   Interface (Promises) :
     PMX_PHOTOS.ajouter(fichier, { dossier, fiche, etape, legende }) -> photo
     PMX_PHOTOS.duDossier(numero) -> [photo, ...] (plus récente d'abord)
     PMX_PHOTOS.compter()         -> { numero: nombre }
     PMX_PHOTOS.supprimer(id)
     PMX_PHOTOS.toutEffacer()
   Photo : { id, dossier, fiche, etape, legende, date (ISO), blob, l, h }
   Réduction : 1280 px de grand côté, JPEG 0,82 (même réglage que le Pilote).
   ===================================================================== */
(function () {
  'use strict';

  var BASE = 'pmx-atelier', MAGASIN = 'photos', MAX = 1280, QUALITE = 0.82;
  var dbp = null;

  function db() {
    if (dbp) return dbp;
    dbp = new Promise(function (ok, ko) {
      var r = indexedDB.open(BASE, 1);
      r.onupgradeneeded = function () {
        var s = r.result.createObjectStore(MAGASIN, { keyPath: 'id' });
        s.createIndex('dossier', 'dossier');
      };
      r.onsuccess = function () { ok(r.result); };
      r.onerror = function () { ko(r.error); };
    });
    return dbp;
  }

  function tx(mode, fn) {
    return db().then(function (d) {
      return new Promise(function (ok, ko) {
        var t = d.transaction(MAGASIN, mode), s = t.objectStore(MAGASIN), res;
        res = fn(s);
        t.oncomplete = function () { ok(res && 'result' in res ? res.result : res); };
        t.onerror = function () { ko(t.error); };
        t.onabort = function () { ko(t.error || new Error('Stockage plein ?')); };
      });
    });
  }

  // Réduit l'image (l'orientation EXIF est appliquée par le navigateur).
  function reduire(fichier) {
    return new Promise(function (ok, ko) {
      var im = new Image(), url = URL.createObjectURL(fichier);
      im.onload = function () {
        var k = Math.min(1, MAX / Math.max(im.naturalWidth, im.naturalHeight));
        var c = document.createElement('canvas');
        c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(function (b) { b ? ok({ blob: b, l: c.width, h: c.height }) : ko(new Error('Image illisible')); }, 'image/jpeg', QUALITE);
      };
      im.onerror = function () { URL.revokeObjectURL(url); ko(new Error('Image illisible')); };
      im.src = url;
    });
  }

  function ajouter(fichier, infos) {
    return reduire(fichier).then(function (r) {
      var p = {
        id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        dossier: infos.dossier, fiche: infos.fiche || null, etape: infos.etape || null,
        legende: infos.legende || '', date: new Date().toISOString(), blob: r.blob, l: r.l, h: r.h
      };
      return tx('readwrite', function (s) { s.add(p); }).then(function () { return p; });
    });
  }

  function duDossier(numero) {
    return tx('readonly', function (s) { return s.index('dossier').getAll(numero); })
      .then(function (l) { return (l || []).sort(function (a, b) { return a.date < b.date ? 1 : -1; }); });
  }

  function compter() {
    return tx('readonly', function (s) { return s.getAll(); }).then(function (l) {
      var c = {};
      (l || []).forEach(function (p) { c[p.dossier] = (c[p.dossier] || 0) + 1; });
      return c;
    });
  }

  function supprimer(id) { return tx('readwrite', function (s) { s.delete(id); }); }
  function toutEffacer() { return tx('readwrite', function (s) { s.clear(); }); }

  // Demande au navigateur de ne pas effacer les photos tout seul (best effort).
  if (navigator.storage && navigator.storage.persist) { try { navigator.storage.persist(); } catch (e) {} }

  window.PMX_PHOTOS = { ajouter: ajouter, duDossier: duDossier, compter: compter, supprimer: supprimer, toutEffacer: toutEffacer };
})();
