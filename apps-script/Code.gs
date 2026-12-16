/* =====================================================================
   Publimax · Appli atelier · script serveur (Apps Script, projet SÉPARÉ du Pilote)
   ---------------------------------------------------------------------
   Rôle :
     - lit (LECTURE SEULE) le classeur Suivi_Production : onglets « Detail »
       (dossiers en cours) et « Liste Operateurs » (prénoms) ;
     - lit le classeur des fiches de process (créé par installer()) ;
     - range les photos envoyées par les téléphones sur Drive.
   Ce script N'ÉCRIT JAMAIS dans Suivi_Production.

   Installation : voir GUIDE-INSTALLATION.md (remplir CODE_ATELIER, lancer
   installer(), puis Déployer > Nouveau déploiement > Application Web).
   ===================================================================== */

// ---------- RÉGLAGES ----------
var SUIVI_ID = '1WzJwS1j7agW9RxqBiYaJx0BLGSWIgdxE5K9NV3dBSx4';   // Suivi_Production (lu seulement)
var CODE_ATELIER = '';      // à remplir AVANT de lancer installer(), puis à vider (le code est gardé haché)
var RANGEMENT = 'atelier';  // 'atelier' = dossier « Atelier - Photos » / référence. 'client' = plus tard.
var SEL = 'pmx-atelier|';   // ne pas changer (doit être identique dans js/config.js)

// ---------- INSTALLATION (à lancer une fois depuis l'éditeur) ----------
function installer() {
  var p = PropertiesService.getScriptProperties();
  if (CODE_ATELIER) p.setProperty('JETON', jetonDe_(CODE_ATELIER));
  if (!p.getProperty('JETON')) throw new Error('Remplis CODE_ATELIER en haut du script, puis relance installer().');

  if (!p.getProperty('PHOTOS_ID')) {
    var dossier = DriveApp.createFolder('Atelier - Photos');
    p.setProperty('PHOTOS_ID', dossier.getId());
  }
  if (!p.getProperty('FICHES_ID')) {
    var ss = SpreadsheetApp.create('Atelier - Fiches de process');
    creerModeleFiches_(ss);
    p.setProperty('FICHES_ID', ss.getId());
  }
  SpreadsheetApp.openById(SUIVI_ID).getSheetByName('Detail').getRange(1, 1).getValue(); // test d'accès au Suivi
  Logger.log('OK.\nPhotos : https://drive.google.com/drive/folders/' + p.getProperty('PHOTOS_ID') +
    '\nFiches : https://docs.google.com/spreadsheets/d/' + p.getProperty('FICHES_ID') +
    '\nPense à vider CODE_ATELIER puis à enregistrer.');
}

