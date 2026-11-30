// Pages services : parallaxe douce de la photo du hero
// et chantiers du même type tirés de realisations.json.

import { chargerRealisations, vignetteHtml } from './realisations-data.js';

const reduitMouvement = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Parallaxe : la photo glisse un peu moins vite que la page ---------- */
const photo = document.querySelector('[data-parallaxe] picture');
if (photo && !reduitMouvement) {
  let enAttente = false;
  const maj = () => {
    enAttente = false;
    const r = photo.parentElement.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    photo.style.transform = `translate3d(0, ${(r.top - innerHeight / 2) * -0.12}px, 0)`;
  };
  addEventListener('scroll', () => {
    if (!enAttente) { enAttente = true; requestAnimationFrame(maj); }
  }, { passive: true });
  maj();
}

/* ---------- Chantiers du même type ---------- */
const zone = document.querySelector('[data-realisations]');
if (zone) {
  const type = zone.dataset.realisations;
  const max = Number(zone.dataset.max) || 3;
  chargerRealisations()
    .then((toutes) => {
      const choix = toutes
        .filter((r) => r.type === type)
        // Le chantier « vedette » (belle photo d'ensemble) d'abord, puis les plus récents
        .sort((a, b) => (b.vedette === true) - (a.vedette === true) || b.annee - a.annee)
        .slice(0, max);
      if (!choix.length) {
        zone.closest('section').hidden = true;
        return;
      }
      zone.dataset.nombre = choix.length;
      zone.innerHTML = choix
        .map((r, i) => vignetteHtml(r, { sizes: i === 0 ? '(max-width: 900px) 100vw, 60vw' : '(max-width: 900px) 100vw, 35vw' }))
        .join('');
    })
    .catch(() => { zone.closest('section').hidden = true; });
}
