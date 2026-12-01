// Page Devis : choix entre le rappel express (3 champs) et la demande détaillée (4 étapes),
// validation et envoi du rappel express.

import { FORMSPREE, REGLES, envoyer, brouillonUtile } from './envoi.js';

const reduitMouvement = matchMedia('(prefers-reduced-motion: reduce)').matches;
const boutonsModes = [...document.querySelectorAll('[data-mode]')];
const panneaux = [...document.querySelectorAll('[data-panneau]')];
const rappel = document.querySelector('[data-rappel]');

/* ---------- Choix du mode ---------- */
function choisirMode(mode, { focus = false } = {}) {
  boutonsModes.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
  panneaux.forEach((p) => { p.hidden = p.dataset.panneau !== mode; });
  if (focus) {
    const titre = document.querySelector(`[data-panneau="${mode}"] .etape-form:not([hidden]) h2, [data-panneau="${mode}"] h2`);
    titre?.focus({ preventScroll: true });
  }
}

boutonsModes.forEach((b) => b.addEventListener('click', () => choisirMode(b.dataset.mode, { focus: true })));

// Venu d'une page service ou de l'estimateur (?type=…), ou brouillon en cours : demande détaillée
let brouillonEnCours = false;
try { brouillonEnCours = brouillonUtile(JSON.parse(localStorage.getItem('batinord-devis'))?.valeurs); } catch {}
const parametres = new URLSearchParams(location.search);
choisirMode(parametres.has('type') || parametres.has('estimation') || brouillonEnCours ? 'detail' : 'express');

/* ---------- Validation ---------- */
const champs = {
  nom: rappel.elements.rappel_nom,
  telephone: rappel.elements.rappel_telephone,
};
const groupeBesoin = document.getElementById('grp-rappel_besoin');

function afficherErreur(cible, idErreur, message) {
  const p = document.getElementById(idErreur);
  cible.setAttribute('aria-invalid', String(Boolean(message)));
  p.textContent = message;
  p.hidden = !message;
}

function verifier() {
  const erreurs = [];
  const nom = champs.nom.value.trim();
  afficherErreur(champs.nom, 'err-rappel_nom', nom ? '' : champs.nom.dataset.erreur);
  if (!nom) erreurs.push(champs.nom);

  const tel = champs.telephone.value.trim();
  const telOk = tel && REGLES.tel(tel);
  afficherErreur(champs.telephone, 'err-rappel_telephone', telOk ? '' : champs.telephone.dataset.erreur);
  if (!telOk) erreurs.push(champs.telephone);

  const besoin = rappel.querySelector('[name="rappel_besoin"]:checked');
  afficherErreur(groupeBesoin, 'err-rappel_besoin', besoin ? '' : groupeBesoin.dataset.erreur);
  if (!besoin) erreurs.push(groupeBesoin.querySelector('input'));

  return erreurs;
}

// L'erreur disparaît dès que le champ est corrigé
rappel.addEventListener('input', () => {
  if (rappel.querySelector('[aria-invalid="true"]')) verifier();
});
rappel.addEventListener('change', () => {
  if (rappel.querySelector('[aria-invalid="true"]')) verifier();
});

/* ---------- Envoi ---------- */
rappel.addEventListener('submit', async (e) => {
  e.preventDefault();
  const erreurs = verifier();
  if (erreurs.length) {
    erreurs[0].focus();
    return;
  }

  const bouton = rappel.querySelector('[type="submit"]');
  const erreurEnvoi = rappel.querySelector('[data-rappel-erreur]');
  erreurEnvoi.hidden = true;
  bouton.setAttribute('aria-busy', 'true');
  bouton.disabled = true;

  const donnees = new FormData();
  donnees.append('demande', 'Rappel express');
  donnees.append('nom', champs.nom.value.trim());
  donnees.append('telephone', champs.telephone.value.trim());
  donnees.append('travaux', rappel.querySelector('[name="rappel_besoin"]:checked').value);

  try {
    await envoyer(donnees);
    confirmer();
  } catch {
    erreurEnvoi.textContent = `L'envoi n'a pas abouti. Vérifiez votre connexion et réessayez, ou appelez-nous au ${document.querySelector('.devis__tel .tel-lien')?.textContent ?? ''}.`;
    erreurEnvoi.hidden = false;
  } finally {
    bouton.removeAttribute('aria-busy');
    bouton.disabled = false;
  }
});

// Même écran de confirmation que la demande détaillée
function confirmer() {
  const prenom = champs.nom.value.trim().split(/\s+/)[0];
  const confirmation = document.querySelector('[data-confirmation]');
  confirmation.querySelector('[data-confirmation-nom]').textContent = prenom ? ` ${prenom}` : '';
  confirmation.querySelector('.confirmation__demo').hidden = Boolean(FORMSPREE);
  document.querySelector('[data-modes]').hidden = true;
  panneaux.forEach((p) => { p.hidden = true; });
  confirmation.hidden = false;
  document.querySelector('.devis__form-zone').scrollIntoView({ behavior: reduitMouvement ? 'auto' : 'smooth', block: 'start' });
  confirmation.querySelector('h2').focus({ preventScroll: true });
}