function creerModeleFiches_(ss) {
  var f = ss.getSheets()[0];
  f.setName('Fiches');
  var tf = ['Code', 'Titre', 'Famille', 'Résumé', 'Version', 'Date', 'Rédigé par', 'Validé par', 'Statut', 'Temps type',
    'Points critiques', 'Quand l\'utiliser', 'Quand ne pas l\'utiliser', 'Matières et outillage', 'Sécurité EPI',
    'Défauts fréquents', 'Contrôle final', 'Historique'];
  f.getRange(1, 1, 1, tf.length).setValues([tf]).setFontWeight('bold').setBackground('#e0f1f4');
  f.getRange(2, 1, 1, tf.length).setValues([[
    'PRC-DRA-JC', 'Drapeau joint creux', 'Drapeaux',
    'Enseigne drapeau double face, plateaux alu composite pliés, joint creux en périphérie.',
    'v1', '16/12/2026', 'Fabien', '', 'Brouillon', '≈ 6 h pour 600 x 600',
    'Joint creux constant sur tout le tour\nRainures de pliage : ne pas traverser la peau\nPlateaux A et B en miroir\nFixations jamais visibles',
    'Drapeau non lumineux double face, 400 à 1000 mm',
    'Drapeau lumineux, très grand format',
    'Plateaux : alu composite 3 mm\nOssature : tube alu 20 x 20 paroi 2\nContour : fraise 4,1\nRainures : fraise V 90°',
    'Lunettes\nCasque antibruit\nGants anti-coupure',
    'Joint qui varie : retours pas à 90° → recaler au pliage\nFissure au pli : rainure trop profonde → régler sur chute',
    'Joint régulier sur tout le tour\nFaces planes, aucune fixation visible',
    'v1 · 16/12/2026 · Création'
  ]]);
  f.setFrozenRows(1);
  f.getRange('A:R').setWrap(true).setVerticalAlignment('top');

  var e = ss.insertSheet('Etapes');
  var te = ['Code fiche', 'N°', 'Poste', 'Opérations', 'Réglages', 'Contrôle', 'Photo de référence (lien Drive)'];
  e.getRange(1, 1, 1, te.length).setValues([te]).setFontWeight('bold').setBackground('#e0f1f4');
  e.getRange(2, 1, 3, te.length).setValues([
    ['PRC-DRA-JC', 10, 'Bureau', 'Plateau A = visuel + retours\nPlateau B = miroir de A', 'Export Méca EPS', 'A et B bien en miroir', ''],
    ['PRC-DRA-JC', 20, 'CN', 'Rainures V côté dos\nContour', 'V 90° puis fraise 4,1', 'Peau intacte côté face', ''],
    ['PRC-DRA-JC', 30, 'Pliage', 'Plier à 90°\nRenforcer les coins', 'Équerre de contrôle', '90° partout, pas de fissure', '']
  ]);
  e.setFrozenRows(1);
  e.getRange('A:G').setWrap(true).setVerticalAlignment('top');

  var a = ss.insertSheet('Aide');
  a.getRange(1, 1, 6, 1).setValues([
    ['Une ligne par fiche dans « Fiches », une ligne par étape dans « Etapes » (même Code).'],
    ['Dans une cellule, un élément par ligne (Alt+Entrée pour aller à la ligne).'],
    ['Statut : Brouillon, À valider ou Validée. Les brouillons sont visibles mais marqués.'],
    ['Photo de référence : mettre la photo dans le dossier Drive de ton choix et coller son lien.'],
    ['Les modifications apparaissent dans l\'appli au prochain « Actualiser ».'],
    ['Ne pas renommer les onglets ni les titres de colonnes.']
  ]);
}

// ---------- ENTRÉES WEB ----------
function doGet(e) {
  var p = (e && e.parameter) || {};
  return repondre_(function () {
    verifier_(p.j);
    if (p.a === 'init') return { operateurs: operateurs_(), dossiers: dossiers_(), fiches: fiches_(), rangement: RANGEMENT };
    if (p.a === 'photos') return { photos: photosDossier_(p.ref) };
    if (p.a === 'img') return image_(p.id, p.t === 'mini');
    if (p.a === 'ping') return { ok: true };
    throw new Error('action inconnue');
  });
}

function doPost(e) {
  return repondre_(function () {
    var b = JSON.parse(e.postData.contents);
    verifier_(b.j);
    if (b.a === 'photo') return ajouterPhoto_(b);
    if (b.a === 'suppr') return supprimerPhoto_(b);
    throw new Error('action inconnue');
  });
}

function repondre_(fn) {
  var r;
  try { r = fn(); } catch (err) { r = { error: String(err.message || err) }; }
  return ContentService.createTextOutput(JSON.stringify(r)).setMimeType(ContentService.MimeType.JSON);
}

function jetonDe_(code) {
  var d = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, SEL + String(code).normalize('NFC'), Utilities.Charset.UTF_8);
  return d.map(function (x) { return ('0' + (x & 255).toString(16)).slice(-2); }).join('');
}

function verifier_(j) {
  var ok = PropertiesService.getScriptProperties().getProperty('JETON');
  if (!ok || !j || j !== ok) throw new Error('code');
}

// ---------- LECTURE DU SUIVI (lecture seule) ----------
function suivi_() { return SpreadsheetApp.openById(SUIVI_ID); }

function colonnes_(entete) {
  var m = {};
  entete.forEach(function (h, i) { m[normal_(h)] = i; });
  return m;
}
function normal_(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
}

