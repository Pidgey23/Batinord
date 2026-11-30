// Slider avant / après : pointer events (souris + tactile) et clip-path.
// Un <input type="range"> invisible garde le contrôle accessible au clavier.

export function initAvantApres(conteneur) {
  const range = conteneur.querySelector('.avant-apres__range');
  let glisse = false;

  // Sans ça, le navigateur lance le glisser-déposer natif de l'image
  // et le slider s'arrête en plein mouvement
  conteneur.querySelectorAll('img').forEach((img) => { img.draggable = false; });
  conteneur.addEventListener('dragstart', (e) => e.preventDefault());

  const placer = (pourcent) => {
    const p = Math.min(100, Math.max(0, pourcent));
    conteneur.style.setProperty('--position', `${p}%`);
    range.value = String(Math.round(p));
  };

  const depuisPointeur = (e) => {
    const r = conteneur.getBoundingClientRect();
    placer(((e.clientX - r.left) / r.width) * 100);
  };

  conteneur.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault(); // pas de sélection de texte ni de glisser d'image
    glisse = true;
    conteneur.classList.add('est-actif');
    conteneur.setPointerCapture(e.pointerId);
    depuisPointeur(e);
  });

  conteneur.addEventListener('pointermove', (e) => {
    if (glisse) depuisPointeur(e);
  });

  const arreter = (e) => {
    glisse = false;
    conteneur.classList.remove('est-actif');
    if (conteneur.hasPointerCapture?.(e.pointerId)) conteneur.releasePointerCapture(e.pointerId);
  };
  conteneur.addEventListener('pointerup', arreter);
  conteneur.addEventListener('pointercancel', arreter);
  conteneur.addEventListener('lostpointercapture', () => {
    glisse = false;
    conteneur.classList.remove('est-actif');
  });

  // Clavier : flèches, Début / Fin (comportement natif du range)
  range.addEventListener('input', () => placer(Number(range.value)));

  placer(Number(range.value));
}
