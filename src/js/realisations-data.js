// Outils partagés pour les chantiers (realisations.json) :
// chargement, balisage des photos et vignettes. Utilisé par les pages services
// et, plus tard, par la page Réalisations.

const BASE = import.meta.env.BASE_URL;

export async function chargerRealisations() {
  const rep = await fetch(`${BASE}data/realisations.json`);
  if (!rep.ok) throw new Error(`HTTP ${rep.status}`);
  return rep.json();
}

// <picture> AVIF + WebP en 3 tailles (même convention que le partial photo.hbs)
export function photoHtml(nom, alt, sizes = '(max-width: 760px) 100vw, 50vw') {
  const srcset = (ext) => [400, 800, 1200].map((w) => `${BASE}img/${nom}-${w}.${ext} ${w}w`).join(', ');
  return `<picture>
    <source type="image/avif" srcset="${srcset('avif')}" sizes="${sizes}">
    <source type="image/webp" srcset="${srcset('webp')}" sizes="${sizes}">
    <img src="${BASE}img/${nom}-800.webp" alt="${echapper(alt)}" width="1200" height="800" loading="lazy" decoding="async">
  </picture>`;
}

export function echapper(texte) {
  return String(texte).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

// Vignette de chantier : photo fondue + titre + commune · année · surface
export function vignetteHtml(r, { sizes } = {}) {
  return `<a class="chantier" href="${BASE}realisations.html?type=${r.type}&chantier=${r.id}">
    <div class="chantier__photo">${photoHtml(r.apres, r.alt, sizes)}</div>
    <h3 class="chantier__titre">${echapper(r.titre)}</h3>
    <p class="chantier__infos">${echapper(r.commune)} · ${r.annee} · ${echapper(r.surface)}</p>
  </a>`;
}
