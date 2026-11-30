// Estimateur de budget : type × surface × matériau → fourchette TVAC.
// Les prix viennent de public/data/tarifs.json (modifiable sans toucher au code).

const euros = new Intl.NumberFormat('fr-BE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
const arrondir = (n) => Math.round(n / 100) * 100;

export async function initEstimateur(racine) {
  const form = racine.querySelector('[data-estimateur-form]');
  const selType = form.elements.type;
  const champSurface = form.elements.surface;
  const selMateriau = form.elements.materiau;
  const unite = racine.querySelector('[data-est-unite]');
  const resultat = racine.querySelector('[data-est-resultat]');
  const lien = racine.querySelector('[data-est-lien]');
  const baseDevis = lien.getAttribute('href');

  let tarifs;
  try {
    const rep = await fetch(`${import.meta.env.BASE_URL}data/tarifs.json`);
    tarifs = await rep.json();
  } catch {
    resultat.textContent = "L'estimation est momentanément indisponible. Demandez directement votre devis gratuit.";
    return;
  }

  // Remplit la liste des matériaux selon le type de travaux
  const remplirMateriaux = () => {
    const type = tarifs[selType.value];
    selMateriau.replaceChildren(
      ...Object.entries(type.materiaux).map(([cle, m]) => new Option(m.libelle, cle)),
    );
    champSurface.value = type.surfaceDefaut;
    unite.textContent = type.unite;
  };

  const ajusterLargeur = () => {
    champSurface.style.width = `${Math.max(2, champSurface.value.length) + 1.2}ch`;
  };

  const calculer = () => {
    const type = tarifs[selType.value];
    const m = type.materiaux[selMateriau.value];
    const surface = Math.min(999, Math.max(type.min ?? 5, Number(champSurface.value) || 0));
    const bas = arrondir(surface * m.min + type.forfait[0]);
    const haut = arrondir(surface * m.max + type.forfait[1]);
    resultat.innerHTML = `Comptez entre <strong>${euros.format(bas)}</strong> et <strong>${euros.format(haut)}</strong> TVAC.`;
    // Pré-remplit le devis avec les choix de l'estimateur
    const params = new URLSearchParams({ type: selType.value, surface, materiau: selMateriau.value, estimation: `${bas}-${haut}` });
    lien.href = `${baseDevis}?${params}`;
    ajusterLargeur();
  };

  selType.addEventListener('change', () => { remplirMateriaux(); calculer(); });
  selMateriau.addEventListener('change', calculer);
  champSurface.addEventListener('input', calculer);
  champSurface.addEventListener('blur', () => {
    const type = tarifs[selType.value];
    champSurface.value = Math.min(999, Math.max(type.min ?? 5, Number(champSurface.value) || type.surfaceDefaut));
    calculer();
  });

  remplirMateriaux();
  calculer();
}
