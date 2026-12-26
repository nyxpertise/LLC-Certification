# LLC Certification — HTML / CSS

Reproduction locale des deux pages publiques accessibles depuis [llc-certification.org](https://llc-certification.org/) :

- Accueil : navigation, grande image de couverture, textes, section contact avec son image de fond, formulaire, liens de procédure et de confidentialité, pied de page.
- Vérification des certificats : couverture, titre, champ du code, bouton et texte explicatif.
- Menu mobile, navigation fixe et widget de contact avec ses icônes et sa bulle « Hello! ».

Les images, polices, feuilles CSS et scripts de présentation sont stockés dans `assets/`. Aucun WordPress ni accès Internet n’est nécessaire pour afficher les pages. Les liens vers les documents externes restent ceux du site original.

## Ouvrir le site

Ouvrir `index.html` directement dans un navigateur, ou lancer :

```sh
npm start
```

Puis ouvrir http://localhost:3000.

## Modifier

- `index.html` : accueil.
- `verifiez-la-validite-de-votre-certificat/index.html` : vérification.
- `styles/home.css` et `styles/certificate.css` : styles de chaque page, extraits de la référence.
- `styles/local.css` : ajouts pour les interactions locales.
- `scripts/main.js` : formulaires et widget.
- `assets/manifest.json` : correspondance entre les ressources originales et les fichiers locaux.

La structure HTML et les styles de présentation d’origine sont conservés pour respecter le rendu. Les scripts WordPress d’envoi, de suivi et de chargement distant ont été remplacés par des interactions locales.

## Formulaires

Les champs sont validés dans le navigateur. Cette version statique n’envoie pas d’e-mails et n’accède pas à la base de certificats du site original. Un message explicite apparaît après une soumission valide. Il faut connecter un service serveur pour ces deux fonctions. Aucun résultat de certification n’est simulé. Les numéros WhatsApp et téléphone sont également absents de la configuration publique du site original.

## Actualiser la copie

```sh
npm run sync
```

Cette commande télécharge à nouveau les deux pages et leurs ressources de présentation publiques. Elle remplace les HTML et les CSS extraits : sauvegarder les modifications avant utilisation.

## Vérification

```sh
npm install
npm test
```

Les tests utilisent Google Chrome installé sur la machine. Ils vérifient les deux pages à 390, 768 et 1440 pixels, le chargement sans ressources distantes, les images, le menu mobile, la navigation, le widget et les formulaires.
