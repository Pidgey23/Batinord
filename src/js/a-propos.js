// Page À propos : « le toit se construit ».
// Le dessin reste à l'écran ; chaque date qui passe le milieu de l'écran
// ajoute une pièce du toit (murs, charpente, lattes, isolant…).

const section = document.querySelector('[data-construction]');

if (section) {
  const etapes = [...section.querySelectorAll('.construction__etape')];
  const couches = [...section.querySelectorAll('.construction__couche')];
  const reduitMouvement = matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (reduitMouvement) {
    // Pas d'animation : dessin complet et toutes les dates lisibles
    couches.forEach((c) => c.classList.add('est-visible'));
    etapes.forEach((e) => e.classList.add('est-active'));
  } else {
    let derniere = -2;
    const maj = () => {
      const seuil = innerHeight * (innerWidth <= 760 ? 0.7 : 0.6);
      let active = -1;
      etapes.forEach((e, i) => {
        if (e.getBoundingClientRect().top < seuil) active = i;
      });
      if (active === derniere) return;
      derniere = active;
      etapes.forEach((e, i) => e.classList.toggle('est-active', i === active));
      couches.forEach((c) => c.classList.toggle('est-visible', Number(c.dataset.couche) <= active));
    };
    addEventListener('scroll', () => requestAnimationFrame(maj), { passive: true });
    addEventListener('resize', maj);
    maj();
  }
}
