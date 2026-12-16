# pmx-atelier · Appli atelier Publimax

Pour les gars de l'atelier, sur leur téléphone (Android ou iPhone) :
- **Photos dossiers** : choisir un dossier en cours, prendre ses photos. Elles partent sur le Drive de Publimax, signées du prénom et datées. Sans réseau, elles attendent et partent toutes seules ensuite.
- **Fiches de process** : bibliothèque des procédures de fabrication (rédigées dans un Google Sheet).

Les deux fonctions sont indépendantes.

## Fonctionnement
- Ce dépôt ne contient **que le code**, aucune donnée.
- Les données passent par un script Apps Script (`apps-script/Code.gs`), projet séparé de celui du Pilote :
  - lit `Suivi_Production` (onglets Detail et Liste Operateurs) en **lecture seule** ;
  - lit le classeur « Atelier - Fiches de process » ;
  - range les photos dans le dossier Drive « Atelier - Photos », un sous-dossier par référence.
- Accès : code atelier commun + prénom. Le code n'est stocké nulle part en clair (ni ici, ni dans le script : seulement son empreinte).

Installation : voir [GUIDE-INSTALLATION.md](GUIDE-INSTALLATION.md).

## Fichiers
- `js/config.js` : adresse du script (`API`), version.
- `js/api.js` : échanges avec le script, réduction des photos (1280 px, JPEG 0,82), file d'envoi hors ligne.
- `js/app.js` : écrans.
- `apps-script/Code.gs` : le script serveur, à coller dans Apps Script.

## Plus tard
- Photos dans le dossier Drive du client : seule la fonction `dossierPhotos_` de `Code.gs` change (`RANGEMENT = 'client'`).
- Validation des postes depuis le téléphone : nécessite d'écrire dans `Suivi_Production`, pas fait pour l'instant.
