// Chiffres animés : de 0 à la valeur cible avec requestAnimationFrame.
// Affichage direct si l'utilisateur préfère réduire les animations.

const format = new Intl.NumberFormat('fr-BE');

export function animerCompteurs(elements, duree = 1600) {
  const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;

  elements.forEach((el) => {
    const cible = Number(el.dataset.compteur);
    if (reduit) {
      el.textContent = format.format(cible);
      return;
    }
    const debut = performance.now();
    const pas = (t) => {
      const p = Math.min(1, (t - debut) / duree);
      const adouci = 1 - Math.pow(1 - p, 3);
      el.textContent = format.format(Math.round(cible * adouci));
      if (p < 1) requestAnimationFrame(pas);
    };
    requestAnimationFrame(pas);
  });
}