function operateurs_() {
  var sh = suivi_().getSheetByName('Liste Operateurs');
  var vus = {}, l = [];
  sh.getRange(1, 1, sh.getLastRow(), 1).getDisplayValues().forEach(function (r) {
    var n = String(r[0]).trim();
    if (n && !vus[n.toLowerCase()]) { vus[n.toLowerCase()] = 1; l.push(n); }
  });
  return l.sort();
}

function dossiers_() {
  var v = suivi_().getSheetByName('Detail').getDataRange().getDisplayValues();
  var c = colonnes_(v[0]), par = {}, ordre = [];
  function col(r, nom) { var i = c[nom]; return i == null ? '' : String(r[i]).trim(); }
  for (var i = 1; i < v.length; i++) {
    var r = v[i], ref = col(r, 'reference'), client = col(r, 'client');
    if (!ref) continue;
    var cle = col(r, 'cle dossier') || (client + '|' + ref);
    if (!par[cle]) {
      par[cle] = { cle: cle, client: client, reference: ref, livraison: col(r, 'date livraison'),
        commercial: col(r, 'commercial'), postes: [] };
      ordre.push(cle);
    }
    par[cle].postes.push({ fiche: col(r, 'fiche'), statut: col(r, 'statut'), operateur: col(r, 'operateur') });
  }
  return ordre.map(function (k) { return par[k]; });
}

// ---------- FICHES DE PROCESS ----------
function fiches_() {
  var id = PropertiesService.getScriptProperties().getProperty('FICHES_ID');
  if (!id) return [];
  var ss = SpreadsheetApp.openById(id);
  var vf = ss.getSheetByName('Fiches').getDataRange().getDisplayValues();
  var ve = ss.getSheetByName('Etapes').getDataRange().getDisplayValues();
  var cf = colonnes_(vf[0]), ce = colonnes_(ve[0]);
  function g(c, r, nom) { var i = c[normal_(nom)]; return i == null ? '' : String(r[i]).trim(); }
  function lignes(t) { return t ? t.split(/\r?\n/).map(function (x) { return x.trim(); }).filter(String) : []; }
  var etapes = {};
  for (var i = 1; i < ve.length; i++) {
    var code = g(ce, ve[i], 'Code fiche');
    if (!code) continue;
    (etapes[code] = etapes[code] || []).push({
      n: g(ce, ve[i], 'N°'), poste: g(ce, ve[i], 'Poste'), ops: lignes(g(ce, ve[i], 'Opérations')),
      reglages: g(ce, ve[i], 'Réglages'), controle: g(ce, ve[i], 'Contrôle'),
      ref: idDrive_(g(ce, ve[i], 'Photo de référence (lien Drive)'))
    });
  }
  var l = [];
  for (var k = 1; k < vf.length; k++) {
    var r = vf[k], cd = g(cf, r, 'Code');
    if (!cd) continue;
    l.push({
      code: cd, titre: g(cf, r, 'Titre'), famille: g(cf, r, 'Famille') || 'Autres', resume: g(cf, r, 'Résumé'),
      version: g(cf, r, 'Version'), date: g(cf, r, 'Date'), redige: g(cf, r, 'Rédigé par'), valide: g(cf, r, 'Validé par'),
      statut: g(cf, r, 'Statut'), tempsType: g(cf, r, 'Temps type'),
      critiques: lignes(g(cf, r, 'Points critiques')), oui: g(cf, r, 'Quand l\'utiliser'), non: g(cf, r, 'Quand ne pas l\'utiliser'),
      matieres: lignes(g(cf, r, 'Matières et outillage')), epi: lignes(g(cf, r, 'Sécurité EPI')),
      defauts: lignes(g(cf, r, 'Défauts fréquents')), controleFinal: lignes(g(cf, r, 'Contrôle final')),
      historique: lignes(g(cf, r, 'Historique')),
      etapes: (etapes[cd] || []).sort(function (a, b) { return (parseFloat(a.n) || 0) - (parseFloat(b.n) || 0); })
    });
  }
  return l;
}

