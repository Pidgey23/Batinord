// Données communes à toutes les pages (injectées dans les partials Handlebars)
// et métadonnées propres à chaque page (titre, description, lien actif).

import { readFileSync } from 'node:fs';
import { services } from './services.data.js';

const lireJson = (chemin) => JSON.parse(readFileSync(new URL(chemin, import.meta.url), 'utf8'));
const donneesCommunes = lireJson('./public/data/communes.json');
const photos = lireJson('./scripts/photos.json');
const tarifs = lireJson('./public/data/tarifs.json');
const realisations = lireJson('./public/data/realisations.json');

// Prix d'appel « dès … » de chaque métier : le moins cher de ses matériaux (TVAC, indicatif)
const prixDes = Object.fromEntries(
  Object.entries(tarifs).map(([type, t]) => [type, `dès ${Math.min(...Object.values(t.materiaux).map((m) => m.min))} €/${t.unite}`]),
);

// Derniers chantiers de l'accueil : les plus récents, un seul par type de travaux
const nomsTypes = { toiture: 'Toiture', 'toiture-plate': 'Toiture plate', zinguerie: 'Zinguerie', isolation: 'Isolation', facade: 'Façade' };
const chantiersRecents = [...realisations]
  .sort((a, b) => b.annee - a.annee)
  .filter((r, i, t) => t.findIndex((x) => x.type === r.type) === i)
  .map((r) => ({ ...r, nomType: nomsTypes[r.type] }));

export const site = {
  nom: "Bâti'Nord",
  url: 'https://pidgey23.github.io/Batinord/',
  telephone: '069 00 00 00',
  telephoneLien: '+3269000000',
  email: 'contact@batinord-demo.be',
  rue: 'Chaussée de Willemeau 214',
  codePostal: '7500',
  ville: 'Tournai',
  bce: '0000.000.000',
  horaires: 'Lun. à ven. 7 h 30 – 17 h 30',
  annee: new Date().getFullYear(),
  note: '4,9',
  nbAvis: 87,
  prixDes,
  // Un avis court posé à côté de chaque appel à l'action, choisi selon le métier de la page
  avisCourts: {
    defaut: { texte: 'Le devis était le plus détaillé des trois que nous avions demandés. Et la facture finale correspondait au centime près.', auteur: 'Olivier et Sarah V., Ath' },
    toiture: { texte: 'Chantier propre, équipe ponctuelle, et Julie nous a aidés à monter le dossier de primes.', auteur: 'Jean-Marc L., Péruwelz' },
    'toiture-plate': { texte: 'Plus une goutte dans l’annexe depuis deux hivers. Pose rapide, finitions nettes.', auteur: 'Karim E., Mouscron' },
    zinguerie: { texte: 'Tout a été remplacé en zinc en deux jours, sans une trace dans le jardin.', auteur: 'Nadia B., Antoing' },
    facade: { texte: 'La façade a retrouvé sa couleur d’origine. Les voisins nous ont demandé votre numéro.', auteur: 'Christine M., Tournai' },
    urgence: { texte: 'Une fuite un dimanche soir, une bâche posée le lundi matin et le toit refait trois semaines plus tard.', auteur: 'Martine D., Mouscron' },
  },
  services: [
    { slug: 'toiture', nom: 'Toitures tuiles & ardoises' },
    { slug: 'toiture-plate', nom: 'Toitures plates' },
    { slug: 'zinguerie', nom: 'Zinguerie & gouttières' },
    { slug: 'isolation', nom: 'Isolation de toiture' },
    { slug: 'facade', nom: 'Façades' },
    { slug: 'urgence', nom: 'Urgences intempéries' },
  ],
};

