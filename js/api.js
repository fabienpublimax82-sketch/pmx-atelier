/* =====================================================================
   pmx-atelier · api.js — échanges avec le script serveur + file d'envoi
   ---------------------------------------------------------------------
   PMX_API.connecter(code)          -> données (vérifie le code)
   PMX_API.charger()                -> { operateurs, dossiers, fiches } (réseau, sinon cache)
   PMX_API.photos(ref)              -> [photo] (réseau)
   PMX_API.image(id, mini)          -> URL objet de l'image (cache mémoire)
   PMX_API.mettreEnFile(fichier, infos) -> photo réduite et mise en file d'envoi
   PMX_API.envoyer()                -> envoie la file (appelé tout seul : démarrage, retour réseau)
   PMX_API.enAttente(ref?)          -> [éléments de la file]
   PMX_API.supprimer(id)
   Session (code haché + prénom) gardée dans ce navigateur. Le code lui-même
   n'est jamais enregistré.
   ===================================================================== */
(function () {
  'use strict';

  var C = window.PMX_CONFIG;
  var CLE_SESSION = 'pmx-atelier-session', CLE_CACHE = 'pmx-atelier-cache';
  var MAX = 1280, QUALITE = 0.82;

  /* ---------- session ---------- */
  function session() { try { return JSON.parse(localStorage.getItem(CLE_SESSION)) || {}; } catch (e) { return {}; } }
  function majSession(m) { var s = session(); Object.keys(m).forEach(function (k) { s[k] = m[k]; }); localStorage.setItem(CLE_SESSION, JSON.stringify(s)); return s; }
  function deconnecter() { localStorage.removeItem(CLE_SESSION); }

  function hacher(code) {
    var b = new TextEncoder().encode(C.SEL + code.normalize('NFC'));
    return crypto.subtle.digest('SHA-256', b).then(function (h) {
      return [].map.call(new Uint8Array(h), function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
    });
  }

  /* ---------- réseau ---------- */
  function verifierUrl() { if (!C.API) throw new Error('Adresse du serveur non réglée (js/config.js).'); }
  function lire(rep) {
    if (!rep.ok) throw new Error('Serveur : HTTP ' + rep.status);
    return rep.json().then(function (j) {
      if (j && j.error) { var e = new Error(j.error === 'code' ? 'Code atelier refusé' : j.error); e.code = j.error; throw e; }
      return j;
    });
  }
  // Mode démo : pas d'adresse de serveur → faux serveur intégré (js/simu.js).
  function demo() { return !C.API && !!window.PMX_SIMU; }
  function get(params, jeton) {
    if (demo()) return window.PMX_SIMU.get(params, jeton || session().jeton || '');
    verifierUrl();
    var q = Object.keys(params).map(function (k) { return k + '=' + encodeURIComponent(params[k]); }).join('&');
    return fetch(C.API + '?' + q + '&j=' + encodeURIComponent(jeton || session().jeton || '') + '&_=' + Date.now(), { redirect: 'follow' }).then(lire);
  }
  function post(obj) {
    obj.j = session().jeton;
    if (demo()) return window.PMX_SIMU.post(obj);
    verifierUrl();
    // text/plain : requête « simple », pas de pré-vol CORS (Apps Script ne les gère pas).
    return fetch(C.API, { method: 'POST', body: JSON.stringify(obj), headers: { 'Content-Type': 'text/plain;charset=utf-8' }, redirect: 'follow' }).then(lire);
  }

  function connecter(code) {
    return hacher(code).then(function (j) {
      return get({ a: 'init' }, j).then(function (d) { majSession({ jeton: j }); garderCache(d); return d; });
    });
  }
  function garderCache(d) { try { localStorage.setItem(CLE_CACHE, JSON.stringify({ date: new Date().toISOString(), d: d })); } catch (e) {} }
  function cache() { try { return JSON.parse(localStorage.getItem(CLE_CACHE)); } catch (e) { return null; } }
  function charger() {
    return get({ a: 'init' }).then(function (d) { garderCache(d); d.horsLigne = false; return d; })
      .catch(function (e) {
        if (e.code === 'code') throw e;
        var c = cache(); if (!c) throw e;
        c.d.horsLigne = c.date; return c.d;
      });
  }
  function photos(ref) { return get({ a: 'photos', ref: ref }).then(function (r) { return r.photos; }); }

  var images = {};
  function image(id, mini) {
    var k = id + (mini ? ':m' : '');
    if (!images[k]) {
      images[k] = get({ a: 'img', id: id, t: mini ? 'mini' : 'pleine' }).then(function (r) {
        var bin = atob(r.data), u = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
        return URL.createObjectURL(new Blob([u], { type: r.type }));
      }).catch(function (e) { delete images[k]; throw e; });
    }
    return images[k];
  }
  function supprimer(id) { return post({ a: 'suppr', id: id, auteur: session().prenom }); }

  /* ---------- file d'envoi (IndexedDB) : rien ne se perd sans réseau ---------- */
  var dbp = null;
  function db() {
    if (!dbp) dbp = new Promise(function (ok, ko) {
      var r = indexedDB.open('pmx-atelier-envoi', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('file', { keyPath: 'uid' }); };
      r.onsuccess = function () { ok(r.result); };
      r.onerror = function () { ko(r.error); };
    });
    return dbp;
  }
  function tx(mode, fn) {
    return db().then(function (d) {
      return new Promise(function (ok, ko) {
        var t = d.transaction('file', mode), res = fn(t.objectStore('file'));
        t.oncomplete = function () { ok(res && 'result' in res ? res.result : undefined); };
        t.onerror = t.onabort = function () { ko(t.error || new Error('Stockage du téléphone plein ?')); };
      });
    });
  }

  function reduire(fichier) {
    return new Promise(function (ok, ko) {
      var im = new Image(), url = URL.createObjectURL(fichier);
      im.onload = function () {
        var k = Math.min(1, MAX / Math.max(im.naturalWidth, im.naturalHeight));
        var c = document.createElement('canvas');
        c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(function (b) { b ? ok(b) : ko(new Error('Image illisible')); }, 'image/jpeg', QUALITE);
      };
      im.onerror = function () { URL.revokeObjectURL(url); ko(new Error('Image illisible')); };
      im.src = url;
    });
  }

  function mettreEnFile(fichier, infos) {
    return reduire(fichier).then(function (blob) {
      var el = { uid: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), ref: infos.ref, cle: infos.cle,
        commentaire: infos.commentaire || '', auteur: session().prenom, date: new Date().toISOString(), blob: blob };
      return tx('readwrite', function (s) { s.put(el); }).then(function () { return el; });
    });
  }
  function enAttente(ref) {
    return tx('readonly', function (s) { return s.getAll(); }).then(function (l) {
      return (l || []).filter(function (x) { return !ref || x.ref === ref; });
    });
  }
  function base64(blob) {
    return new Promise(function (ok, ko) {
      var r = new FileReader();
      r.onload = function () { ok(String(r.result).split(',')[1]); };
      r.onerror = function () { ko(r.error); };
      r.readAsDataURL(blob);
    });
  }

  var enCours = null, abonnes = [];
  function surChangement(fn) { abonnes.push(fn); }
  function prevenir(info) { abonnes.forEach(function (fn) { try { fn(info); } catch (e) {} }); }

  function envoyer() {
    if (enCours) return enCours;
    if ((!C.API && !demo()) || !session().jeton) return Promise.resolve();
    enCours = enAttente().then(function (l) {
      l.sort(function (a, b) { return a.date < b.date ? -1 : 1; });
      var envoyees = 0;
      return l.reduce(function (p, el) {
        return p.then(function () {
          return base64(el.blob).then(function (data) {
            return post({ a: 'photo', uid: el.uid, ref: el.ref, cle: el.cle, auteur: el.auteur, commentaire: el.commentaire, date: el.date, data: data });
          }).then(function () {
            envoyees++;
            return tx('readwrite', function (s) { s.delete(el.uid); }).then(function () { prevenir({ envoyee: el }); });
          });
        });
      }, Promise.resolve()).then(function () { return envoyees; });
    }).catch(function (e) { prevenir({ erreur: e }); })
      .then(function (n) { enCours = null; prevenir({ fin: true, n: n }); return n; });
    return enCours;
  }
  window.addEventListener('online', envoyer);
  setInterval(function () { if (navigator.onLine) envoyer(); }, 60000);
  if (navigator.storage && navigator.storage.persist) { try { navigator.storage.persist(); } catch (e) {} }

  window.PMX_API = {
    session: session, majSession: majSession, deconnecter: deconnecter,
    demo: demo, connecter: connecter, charger: charger, photos: photos, image: image, supprimer: supprimer,
    mettreEnFile: mettreEnFile, enAttente: enAttente, envoyer: envoyer, surChangement: surChangement
  };
})();
