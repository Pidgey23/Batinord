// Page d'accueil : hero « plans de chantier », bandes des services, phrase des chiffres,
// étapes, avis, et chargement à la demande du slider et de l'estimateur.

import { initAvantApres } from './before-after.js';
import { animerCompteurs } from './counters.js';

const reduitMouvement = matchMedia('(prefers-reduced-motion: reduce)').matches;
const tactile = document.documentElement.classList.contains('tactile');

/* ---------- Hero « plans de chantier » ----------
   Quatre plans en coupes franches (~2,8 s chacun) ; le mot du titre roule
   en même temps (toit → façade → gouttière → grenier). Les segments du haut
   suivent exactement le plan affiché et permettent d'y sauter.
   Pause quand le hero n'est pas visible ; plan fixe si l'animation est réduite. */
const hero = document.querySelector('[data-hero]');

if (hero) {
  const plans = [...hero.querySelectorAll('.hero__plan')];
  const segments = [...hero.querySelectorAll('[data-hero-segment]')];
  const mots = hero.querySelector('[data-hero-mots]');
  const DUREE = 2800;
  let plan = 0;
  let debut = performance.now();
  let visible = true;
  let tempsPause = 0;

  const placerMot = (n, anime = true) => {
    mots.style.transition = anime ? '' : 'none';
    mots.style.transform = `translateY(${-n * 0.95}em)`;
  };

  const montrer = (n) => {
    const suivant = (n + plans.length) % plans.length;
    plans[plan].classList.remove('est-actif');
    plans[suivant].classList.add('est-actif');
    // Du dernier plan au premier : le mot roule vers le « toit » placé en fin de liste, puis revient sans animation
    if (suivant === 0 && plan === plans.length - 1) {
      placerMot(plans.length);
      setTimeout(() => placerMot(0, false), 600);
    } else {
      placerMot(suivant);
    }
    plan = suivant;
    debut = performance.now();
  };

  segments.forEach((s, i) => s.addEventListener('click', () => montrer(i)));

  if (reduitMouvement) {
    segments.forEach((s, i) => s.firstElementChild.style.setProperty('--rempli', i === 0 ? 1 : 0));
  } else {
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !visible) debut += performance.now() - tempsPause;
      if (!e.isIntersecting) tempsPause = performance.now();
      visible = e.isIntersecting;
    }).observe(hero);

    const boucle = (t) => {
      if (visible && !document.hidden) {
        const p = (t - debut) / DUREE;
        if (p >= 1) montrer(plan + 1);
        segments.forEach((s, i) => {
          s.firstElementChild.style.setProperty('--rempli', i < plan ? 1 : i === plan ? Math.min(1, p) : 0);
        });
      }
      requestAnimationFrame(boucle);
    };
    requestAnimationFrame(boucle);
  }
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
