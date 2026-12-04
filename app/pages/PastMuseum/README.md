# Musée du Passé (`/was`)

Les objets numériques de 2006 à 2019, exposés salle par salle comme des œuvres
anciennes : gravure, tapisserie, lustre, vitrail, automate…
Tout est construit à partir des données : on ajoute une fiche, le musée fait le reste
(plan, décor, patine, cartel).

## Organisation

```
PastMuseum/
├── Musee.jsx            Point d'entrée : plan des salles + salle affichée
├── Musee.d.ts           Types du point d'entrée (pour la route TypeScript)
├── catalogue.js         Relie œuvre → salle → époque, et vérifie les fiches
├── donnees/
│   ├── epoques.js       Passé, présent, futur
│   └── salles.js        Les salles : période, décor, patine
├── composants/
│   ├── Salle.jsx        Une salle complète (décor, œuvre, cartel, navigation)
│   ├── Oeuvre.jsx       Le <svg> d'une œuvre et ses métadonnées
│   ├── Cartel.jsx       Le panneau explicatif, généré depuis la fiche
│   ├── decor/           Mur, lambris, sol et mobilier
│   └── visite/          La visite en 3D (vue à la première personne)
│       ├── Visite.jsx   Caméra, commandes, mini-plan, cartel de l'œuvre regardée
│       ├── Piece.jsx    Une salle en 3D : murs, portes, sol, œuvres, socles, bancs
│       └── plan3d.js    Le plan calculé depuis les données, et les collisions
├── patines/             Filtres de vieillissement SVG, un par style de salle
├── styles/
│   ├── musee.css        Styles communs à toutes les salles (responsive)
│   └── visite.css       Styles de la visite 3D
└── oeuvres/
    ├── index.js         Registre : rassemble les salles
    ├── salle-2/         Une salle = un dossier
    │   ├── index.js     Registre de la salle
    │   └── htc-dream/
    │       ├── index.js     Fiche : nom, année, description, présentation…
    │       └── Dessin.jsx   Le dessin SVG (viewBox 240 × 330)
    ├── salle-4/
    ├── salle-5/
    └── salle-6/
```

## La visite 3D

Le bouton « Visite 3D » du plan fait entrer dans le musée en vue à la première
personne : un hall d'entrée, puis les salles en enfilade. Tout est en CSS 3D
(aucune bibliothèque) et se construit à partir des mêmes données :

- une œuvre est placée selon `presentation.accroche` : `mur` (murs latéraux,
  gauche puis droite), `socle` (sur un socle au milieu), `plafond` (suspendue) ;
- les couleurs, le sol et les bancs viennent du décor de la salle ;
- une salle sans œuvre affiche un chevalet « Salle en préparation ».

Une œuvre ajoutée dans `oeuvres/` apparaît donc aussi dans la visite, sans
rien changer dans `composants/visite/`.

Commandes : clic pour prendre la souris, ZQSD / WASD ou flèches pour marcher,
Maj pour presser le pas, E pour voir une œuvre de près, 1 à 6 pour changer de
salle, Échap pour libérer la souris. Sur téléphone : manette en bas à gauche
et glisser pour regarder.

## Ajouter une œuvre

1. Créer `oeuvres/salle-N/mon-objet/` avec :
   - `Dessin.jsx` : le dessin, dans un `viewBox` de `0 0 240 330`, qui exporte `VIEWBOX` ;
   - `index.js` : la fiche (copier celle d'une autre œuvre de la salle).
2. L'importer dans `oeuvres/salle-N/index.js`.

En développement, le catalogue signale dans la console une fiche incomplète,
un identifiant en double, ou une année hors de la période de la salle.

## Ouvrir une nouvelle salle

1. Ajouter la salle dans `donnees/salles.js` (elle apparaît dans le plan,
   « en préparation » tant qu'elle est vide).
2. Créer `oeuvres/salle-N/index.js` et l'importer dans `oeuvres/index.js`.

## Conventions des dessins

- Chaque œuvre doit ressembler à un **objet qu'on mettrait dans un musée** :
  papier, laiton, bois, fonte, cire, marbre… Pas d'écran, de tableau noir
  façon interface ni d'élément « numérique » : l'idée moderne est traduite
  en objet ancien (une machine à écrire, un coffre, une fiche dans un cadre).
- Le trait marquant de l'objet reste visible sur le dessin lui-même, pas
  seulement dans le cartel (ex. : « Trop dangereux pour être publié »
  sur le socle de GPT-2).
- Les matières partagées viennent de la patine de la salle :
  `url(#patine)` (salles anciennes) ou `url(#s4-patine)`, `url(#s4-laiton)`,
  `url(#s4-marbre)`… (salles Belle Époque).
- Les identifiants propres à une œuvre sont préfixés par son nom (`nm-`, `gpt-`…).
- Les textes font au moins 5,5 unités, pour rester lisibles sur téléphone.
- Chaque animation a sa variante `prefers-reduced-motion`.
