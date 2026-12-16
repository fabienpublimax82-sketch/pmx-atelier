# pmx-atelier · Appli atelier Publimax (démo)

Pour les gars de l'atelier, sur téléphone :
- **Fiches de process** : une procédure générique par type de produit (drapeau joint creux, lettres découpées…), étape par étape : opérations, réglages, contrôle, photo de référence.
- **Photos dossier** : photos de ce qui est produit, rangées par n° de dossier et par étape.

Ouverte depuis le hub (`?dossier=N` = dossier en cours).

## Fichiers
- `js/fiches.js` : les fiches et la liste des dossiers (données fictives). Ajouter une fiche = une entrée.
- `js/photos.js` : stockage des photos. **Démo : sur le téléphone (IndexedDB), rien n'est envoyé.** En vraie production, remplacer ce seul fichier par des appels au serveur de l'entreprise (ou un Drive) : les photos ne doivent rester ni sur le téléphone seul, ni sur GitHub.
- `js/app.js` : écrans. `a4/` : versions A4 imprimables.

Contenu des fiches : FICTIF, à valider par l'atelier.