function idDrive_(lien) {
  var m = String(lien || '').match(/[-\w]{25,}/);
  return m ? m[0] : '';
}

// ---------- PHOTOS ----------
function racinePhotos_() {
  return DriveApp.getFolderById(PropertiesService.getScriptProperties().getProperty('PHOTOS_ID'));
}
function nomDossier_(ref) { return String(ref).replace(/[\\\/:*?"<>|]/g, '-').trim(); }

// SEUL endroit qui décide où vont les photos d'un dossier.
// Plus tard (RANGEMENT = 'client') : sous-dossier « Photos atelier » dans le dossier Drive du client.
function dossierPhotos_(ref, creer) {
  if (!ref) throw new Error('référence manquante');
  var racine = racinePhotos_(), nom = nomDossier_(ref);
  var it = racine.getFoldersByName(nom);
  if (it.hasNext()) return it.next();
  return creer ? racine.createFolder(nom) : null;
}

function photosDossier_(ref) {
  var d = dossierPhotos_(ref, false);
  if (!d) return [];
  var l = [], it = d.getFiles();
  while (it.hasNext()) {
    var f = it.next(), info = {};
    if (f.getMimeType().indexOf('image/') !== 0) continue;
    try { info = JSON.parse(f.getDescription() || '{}'); } catch (e) {}
    l.push({ id: f.getId(), nom: f.getName(), date: f.getDateCreated().toISOString(),
      auteur: info.auteur || '', commentaire: info.commentaire || '' });
  }
  return l.sort(function (a, b) { return a.date < b.date ? 1 : -1; });
}

function ajouterPhoto_(b) {
  if (operateurs_().indexOf(b.auteur) < 0) throw new Error('prénom inconnu');
  if (!b.data || !b.ref || !b.uid) throw new Error('photo incomplète');
  var d = dossierPhotos_(b.ref, true);
  var nom = nomDossier_(b.ref) + ' - ' + Utilities.formatDate(new Date(b.date || Date.now()), 'Europe/Paris', 'yyyy-MM-dd HH-mm') +
    ' - ' + b.auteur + ' - ' + b.uid + '.jpg';
  var deja = d.getFilesByName(nom);           // renvoi après coupure réseau : pas de doublon
  if (deja.hasNext()) return { ok: true, id: deja.next().getId(), deja: true };
  var blob = Utilities.newBlob(Utilities.base64Decode(b.data), 'image/jpeg', nom);
  var f = d.createFile(blob);
  f.setDescription(JSON.stringify({ auteur: b.auteur, commentaire: String(b.commentaire || '').slice(0, 500), cle: b.cle || '' }));
  return { ok: true, id: f.getId() };
}

function supprimerPhoto_(b) {
  var f = DriveApp.getFileById(b.id), info = {};
  verifierDansPhotos_(f);
  try { info = JSON.parse(f.getDescription() || '{}'); } catch (e) {}
  if (!b.auteur || info.auteur !== b.auteur) throw new Error('seul l\'auteur peut supprimer sa photo');
  f.setTrashed(true);   // corbeille Drive : récupérable 30 jours
  return { ok: true };
}

// Une image n'est servie que si elle est dans « Atelier - Photos » ou citée comme photo de référence.
function verifierDansPhotos_(f) {
  var racine = racinePhotos_().getId(), ps = f.getParents();
  while (ps.hasNext()) {
    var p = ps.next();
    if (p.getId() === racine) return;
    var pp = p.getParents();
    while (pp.hasNext()) if (pp.next().getId() === racine) return;
  }
  throw new Error('fichier non autorisé');
}

function image_(id, mini) {
  var f = DriveApp.getFileById(id);
  try { verifierDansPhotos_(f); } catch (e) {
    var refs = {};
    fiches_().forEach(function (x) { x.etapes.forEach(function (s) { if (s.ref) refs[s.ref] = 1; }); });
    if (!refs[id]) throw e;
  }
  var blob = (mini && f.getThumbnail()) || f.getBlob();
  return { type: blob.getContentType() || 'image/jpeg', data: Utilities.base64Encode(blob.getBytes()) };
}
