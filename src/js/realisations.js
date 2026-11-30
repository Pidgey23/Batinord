// Page Réalisations : grille générée depuis realisations.json,
// filtres combinés (type + commune) reflétés dans l'URL,
// fiche de détail (<dialog>) avec slider avant / après.

import { chargerRealisations, photoHtml, echapper } from './realisations-data.js';
import { initAvantApres } from './before-after.js';

const BASE = import.meta.env.BASE_URL;
const reduitMouvement = matchMedia('(prefers-reduced-motion: reduce)').matches;

const TYPES = {
  toiture: 'Toiture',
  'toiture-plate': 'Toiture plate',
  zinguerie: 'Zinguerie',
  isolation: 'Isolation',
  facade: 'Façade',
};

// Rythme de la grille irrégulière (répété tous les 6 chantiers)
const RYTHME = ['grand', '', 'haut', '', '', 'large'];

const galerie = document.querySelector('[data-galerie]');
const vide = document.querySelector('[data-vide]');
const compteur = document.querySelector('[data-compteur]');
const boutonsType = [...document.querySelectorAll('[data-filtre-types] .filtre')];
const selCommune = document.querySelector('[data-filtre-commune]');

const fiche = document.querySelector('[data-fiche]');
const ficheMedia = fiche.querySelector('[data-fiche-media]');

let tous = [];
let visibles = [];
let indexFiche = -1;
let declencheur = null;

/* ==========================================================
   État des filtres <-> URL
   ========================================================== */

const filtres = { type: '', commune: '' };

function lireUrl() {
  const p = new URLSearchParams(location.search);
  filtres.type = TYPES[p.get('type')] ? p.get('type') : '';
  filtres.commune = p.get('commune') ?? '';
  return p.get('chantier');
}

function ecrireUrl(chantier) {
  const p = new URLSearchParams();
  if (filtres.type) p.set('type', filtres.type);
  if (filtres.commune) p.set('commune', filtres.commune);
  if (chantier) p.set('chantier', chantier);
  const qs = p.toString();
  history.replaceState(null, '', qs ? `?${qs}` : location.pathname);
}

/* ==========================================================
   Grille
   ========================================================== */

function vignette(r, i) {
  const forme = RYTHME[i % RYTHME.length];
  const grand = forme === 'grand' || forme === 'large';
  return `<li class="real${forme ? ` real--${forme}` : ''}">
    <button type="button" class="real__bouton" data-chantier="${r.id}" aria-haspopup="dialog">
      <span class="real__photo">${photoHtml(r.apres, r.alt, grand ? '(max-width: 760px) 100vw, 66vw' : '(max-width: 760px) 100vw, 33vw')}</span>
      <span class="real__texte">
        <span class="real__titre">${echapper(r.titre)}</span>
        <span class="real__infos">${echapper(r.commune)} · ${r.annee}${r.avant ? ' · <span class="real__badge">Avant / après</span>' : ''}</span>
      </span>
    </button>
  </li>`;
}

function afficher() {
  visibles = tous.filter((r) => (!filtres.type || r.type === filtres.type) && (!filtres.commune || r.commune === filtres.commune));

  boutonsType.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.type === filtres.type)));
  selCommune.value = filtres.commune;

  const n = visibles.length;
  compteur.textContent = n === 0 ? 'Aucun chantier' : `${n} chantier${n > 1 ? 's' : ''}`;
  vide.hidden = n > 0;

  const rendu = () => {
    galerie.innerHTML = `<ul class="galerie__liste" role="list">${visibles.map(vignette).join('')}</ul>`;
    galerie.classList.remove('est-masquee');
  };

  // Fondu doux entre deux filtres
  if (reduitMouvement || !galerie.children.length) rendu();
  else {
    galerie.classList.add('est-masquee');
    setTimeout(rendu, 220);
  }
}

function remplirCommunes() {
  const communes = [...new Set(tous.map((r) => r.commune))].sort((a, b) => a.localeCompare(b, 'fr'));
  selCommune.append(...communes.map((c) => new Option(c, c)));
}

boutonsType.forEach((b) => b.addEventListener('click', () => {
  filtres.type = b.dataset.type;
  // Si la commune choisie n'a aucun chantier de ce type, on l'oublie
  if (filtres.commune && !tous.some((r) => r.commune === filtres.commune && (!filtres.type || r.type === filtres.type))) {
    filtres.commune = '';
  }
  ecrireUrl();
  afficher();
}));

selCommune.addEventListener('change', () => {
  filtres.commune = selCommune.value;
  ecrireUrl();
  afficher();
});

document.querySelector('[data-reinitialiser]').addEventListener('click', () => {
  filtres.type = '';
  filtres.commune = '';
  ecrireUrl();
  afficher();
});

galerie.addEventListener('click', (e) => {
  const bouton = e.target.closest('[data-chantier]');
  if (!bouton) return;
  declencheur = bouton;
  ouvrirFiche(visibles.findIndex((r) => r.id === bouton.dataset.chantier));
});

