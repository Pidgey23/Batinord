# Bâti'Nord Toitures & Façades

Site vitrine d'une entreprise familiale de toiture et façade (fictive) à Tournai.
Projet n°2 du portfolio : site statique multi-pages construit avec Vite, hébergé gratuitement sur GitHub Pages.

> ⚠️ **Projet démo, entreprise fictive.** Noms, adresse, téléphone, numéro BCE, avis, chantiers et prix sont inventés.

**Voir le site :** https://pidgey23.github.io/Batinord/

## Le brief

Bâti'Nord existe depuis 2008 : Marc, Julie et six couvreurs qui travaillent dans un rayon de 40 km autour de Tournai.
Tuiles et ardoises, toitures plates, zinguerie, isolation, façades, et un service d'urgence après tempête.
**Objectif :** inspirer confiance, montrer des chantiers réels et transformer la visite en demande de devis,
surtout sur mobile, où le client appelle souvent depuis son jardin, la tête levée vers le toit.

## Fonctionnalités

- **Hero « plans de chantier »** : quatre photos en coupes franches, synchronisées avec le mot du titre qui roule
  (« Votre *toit* / *façade* / *gouttière* / *grenier* entre de bonnes mains »). Segments cliquables, pause hors écran.
- **Services en bandes** : la bande qui passe au centre de l'écran s'ouvre et dévoile sa photo, sans rangée de cartes identiques.
- **Devis en 4 étapes** : travaux, projet, adresse du chantier, coordonnées, puis récapitulatif modifiable.
  Validation à chaque étape, **brouillon sauvegardé** (`localStorage`), vérification de la commune dans la zone d'intervention,
  pré-remplissage depuis l'URL (depuis l'estimateur ou une page service).
  → *Mode démo par défaut ; il suffit de renseigner l'identifiant Formspree dans `src/js/devis.js` pour recevoir les demandes.*
- **Estimateur « votre budget en 30 secondes »** : une phrase à compléter (type de toiture, surface, matériau)
  qui calcule une fourchette à partir de `public/data/tarifs.json`. Chargé seulement quand on s'en approche.
- **Réalisations filtrables** par type de travaux et par commune, filtres synchronisés avec l'URL,
  fiche détaillée dans une fenêtre `<dialog>` native. Les chantiers viennent de `public/data/realisations.json`.
- **Slider avant / après** au pointeur, au doigt et au clavier.
- **Six pages services générées** depuis un seul fichier (`services.data.js`) : prestations, signes qui doivent alerter, matériaux, chantiers liés, FAQ.
  La page Urgences ajoute les bons gestes en attendant l'intervention.
- **Page À propos « le toit se construit »** : un schéma de toiture qui se monte couche par couche au fil du défilement.
- **Primes & TVA** : TVA à 6 %, primes wallonnes, aide au dossier.
- **Carte Leaflet** + OpenStreetMap, sans clé API, avec le rayon d'intervention ; version sombre en mode nuit.
- **Mobile d'abord** : barre « Appeler / Devis » fixée en bas, liens `tel:` uniquement sur écran tactile, bandeau urgence.
- **Mode sombre** mémorisé, animations désactivées avec `prefers-reduced-motion`.
- **SEO** : title/description uniques, Open Graph, JSON-LD (`RoofingContractor`, `Service`, `FAQPage`, `BreadcrumbList`),
  `sitemap.xml` généré au build, `robots.txt`.
- **Performances** : images AVIF + WebP en plusieurs tailles (`srcset`) générées par un script `sharp`,
  icônes Lucide en sprite SVG, 2 familles de polices (Barlow Condensed, Source Sans 3), Leaflet chargé à la demande.

## Technologies

HTML, CSS et JavaScript vanilla (modules ES), **Vite** en multi-pages avec partiels **Handlebars**
(header, footer, champs de formulaire… écrits une seule fois). Services gratuits : Leaflet + OpenStreetMap, Formspree, GitHub Pages.

## Lancer le projet

```bash
npm install
npm run dev       # serveur local : http://localhost:5173/Batinord/
npm run build     # site final dans dist/
npm run images    # régénère les images optimisées depuis img-src/
```

Le déploiement est automatique : chaque push sur `main` construit le site et le publie sur GitHub Pages
(`.github/workflows/deploy.yml`).

## Crédits

Photos [Unsplash](https://unsplash.com) (détail dans `public/img/CREDITS.md`), icônes [Lucide](https://lucide.dev),
polices Google Fonts, carte © OpenStreetMap.
