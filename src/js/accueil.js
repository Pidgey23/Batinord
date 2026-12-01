import { initAvantApres } from './before-after.js';
import { animerCompteurs } from './counters.js';

const reduitMouvement = matchMedia('(prefers-reduced-motion: reduce)').matches;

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

const listeBandes = document.querySelector('[data-bandes]');
const bandes = listeBandes ? [...listeBandes.querySelectorAll('.bande')] : [];
let bandeOuverte = -1;

function ouvrirBande(index) {
  if (index === bandeOuverte) return;
  bandeOuverte = index;
  bandes.forEach((b, i) => b.classList.toggle('est-ouverte', i === index));
}

if (bandes.length) {
  const majBandes = () => {
    const r = listeBandes.getBoundingClientRect();
    const p = (innerHeight * 0.55 - r.top) / r.height;
    ouvrirBande(Math.min(bandes.length - 1, Math.max(0, Math.floor(p * bandes.length))));
  };
  addEventListener('scroll', () => requestAnimationFrame(majBandes), { passive: true });
  addEventListener('resize', majBandes);
  majBandes();

  bandes.forEach((b, i) => b.addEventListener('focus', () => ouvrirBande(i)));
}

const phrase = document.querySelector('[data-mots]');

if (phrase) {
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

const etapes = document.querySelectorAll('[data-etapes] .etape');
if (etapes.length && !reduitMouvement && 'IntersectionObserver' in window) {
  const obs = new IntersectionObserver((entrees) => {
    entrees.forEach((e) => e.target.classList.toggle('est-allume', e.isIntersecting || e.boundingClientRect.top < 0));
  }, { rootMargin: '0px 0px -38% 0px' });
  etapes.forEach((el) => obs.observe(el));
} else {
  etapes.forEach((el) => el.classList.add('est-allume'));
}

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

document.querySelectorAll('[data-avant-apres]').forEach(initAvantApres);

const estimateur = document.querySelector('[data-estimateur]');
if (estimateur) {
  new IntersectionObserver(([e], obs) => {
    if (!e.isIntersecting) return;
    obs.disconnect();
    import('./estimateur.js').then((m) => m.initEstimateur(estimateur));
  }, { rootMargin: '400px 0px' }).observe(estimateur);
}
