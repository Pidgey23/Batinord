// Fonctions communes à toutes les pages :
// thème, menu mobile, sous-menu, header au défilement, bandeau urgence,
// apparitions, bouton flottant, numéros de téléphone.

const html = document.documentElement;
html.classList.add('js');
const tactile = html.classList.contains('tactile');
const reduitMouvement = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Thème clair / sombre (mémorisé) ---------- */
const boutonTheme = document.querySelector('[data-theme-toggle]');

function majLibelleTheme() {
  const sombre = html.dataset.theme === 'dark';
  boutonTheme?.setAttribute('aria-label', sombre ? 'Activer le mode clair' : 'Activer le mode sombre');
}

boutonTheme?.addEventListener('click', () => {
  html.dataset.theme = html.dataset.theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('theme', html.dataset.theme); } catch {}
  majLibelleTheme();
  document.dispatchEvent(new CustomEvent('theme-change', { detail: html.dataset.theme }));
});
majLibelleTheme();

/* ---------- Menu mobile ---------- */
const boutonMenu = document.querySelector('[data-menu-toggle]');
const nav = document.getElementById('nav');

function fermerMenu() {
  boutonMenu?.setAttribute('aria-expanded', 'false');
  boutonMenu?.setAttribute('aria-label', 'Ouvrir le menu');
  nav?.classList.remove('est-ouvert');
  document.body.classList.remove('menu-ouvert');
}

boutonMenu?.addEventListener('click', () => {
  const ouvert = boutonMenu.getAttribute('aria-expanded') === 'true';
  if (ouvert) return fermerMenu();
  boutonMenu.setAttribute('aria-expanded', 'true');
  boutonMenu.setAttribute('aria-label', 'Fermer le menu');
  nav.classList.add('est-ouvert');
  document.body.classList.add('menu-ouvert');
});

/* ---------- Sous-menu Services ---------- */
const boutonSousMenu = document.querySelector('[data-sous-menu]');
const sousMenu = boutonSousMenu?.nextElementSibling;

function basculerSousMenu(ouvrir) {
  boutonSousMenu?.setAttribute('aria-expanded', String(ouvrir));
}

boutonSousMenu?.addEventListener('click', () => {
  basculerSousMenu(boutonSousMenu.getAttribute('aria-expanded') !== 'true');
});

// Ouverture au survol sur ordinateur
const itemDeroulant = boutonSousMenu?.closest('.nav__item');
if (itemDeroulant && !tactile) {
  itemDeroulant.addEventListener('mouseenter', () => innerWidth > 1080 && basculerSousMenu(true));
  itemDeroulant.addEventListener('mouseleave', () => innerWidth > 1080 && basculerSousMenu(false));
}

// Fermeture au clic extérieur, à Échap et quand le focus sort
document.addEventListener('click', (e) => {
  if (itemDeroulant && !itemDeroulant.contains(e.target) && innerWidth > 1080) basculerSousMenu(false);
});
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (boutonSousMenu?.getAttribute('aria-expanded') === 'true') {
    basculerSousMenu(false);
    boutonSousMenu.focus();
  } else if (nav?.classList.contains('est-ouvert')) {
    fermerMenu();
    boutonMenu.focus();
  }
});
sousMenu?.addEventListener('focusout', (e) => {
  if (innerWidth > 1080 && !itemDeroulant.contains(e.relatedTarget)) basculerSousMenu(false);
});

/* ---------- Header au défilement ---------- */
const header = document.querySelector('[data-header]');
const majHeader = () => header?.classList.toggle('est-defile', scrollY > 24);
majHeader();
addEventListener('scroll', majHeader, { passive: true });

/* ---------- Bandeau urgence (fermé pour la session) ---------- */
const bandeau = document.querySelector('[data-bandeau-urgence]');
let bandeauFerme = false;
try { bandeauFerme = sessionStorage.getItem('bandeau-urgence') === 'ferme'; } catch {}
if (bandeau && !bandeauFerme) bandeau.hidden = false;
document.querySelector('[data-bandeau-fermer]')?.addEventListener('click', () => {
  bandeau.hidden = true;
  try { sessionStorage.setItem('bandeau-urgence', 'ferme'); } catch {}
});

/* ---------- Numéros : lien tel: seulement sur appareil tactile ---------- */
if (!tactile) {
  document.querySelectorAll('[data-tel]').forEach((lien) => lien.removeAttribute('href'));
}

/* ---------- Apparitions au défilement ---------- */
const aApparaitre = document.querySelectorAll('[data-apparition]');
if (reduitMouvement || !('IntersectionObserver' in window)) {
  aApparaitre.forEach((el) => el.classList.add('est-visible'));
} else {
  const obs = new IntersectionObserver((entrees) => {
    entrees.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add('est-visible');
        obs.unobserve(e.target);
      }
    });
  }, { rootMargin: '0px 0px -12% 0px' });
  aApparaitre.forEach((el) => obs.observe(el));
}

/* ---------- Bouton flottant : visible après le hero, caché près du pied de page ---------- */
const boutonFlottant = document.querySelector('[data-bouton-flottant]');
const pied = document.querySelector('.site-footer');
const ctaFinal = document.querySelector('.cta-final');
let piedVisible = false;

if (boutonFlottant && 'IntersectionObserver' in window) {
  new IntersectionObserver((entrees) => {
    piedVisible = entrees.some((e) => e.isIntersecting);
    majBoutonFlottant();
  }).observe(ctaFinal ?? pied);
}

function majBoutonFlottant() {
  const seuil = document.body.classList.contains('page-accueil') ? innerHeight * 0.7 : 200;
  boutonFlottant?.classList.toggle('est-visible', scrollY > seuil && !piedVisible);
}
addEventListener('scroll', majBoutonFlottant, { passive: true });
majBoutonFlottant();
