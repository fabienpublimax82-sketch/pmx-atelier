# Installer l'appli atelier (≈ 10 min, une seule fois)

Tout se fait avec ton compte Google (celui qui possède Suivi_Production).

## 1. Créer le script
1. Va sur https://script.google.com → **Nouveau projet**. Nomme-le « Publimax Atelier ».
2. Efface le contenu de `Code.gs`, colle tout le fichier `apps-script/Code.gs` de ce dépôt.
3. En haut du script, mets ton code atelier entre les guillemets : `var CODE_ATELIER = 'ton-code';`
4. Enregistre (icône disquette).

## 2. Lancer l'installation
1. Dans la liste des fonctions (en haut), choisis **installer**, clique **Exécuter**.
2. Google demande des autorisations (Drive, Sheets) : accepte avec ton compte.
   S'il affiche « Application non validée » : Paramètres avancés → Accéder à Publimax Atelier.
3. Le journal affiche deux liens : le dossier **Atelier - Photos** et le classeur **Atelier - Fiches de process** (créés dans ton Drive).
4. **Vide** `CODE_ATELIER` (`''`) et enregistre : le code est gardé sous forme d'empreinte, plus en clair.

## 3. Mettre en ligne
1. **Déployer → Nouveau déploiement** → type **Application Web**.
2. Exécuter en tant que : **Moi**. Qui a accès : **Tout le monde**.
3. **Déployer**, copie l'adresse qui finit par `/exec` et envoie-la à Claude (ou colle-la dans `js/config.js`, ligne `API`).

## Changer le code atelier
Remets un code dans `CODE_ATELIER`, relance `installer`, revide. Les téléphones redemandent le code.

## Modifier le script plus tard
Après une modif : **Déployer → Gérer les déploiements → crayon → Version : Nouvelle version**. L'adresse `/exec` ne change pas.