/* ==========================================================
   Fiche de détail
   ========================================================== */

function remplirFiche(r) {
  if (r.avant) {
    ficheMedia.innerHTML = `<div class="avant-apres" data-avant-apres>
      ${photoHtml(r.apres, `Après : ${r.alt}`, '(max-width: 900px) 100vw, 60vw').replace('<picture>', '<picture class="avant-apres__apres">')}
      ${photoHtml(r.avant, 'Avant les travaux', '(max-width: 900px) 100vw, 60vw').replace('<picture>', '<picture class="avant-apres__avant">')}
      <span class="avant-apres__etiquette avant-apres__etiquette--avant">Avant</span>
      <span class="avant-apres__etiquette avant-apres__etiquette--apres">Après</span>
      <span class="avant-apres__poignee" aria-hidden="true"></span>
      <input class="avant-apres__range" type="range" min="0" max="100" value="50" aria-label="Comparer avant et après : faites glisser pour révéler le chantier terminé">
    </div>`;
    initAvantApres(ficheMedia.querySelector('[data-avant-apres]'));
  } else {
    ficheMedia.innerHTML = `<div class="fiche__photo">${photoHtml(r.apres, r.alt, '(max-width: 900px) 100vw, 60vw')}</div>`;
  }

  // Images de la fiche : chargement immédiat
  ficheMedia.querySelectorAll('img').forEach((img) => { img.loading = 'eager'; });

  fiche.querySelector('[data-fiche-titre]').textContent = r.titre;
  fiche.querySelector('[data-fiche-description]').textContent = r.description;
  fiche.querySelector('[data-fiche-infos]').innerHTML = [
    ['Travaux', TYPES[r.type]],
    ['Commune', r.commune],
    ['Année', r.annee],
    [r.type === 'zinguerie' ? 'Longueur' : 'Surface', r.surface],
    ['Durée', r.duree],
  ].map(([l, v]) => `<div><dt>${l}</dt><dd>${echapper(v)}</dd></div>`).join('');
  fiche.querySelector('[data-fiche-devis]').href = `${BASE}devis.html?type=${r.type}`;
  fiche.querySelector('[data-fiche-position]').textContent = `${indexFiche + 1} / ${visibles.length}`;

  const seul = visibles.length < 2;
  fiche.querySelector('[data-fiche-precedent]').hidden = seul;
  fiche.querySelector('[data-fiche-suivant]').hidden = seul;
}

function ouvrirFiche(i) {
  if (i < 0) return;
  indexFiche = i;
  remplirFiche(visibles[i]);
  if (!fiche.open) {
    fiche.showModal();
    document.body.classList.add('fiche-ouverte');
  }
  fiche.querySelector('[data-fiche-fermer]').focus();
  ecrireUrl(visibles[i].id);
}

function naviguer(pas) {
  indexFiche = (indexFiche + pas + visibles.length) % visibles.length;
  remplirFiche(visibles[indexFiche]);
  ecrireUrl(visibles[indexFiche].id);
}

fiche.querySelector('[data-fiche-precedent]').addEventListener('click', () => naviguer(-1));
fiche.querySelector('[data-fiche-suivant]').addEventListener('click', () => naviguer(1));
fiche.querySelector('[data-fiche-fermer]').addEventListener('click', () => fiche.close());

// Clic sur le fond : fermeture
fiche.addEventListener('click', (e) => {
  if (e.target === fiche) fiche.close();
});

// Flèches du clavier (sauf sur le slider, qui les utilise)
fiche.addEventListener('keydown', (e) => {
  if (e.target.matches('input[type="range"]') || visibles.length < 2) return;
  if (e.key === 'ArrowRight') { e.preventDefault(); naviguer(1); }
  if (e.key === 'ArrowLeft') { e.preventDefault(); naviguer(-1); }
});

// Échap est géré nativement par <dialog> ; on nettoie à la fermeture
fiche.addEventListener('close', () => {
  document.body.classList.remove('fiche-ouverte');
  ecrireUrl();
  // Le focus revient sur la vignette ouverte
  const actuelle = visibles[indexFiche];
  const cible = (actuelle && galerie.querySelector(`[data-chantier="${actuelle.id}"]`)) || declencheur;
  cible?.focus();
});

/* ==========================================================
   Démarrage
   ========================================================== */

try {
  tous = (await chargerRealisations()).sort((a, b) => (b.vedette === true) - (a.vedette === true) || b.annee - a.annee);
} catch {
  compteur.textContent = 'Impossible de charger les chantiers pour le moment.';
}

if (tous.length) {
  remplirCommunes();
  const chantier = lireUrl();
  if (filtres.commune && !tous.some((r) => r.commune === filtres.commune)) filtres.commune = '';
  afficher();
  // Lien partagé vers un chantier précis : on ouvre sa fiche
  if (chantier) ouvrirFiche(visibles.findIndex((r) => r.id === chantier));
}