// Clé = chemin de la page depuis la racine du projet
export const pages = {
  '/index.html': {
    titre: "Couvreur à Tournai : toitures, isolation et façades | Bâti'Nord",
    description: "Bâti'Nord, couvreur à Tournai depuis 2008 : toitures en tuiles et ardoises, toitures plates, zinguerie, isolation et façades. Devis gratuit sous 48 h, à 40 km autour de Tournai.",
    actif: 'accueil',
    accueil: true,
    chantiers: chantiersRecents,
  },
  '/devis.html': {
    titre: "Devis gratuit toiture et façade à Tournai | Bâti'Nord",
    description: "Demandez votre devis gratuit en 2 minutes : toiture, toiture plate, zinguerie, isolation ou façade. Réponse sous 48 h, visite et métré gratuits autour de Tournai.",
    actif: 'devis',
    devis: true,
  },
  '/realisations.html': {
    titre: "Nos réalisations : toitures, isolation et façades autour de Tournai | Bâti'Nord",
    description: "Découvrez nos chantiers de toiture, zinguerie, isolation et façade à Tournai, Mouscron, Ath, Péruwelz et environs, avec photos avant / après.",
    actif: 'realisations',
  },
  '/primes-tva.html': {
    titre: "TVA 6 % et primes pour rénover sa toiture en Wallonie | Bâti'Nord",
    description: "TVA à 6 % pour la rénovation d'un logement de plus de 10 ans, primes régionales en Wallonie : nos explications simples et notre aide pour constituer votre dossier.",
    actif: 'primes',
    urlPrimes: 'https://energie.wallonie.be/home/soutiens-financiers/particuliers/primes-pour-la-renovation.html',
  },
  '/a-propos.html': {
    titre: "Bâti'Nord, entreprise familiale de toiture à Tournai depuis 2008",
    description: "Marc et Julie Delvaux et leur équipe de six couvreurs : l'histoire de Bâti'Nord, nos garanties (RC décennale) et nos engagements pour un chantier propre.",
    actif: 'apropos',
  },
  '/contact.html': {
    titre: "Contact et zone d'intervention : couvreur à Tournai | Bâti'Nord",
    description: "Appelez Bâti'Nord au 069 00 00 00 ou passez au dépôt de Tournai. Nous intervenons à 40 km autour de Tournai : Mouscron, Ath, Péruwelz, Leuze, Antoing…",
    actif: 'contact',
    communes: donneesCommunes.communes
      .filter((c) => c.km <= donneesCommunes.rayonKm)
      // Les sections de Tournai (CP 7501 à 7548) sont résumées par « Tournai »
      .filter((c) => !(c.cp.startsWith('75') && c.cp !== '7500') && !['Ere', 'Saint-Maur'].includes(c.nom))
      .map((c) => c.nom)
      .filter((nom, i, t) => t.indexOf(nom) === i)
      .sort((a, b) => a.localeCompare(b, 'fr')),
  },
  '/mentions.html': {
    titre: "Mentions légales | Bâti'Nord",
    description: "Mentions légales, protection des données et crédits du site de démonstration Bâti'Nord (entreprise fictive).",
    actif: 'mentions',
    photos,
  },
  '/404.html': {
    titre: "Page introuvable | Bâti'Nord",
    description: "Cette page n'existe pas ou plus.",
    actif: '404',
  },
};

/* ---------- Pages services : générées depuis services.data.js ---------- */

// Sérialise du JSON-LD sans risque de fermer la balise <script>
const jsonld = (obj) => JSON.stringify(obj, null, 2).replace(/</g, '\\u003c');
const sansBalises = (html) => html.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ');

for (const s of Object.values(services)) {
  const url = `${site.url}services/${s.slug}.html`;
  pages[`/services/${s.slug}.html`] = {
    titre: s.metaTitre,
    description: s.metaDescription,
    actif: 'services',
    service: s,
    jsonld: jsonld([
      {
        '@context': 'https://schema.org',
        '@type': 'Service',
        name: s.nomLong,
        description: s.metaDescription,
        url,
        serviceType: s.nomLong,
        areaServed: { '@type': 'GeoCircle', geoMidpoint: { '@type': 'GeoCoordinates', latitude: 50.6056, longitude: 3.3878 }, geoRadius: '40000' },
        provider: {
          '@type': 'RoofingContractor',
          name: "Bâti'Nord Toitures & Façades",
          url: site.url,
          telephone: site.telephoneLien,
          address: { '@type': 'PostalAddress', streetAddress: site.rue, postalCode: site.codePostal, addressLocality: site.ville, addressCountry: 'BE' },
        },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Accueil', item: site.url },
          { '@type': 'ListItem', position: 2, name: 'Services', item: `${site.url}#services` },
          { '@type': 'ListItem', position: 3, name: s.nomLong, item: url },
        ],
      },
      {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: s.faq.map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: sansBalises(f.r) },
        })),
      },
    ]),
  };
}
