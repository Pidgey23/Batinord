// Page d'accueil : parallaxe du hero, bandes des services, phrase des chiffres,
// derniers chantiers, étapes, avis, et chargement à la demande du slider et de l'estimateur.

import { initAvantApres } from './before-after.js';
import { animerCompteurs } from './counters.js';

const reduitMouvement = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Hero : légère parallaxe de la photo ----------
   La photo descend moins vite que la page. Le décalage est plafonné à la hauteur du hero :
   ainsi, même après un saut de défilement (retour en haut), la photo est toujours à sa place. */
const hero = document.querySelector('[data-hero]');
const heroPhoto = hero?.querySelector('[data-hero-photo] img');

if (heroPhoto && !reduitMouvement) {
  let dernier = -1;
  const majParallaxe = () => {
    const decalage = Math.round(Math.min(scrollY, hero.offsetHeight) * 0.28);
    if (decalage === dernier) return;
    dernier = decalage;
    heroPhoto.style.setProperty('--parallaxe', `${decalage}px`);
  };
  addEventListener('scroll', () => requestAnimationFrame(majParallaxe), { passive: true });
  majParallaxe();
}

/* ---------- Services : la bande qui passe au centre de l'écran s'ouvre ---------- */
const listeBandes = document.querySelector('[data-bandes]');
const bandes = listeBandes ? [...listeBandes.querySelectorAll('.bande')] : [];
let bandeOuverte = -1;

function ouvrirBande(index) {
  if (index === bandeOuverte) return;
  bandeOuverte = index;
  bandes.forEach((b, i) => b.classList.toggle('est-ouverte', i === index));
}

if (bandes.length) {
  // La hauteur totale de la liste reste la même (toujours une seule bande ouverte) :
  // on peut donc lire la progression dans la liste sans effet de « yo-yo ».
  const majBandes = () => {
    const r = listeBandes.getBoundingClientRect();
    const p = (innerHeight * 0.55 - r.top) / r.height;
    ouvrirBande(Math.min(bandes.length - 1, Math.max(0, Math.floor(p * bandes.length))));
  };
  addEventListener('scroll', () => requestAnimationFrame(majBandes), { passive: true });
  addEventListener('resize', majBandes);
  majBandes();

  // Clavier : la bande qui reçoit le focus s'ouvre
  bandes.forEach((b, i) => b.addEventListener('focus', () => ouvrirBande(i)));
}

/* ---------- Chiffres : chaque mot s'allume au fil du défilement ---------- */
const phrase = document.querySelector('[data-mots]');

if (phrase) {
  // Découpe le texte en mots ; les nombres (strong) restent un seul bloc
  const morceaux = [];
  [...phrase.childNodes].forEach((noeud) => {
    if (noeud.nodeType === Node.TEXT_NODE) {
      const frag = document.createDocumentFragment();
      noeud.textContent.split(/(\s+)/).forEach((partie) => {
        if (!partie) return;
        if (/^\s+$/.test(partie)) return frag.append(' ');
        const span = document.createElement('span');
        span.className = 'mot';
        span.textContent = partie;
        frag.append(span);
        morceaux.push(span);
      });
      noeud.replaceWith(frag);
    } else if (noeud.nodeType === Node.ELEMENT_NODE) {
      noeud.classList.add('mot');
      morceaux.push(noeud);
    }
  });

  if (reduitMouvement) {
    morceaux.forEach((m) => m.classList.add('est-allume'));
  } else {
    let compteursLances = false;
    const majPhrase = () => {
      const r = phrase.getBoundingClientRect();
      // 0 quand la phrase entre par le bas, 1 quand son bas atteint le milieu de l'écran
      const debut = innerHeight * 0.85;
      const fin = innerHeight * 0.45;
      const p = Math.min(1, Math.max(0, (debut - r.top) / (debut - fin + r.height * 0.6)));
      const n = Math.round(p * morceaux.length);
      morceaux.forEach((m, i) => m.classList.toggle('est-allume', i < n));
      if (!compteursLances && p > 0.05) {
        compteursLances = true;
        animerCompteurs(phrase.querySelectorAll('[data-compteur]'));
      }
    };
    addEventListener('scroll', () => requestAnimationFrame(majPhrase), { passive: true });
    majPhrase();
  }
}

/* ---------- Derniers chantiers : la photo suit la ligne survolée ou focalisée ---------- */
const recents = document.querySelector('[data-recents]');

if (recents) {
  const lignes = [...recents.querySelectorAll('[data-recent]')];
  const vues = [...recents.querySelectorAll('.recents__vue')];
  const activer = (i) => {
    lignes.forEach((l, j) => l.classList.toggle('est-actif', j === i));
    vues.forEach((v, j) => v.classList.toggle('est-actif', j === i));
  };
  lignes.forEach((l, i) => {
    l.addEventListener('mouseenter', () => activer(i));
    l.addEventListener('focus', () => activer(i));
  });
}

/* ---------- Étapes : s'allument quand elles passent le milieu de l'écran ---------- */
const etapes = document.querySelectorAll('[data-etapes] .etape');
if (etapes.length && !reduitMouvement && 'IntersectionObserver' in window) {
  const obs = new IntersectionObserver((entrees) => {
    entrees.forEach((e) => e.target.classList.toggle('est-allume', e.isIntersecting || e.boundingClientRect.top < 0));
  }, { rootMargin: '0px 0px -38% 0px' });
  etapes.forEach((el) => obs.observe(el));
} else {
  etapes.forEach((el) => el.classList.add('est-allume'));
}

/* ---------- Avis : un à la fois, ~3,5 s chacun, flèche suivant ---------- */
const avis = document.querySelector('[data-avis]');

if (avis) {
  const items = [...avis.querySelectorAll('.avis__item')];
  const courant = avis.querySelector('[data-avis-courant]');
  const barre = avis.querySelector('[data-avis-barre]');
  const DUREE = 3500;
  let index = 0;
  let debut = 0;
  let visible = false;
  avis.querySelector('[data-avis-total]').textContent = items.length;

  const afficher = (i) => {
    items[index].classList.remove('est-actif');
    index = (i + items.length) % items.length;
    items[index].classList.add('est-actif');
    courant.textContent = index + 1;
    debut = performance.now();
  };

  avis.querySelector('[data-avis-suivant]').addEventListener('click', () => afficher(index + 1));

  if (!reduitMouvement) {
    // La barre suit exactement le temps restant de l'avis affiché
    const boucle = (t) => {
      if (visible) {
        const p = (t - debut) / DUREE;
        if (p >= 1) afficher(index + 1);
        barre.style.transform = `scaleX(${Math.min(1, Math.max(0, p))})`;
      }
      requestAnimationFrame(boucle);
    };
    new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) debut = performance.now();
    }, { threshold: 0.4 }).observe(avis);
    requestAnimationFrame(boucle);
  } else {
    barre.parentElement.hidden = true;
  }
}

/* ---------- Slider avant / après ---------- */
document.querySelectorAll('[data-avant-apres]').forEach(initAvantApres);

/* ---------- Estimateur : chargé seulement quand on s'en approche ---------- */
const estimateur = document.querySelector('[data-estimateur]');
if (estimateur) {
  new IntersectionObserver(([e], obs) => {
    if (!e.isIntersecting) return;
    obs.disconnect();
    import('./estimateur.js').then((m) => m.initEstimateur(estimateur));
  }, { rootMargin: '400px 0px' }).observe(estimateur);
}
