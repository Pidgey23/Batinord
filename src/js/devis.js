// Formulaire de devis en 4 étapes + récapitulatif.
// Validation par étape, brouillon dans localStorage, pré-remplissage depuis l'URL
// (?type=…&surface=…), vérification de la zone avec communes.json, envoi asynchrone.

// Laisser vide = mode démo (envoi simulé). Pour brancher Formspree :
// const FORMSPREE = 'https://formspree.io/f/votre-id';
const FORMSPREE = '';

const CLE_BROUILLON = 'batinord-devis';
const DUREE_BROUILLON = 30 * 24 * 3600 * 1000; // 30 jours
const NB_ETAPES = 4; // + le récapitulatif (index 4)
const TITRES = ['Quels travaux', 'Votre projet', 'Lieu du chantier', 'Vos coordonnées'];

const reduitMouvement = matchMedia('(prefers-reduced-motion: reduce)').matches;
const euros = new Intl.NumberFormat('fr-BE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });

const form = document.querySelector('[data-devis-form]');
const zoneForm = document.querySelector('.devis__form-zone');
const sections = [...form.querySelectorAll('[data-etape]')];
const boutonsEtapes = [...document.querySelectorAll('[data-aller]')];
const barre = document.querySelector('[data-barre]');
const annonce = document.querySelector('[data-annonce]');
const btnPrecedent = form.querySelector('[data-precedent]');
const btnSuivant = form.querySelector('[data-suivant]');
const btnEnvoyer = form.querySelector('[data-envoyer]');
const noteBrouillon = document.querySelector('[data-brouillon]');
const zoneMessage = form.querySelector('[data-zone]');
const listeCommunes = document.getElementById('liste-communes');

let etape = 0;
let etapeMax = 0;
let communes = { rayonKm: 40, communes: [] };

/* ==========================================================
   Outils
   ========================================================== */

// Un champ compte s'il n'est pas dans un bloc de type masqué (étape 2)
const pertinent = (el) => !el.closest('.bloc-type[hidden]');

const normaliser = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

const typesChoisis = () => [...form.querySelectorAll('[name="types"]:checked')].map((c) => c.value);

// Texte d'un libellé sans la mention « (facultatif) »
function texteLibelle(el) {
  const copie = el.cloneNode(true);
  copie.querySelectorAll('.champ__facultatif').forEach((s) => s.remove());
  return copie.textContent.replace(/\s+/g, ' ').trim();
}

const icone = (nom) => `<svg class="icon" aria-hidden="true"><use href="${import.meta.env.BASE_URL}img/icons.svg#i-${nom}" /></svg>`;

/* ==========================================================
   Blocs conditionnels (étape 2) et note urgence (étape 1)
   ========================================================== */

function majBlocs() {
  const types = typesChoisis();
  form.querySelectorAll('[data-bloc]').forEach((bloc) => {
    bloc.hidden = !types.includes(bloc.dataset.bloc);
  });
  form.querySelector('[data-note-urgence]').hidden = !types.includes('urgence');
}

/* ==========================================================
   Validation
   ========================================================== */

const REGLES = {
  email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v),
  tel: (v) => /^(\+|00)?[\d\s./-]+$/.test(v) && v.replace(/\D/g, '').length >= 9 && v.replace(/\D/g, '').length <= 13,
  code_postal: (v) => /^\d{4}$/.test(v),
};

function afficherErreur(cible, message) {
  const nom = cible.id?.replace(/^grp-/, '') || cible.name;
  const p = document.getElementById(`err-${nom}`);
  cible.setAttribute('aria-invalid', String(Boolean(message)));
  if (!p) return;
  p.textContent = message || '';
  p.hidden = !message;
}

// Renvoie le message d'erreur d'un champ, ou '' s'il est valide
function verifierChamp(input) {
  const v = input.value.trim();
  const message = input.dataset.erreur || 'Ce champ est obligatoire.';
  if (input.type === 'checkbox') return input.required && !input.checked ? message : '';
  if (!v) return input.required ? message : '';
  if (input.type === 'email' && !REGLES.email(v)) return message;
  if (input.type === 'tel' && !REGLES.tel(v)) return message;
  if (input.name === 'code_postal' && !REGLES.code_postal(v)) return message;
  if (input.type === 'number') {
    const n = Number(v);
    if (Number.isNaN(n) || (input.min && n < Number(input.min)) || (input.max && n > Number(input.max))) return message;
  }
  return '';
}

// Valide une étape ; renvoie la liste des éléments en erreur
function validerEtape(i) {
  const section = sections[i];
  const erreurs = [];

  section.querySelectorAll('fieldset[data-requis]').forEach((groupe) => {
    if (!pertinent(groupe)) return;
    const ok = groupe.querySelector('input:checked');
    afficherErreur(groupe, ok ? '' : groupe.dataset.erreur);
    if (!ok) erreurs.push(groupe);
  });

  section.querySelectorAll('.champ__input, input[type="checkbox"][required]').forEach((input) => {
    if (!pertinent(input)) return;
    const message = verifierChamp(input);
    afficherErreur(input, message);
    if (message) erreurs.push(input);
  });

  return erreurs;
}

// Efface l'erreur d'un champ dès qu'il est corrigé
form.addEventListener('input', (e) => effacerSiValide(e.target));
form.addEventListener('change', (e) => effacerSiValide(e.target));

function effacerSiValide(cible) {
  const groupe = cible.closest('fieldset[data-requis]');
  if (groupe && groupe.getAttribute('aria-invalid') === 'true' && groupe.querySelector('input:checked')) {
    afficherErreur(groupe, '');
  }
  if (cible.getAttribute?.('aria-invalid') === 'true' && !verifierChamp(cible)) afficherErreur(cible, '');
}

/* ==========================================================
   Navigation entre les étapes
   ========================================================== */

function allerA(n, { focus = true } = {}) {
  etape = n;
  etapeMax = Math.max(etapeMax, n);

  sections.forEach((s, i) => { s.hidden = i !== n; });

  boutonsEtapes.forEach((b, i) => {
    b.disabled = i > etapeMax;
    b.classList.toggle('est-faite', i <= etapeMax);
    if (i === n) b.setAttribute('aria-current', 'step');
    else b.removeAttribute('aria-current');
  });

  // La barre s'arrête sous le nom de l'étape affichée
  barre.style.transform = `scaleX(${Math.min(n + 1, NB_ETAPES) / NB_ETAPES})`;

  btnPrecedent.hidden = n === 0;
  btnSuivant.hidden = n === NB_ETAPES;
  btnEnvoyer.hidden = n !== NB_ETAPES;

  if (n === NB_ETAPES) construireRecap();
  if (n === 2) verifierZone();

  annonce.textContent = n === NB_ETAPES
    ? 'Récapitulatif de votre demande'
    : `Étape ${n + 1} sur ${NB_ETAPES} : ${TITRES[n]}`;

  if (focus) {
    zoneForm.scrollIntoView({ behavior: reduitMouvement ? 'auto' : 'smooth', block: 'start' });
    sections[n].querySelector('.etape-form__titre').focus({ preventScroll: true });
  }
  sauvegarder();
}

// Avance vers l'étape n en validant chaque étape franchie
function avancerVers(n) {
  for (let i = etape; i < n; i++) {
    const erreurs = validerEtape(i);
    if (erreurs.length) {
      if (i !== etape) allerA(i);
      signalerErreurs(erreurs);
      return false;
    }
  }
  allerA(n);
  return true;
}

function signalerErreurs(erreurs) {
  annonce.textContent = erreurs.length > 1
    ? `${erreurs.length} champs sont à compléter.`
    : 'Un champ est à compléter.';
  const premier = erreurs[0];
  const cible = premier.matches('fieldset') ? premier.querySelector('input') : premier;
  premier.scrollIntoView({ behavior: reduitMouvement ? 'auto' : 'smooth', block: 'center' });
  cible.focus({ preventScroll: true });
}

btnSuivant.addEventListener('click', () => avancerVers(etape + 1));
btnPrecedent.addEventListener('click', () => allerA(etape - 1));

boutonsEtapes.forEach((b, i) => b.addEventListener('click', () => {
  if (i < etape) allerA(i);
  else if (i > etape) avancerVers(i);
}));

// Changer les types met à jour les blocs de l'étape 2
form.addEventListener('change', (e) => {
  if (e.target.name === 'types') majBlocs();
});

/* ==========================================================
   Zone d'intervention (étape 3)
   ========================================================== */

async function chargerCommunes() {
  try {
    const rep = await fetch(`${import.meta.env.BASE_URL}data/communes.json`);
    communes = await rep.json();
    remplirListe(communes.communes);
  } catch {
    // Sans la liste, la vérification de zone est simplement ignorée
  }
}

function remplirListe(liste) {
  listeCommunes.replaceChildren(...liste.map((c) => new Option(`${c.nom}`, c.nom)));
}

function verifierZone() {
  const cp = form.elements.code_postal.value.trim();
  const nom = form.elements.commune.value.trim();
  if (!communes.communes.length || (!cp && !nom)) {
    zoneMessage.hidden = true;
    return;
  }

  const parCp = communes.communes.filter((c) => c.cp === cp);
  const trouvee = communes.communes.find((c) => normaliser(c.nom) === normaliser(nom))
    ?? (parCp.length && !nom ? parCp[0] : null);

  if (!trouvee) {
    if (!nom || !REGLES.code_postal(cp)) { zoneMessage.hidden = true; return; }
    zoneMessage.className = 'zone zone--hors';
    zoneMessage.innerHTML = `${icone('map-pin')}<p>Vous êtes hors de notre zone habituelle. <span>Envoyez quand même votre demande&nbsp;: selon le chantier, nous pouvons nous déplacer.</span></p>`;
  } else if (trouvee.km <= communes.rayonKm) {
    zoneMessage.className = 'zone';
    zoneMessage.innerHTML = `${icone('check')}<p>Bonne nouvelle, nous intervenons à ${trouvee.nom}. <span>À environ ${trouvee.km || 'moins de 5'}&nbsp;km de notre dépôt de Tournai.</span></p>`;
  } else {
    zoneMessage.className = 'zone zone--hors';
    zoneMessage.innerHTML = `${icone('map-pin')}<p>${trouvee.nom} est un peu au-delà de notre zone habituelle (${trouvee.km}&nbsp;km). <span>Contactez-nous quand même&nbsp;: pour un chantier important, nous nous déplaçons.</span></p>`;
  }
  zoneMessage.hidden = false;
}

form.elements.code_postal.addEventListener('input', () => {
  const champ = form.elements.code_postal;
  champ.value = champ.value.replace(/\D/g, '').slice(0, 4);
  const cp = champ.value;
  const parCp = communes.communes.filter((c) => c.cp === cp);
  remplirListe(parCp.length ? parCp : communes.communes);
  // Un seul résultat : on complète la commune
  const commune = form.elements.commune;
  if (parCp.length === 1 && !parCp.some((c) => normaliser(c.nom) === normaliser(commune.value))) {
    commune.value = parCp[0].nom;
    effacerSiValide(commune);
  }
  verifierZone();
});

form.elements.commune.addEventListener('input', () => {
  const trouvee = communes.communes.find((c) => normaliser(c.nom) === normaliser(form.elements.commune.value));
  const cp = form.elements.code_postal;
  if (trouvee && !cp.value) { cp.value = trouvee.cp; effacerSiValide(cp); }
  verifierZone();
});

/* ==========================================================
   Récapitulatif
   ========================================================== */

// Libellé + valeur lisible de chaque champ rempli d'un conteneur
function lignes(conteneur) {
  const resultat = [];
  conteneur.querySelectorAll('.champ').forEach((champ) => {
    if (!pertinent(champ) || champ.classList.contains('champ--rgpd') || champ.id === 'grp-types') return;
    const libelle = champ.querySelector('.champ__libelle');
    let valeur = '';
    if (champ.matches('fieldset')) {
      valeur = [...champ.querySelectorAll('input:checked')].map((i) => i.nextElementSibling.textContent.trim()).join(', ');
    } else {
      const input = champ.querySelector('.champ__input');
      const unite = champ.querySelector('.champ__unite')?.textContent ?? '';
      valeur = input.value.trim() ? `${input.value.trim()}${unite ? ` ${unite}` : ''}` : '';
    }
    if (valeur) resultat.push([texteLibelle(libelle), valeur]);
  });
  return resultat;
}

function creerBloc(titre, n, groupes) {
  const bloc = document.createElement('div');
  bloc.className = 'recap__bloc';
  const entete = document.createElement('div');
  entete.className = 'recap__entete';
  const h3 = document.createElement('h3');
  h3.className = 'recap__titre';
  h3.textContent = titre;
  const modifier = document.createElement('button');
  modifier.type = 'button';
  modifier.className = 'lien-fleche';
  modifier.textContent = 'Modifier';
  modifier.setAttribute('aria-label', `Modifier : ${titre}`);
  modifier.addEventListener('click', () => allerA(n));
  entete.append(h3, modifier);
  bloc.append(entete);

  groupes.forEach(([sousTitre, rangs]) => {
    if (!rangs.length) return;
    const dl = document.createElement('dl');
    dl.className = 'recap__liste';
    if (sousTitre) {
      const dt = document.createElement('dt');
      const dd = document.createElement('dd');
      dt.textContent = 'Pour';
      dd.textContent = sousTitre;
      dl.append(dt, dd);
    }
    rangs.forEach(([l, v]) => {
      const dt = document.createElement('dt');
      const dd = document.createElement('dd');
      dt.textContent = l;
      dd.textContent = v;
      dl.append(dt, dd);
    });
    bloc.append(dl);
  });
  return bloc;
}

function construireRecap() {
  const recap = form.querySelector('[data-recap]');
  const types = [...form.querySelectorAll('[name="types"]:checked')]
    .map((c) => c.parentElement.querySelector('.type__nom').textContent.trim());

  const projet = [];
  form.querySelectorAll('[data-bloc]:not([hidden])').forEach((bloc) => {
    projet.push([bloc.querySelector('.bloc-type__titre').textContent.trim(), lignes(bloc)]);
  });
  const estimation = form.elements.estimation.value;
  const communs = lignes(form.querySelector('.bloc-commun'));
  if (estimation) communs.unshift(['Estimation en ligne', estimation]);
  projet.push(['', communs]);

  const lieu = lignes(sections[2]);
  if (!zoneMessage.hidden) lieu.push(['Zone', zoneMessage.querySelector('p').firstChild.textContent.trim()]);

  recap.replaceChildren(
    creerBloc('Travaux', 0, [['', [['Type de travaux', types.join(', ')]]]]),
    creerBloc('Projet', 1, projet),
    creerBloc('Lieu', 2, [['', lieu]]),
    creerBloc('Coordonnées', 3, [['', lignes(sections[3])]]),
  );
}

/* ==========================================================
   Brouillon (localStorage)
   ========================================================== */

function lireValeurs() {
  const valeurs = {};
  [...form.elements].forEach((el) => {
    if (!el.name) return;
    if (el.type === 'checkbox' || el.type === 'radio') {
      valeurs[el.name] ??= [];
      if (el.checked) valeurs[el.name].push(el.value);
    } else {
      valeurs[el.name] = el.value;
    }
  });
  return valeurs;
}

function appliquerValeurs(valeurs) {
  [...form.elements].forEach((el) => {
    if (!el.name || !(el.name in valeurs)) return;
    const v = valeurs[el.name];
    if (el.type === 'checkbox' || el.type === 'radio') el.checked = v.includes(el.value);
    else el.value = v;
  });
}

let minuterie;
function sauvegarder() {
  clearTimeout(minuterie);
  minuterie = setTimeout(() => {
    try {
      localStorage.setItem(CLE_BROUILLON, JSON.stringify({ etape, etapeMax, valeurs: lireValeurs(), date: Date.now() }));
    } catch {}
  }, 250);
}

function lireBrouillon() {
  try {
    const b = JSON.parse(localStorage.getItem(CLE_BROUILLON));
    if (b && Date.now() - b.date < DUREE_BROUILLON) return b;
  } catch {}
  return null;
}

function effacerBrouillon() {
  clearTimeout(minuterie);
  try { localStorage.removeItem(CLE_BROUILLON); } catch {}
}

form.addEventListener('input', sauvegarder);
form.addEventListener('change', sauvegarder);

document.querySelector('[data-recommencer]').addEventListener('click', () => {
  effacerBrouillon();
  form.reset();
  form.querySelectorAll('[aria-invalid]').forEach((el) => afficherErreur(el, ''));
  form.elements.estimation.value = '';
  form.querySelector('[data-estimation]').hidden = true;
  noteBrouillon.hidden = true;
  zoneMessage.hidden = true;
  etapeMax = 0;
  majBlocs();
  allerA(0);
});

/* ==========================================================
   Pré-remplissage depuis l'URL (services, estimateur)
   ========================================================== */

const PREFIXES = { toiture: 'toiture', 'toiture-plate': 'plate', isolation: 'isolation', facade: 'facade', zinguerie: 'zinc' };
const MATERIAUX = {
  sarking: ['isolation_technique', 'exterieur'],
  'entre-chevrons': ['isolation_technique', 'interieur'],
  'nettoyage-hydrofuge': ['facade_travaux', 'nettoyage'],
  rejointoyage: ['facade_travaux', 'rejointoyage'],
  'isolation-crepi': ['facade_travaux', 'isolation'],
  zinc: ['zinc_elements', 'gouttieres'],
  'zinc-descentes': ['zinc_elements', 'descentes'],
};

function preRemplirDepuisUrl() {
  const params = new URLSearchParams(location.search);
  const type = params.get('type');
  const caseType = type && form.querySelector(`[name="types"][value="${CSS.escape(type)}"]`);
  if (!caseType) return false;
  caseType.checked = true;

  const prefixe = PREFIXES[type];
  const surface = params.get('surface');
  if (prefixe && surface) {
    const champ = form.elements[`${prefixe}_surface`] ?? form.elements[`${prefixe}_longueur`];
    if (champ) champ.value = surface;
  }

  const correspondance = MATERIAUX[params.get('materiau')];
  if (correspondance) {
    const [nom, valeur] = correspondance;
    const option = form.querySelector(`[name="${nom}"][value="${valeur}"]`);
    if (option) option.checked = true;
  }

  // Fourchette calculée par l'estimateur
  const [bas, haut] = (params.get('estimation') ?? '').split('-').map(Number);
  if (bas && haut) {
    const texte = `entre ${euros.format(bas)} et ${euros.format(haut)} TVAC`;
    form.elements.estimation.value = texte;
  }

  // On nettoie l'URL pour qu'un rechargement ne réapplique pas ces valeurs
  history.replaceState(null, '', location.pathname);
  return true;
}

function majEstimation() {
  const p = form.querySelector('[data-estimation]');
  const v = form.elements.estimation.value;
  p.hidden = !v;
  if (v) p.innerHTML = `${icone('check')}<span>Votre estimation en ligne&nbsp;: <strong></strong>. Nous l'affinerons lors de la visite.</span>`;
  if (v) p.querySelector('strong').textContent = v;
}

/* ==========================================================
   Envoi
   ========================================================== */

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  // Entrée dans un champ : on passe simplement à l'étape suivante
  if (etape < NB_ETAPES) return avancerVers(etape + 1);

  for (let i = 0; i < NB_ETAPES; i++) {
    const erreurs = validerEtape(i);
    if (erreurs.length) { allerA(i); signalerErreurs(erreurs); return; }
  }

  const erreurEnvoi = form.querySelector('[data-erreur-envoi]');
  erreurEnvoi.hidden = true;
  btnEnvoyer.setAttribute('aria-busy', 'true');
  btnEnvoyer.disabled = true;

  // Seuls les champs pertinents partent
  const donnees = new FormData();
  [...form.elements].forEach((el) => {
    if (!el.name || !pertinent(el)) return;
    if ((el.type === 'checkbox' || el.type === 'radio') && !el.checked) return;
    if (el.value.trim()) donnees.append(el.name, el.value.trim());
  });

  try {
    if (FORMSPREE) {
      const rep = await fetch(FORMSPREE, { method: 'POST', body: donnees, headers: { Accept: 'application/json' } });
      if (!rep.ok) throw new Error(`HTTP ${rep.status}`);
    } else {
      await new Promise((r) => setTimeout(r, 900)); // envoi simulé (mode démo)
    }
    confirmer();
  } catch {
    erreurEnvoi.textContent = `L'envoi n'a pas abouti. Vérifiez votre connexion et réessayez, ou appelez-nous au ${document.querySelector('.devis__tel .tel-lien')?.textContent ?? ''}.`;
    erreurEnvoi.hidden = false;
  } finally {
    btnEnvoyer.removeAttribute('aria-busy');
    btnEnvoyer.disabled = false;
  }
});

function confirmer() {
  effacerBrouillon();
  const prenom = form.elements.nom.value.trim().split(/\s+/)[0];
  const confirmation = document.querySelector('[data-confirmation]');
  confirmation.querySelector('[data-confirmation-nom]').textContent = prenom ? ` ${prenom}` : '';
  confirmation.querySelector('.confirmation__demo').hidden = Boolean(FORMSPREE);
  form.hidden = true;
  noteBrouillon.hidden = true;
  document.querySelector('[data-progression]').hidden = true;
  confirmation.hidden = false;
  zoneForm.scrollIntoView({ behavior: reduitMouvement ? 'auto' : 'smooth', block: 'start' });
  confirmation.querySelector('h2').focus({ preventScroll: true });
}

/* ==========================================================
   Démarrage
   ========================================================== */

await chargerCommunes();

const brouillon = lireBrouillon();
if (brouillon) appliquerValeurs(brouillon.valeurs);
const depuisUrl = preRemplirDepuisUrl();
majBlocs();
majEstimation();

if (brouillon && !depuisUrl) {
  // On reprend là où le visiteur s'était arrêté
  noteBrouillon.hidden = false;
  etapeMax = Math.min(brouillon.etapeMax ?? 0, NB_ETAPES);
  allerA(Math.min(brouillon.etape ?? 0, NB_ETAPES), { focus: false });
} else if (depuisUrl) {
  // Type déjà choisi : on ouvre directement « Votre projet »
  if (brouillon) noteBrouillon.hidden = false;
  etapeMax = Math.max(brouillon?.etapeMax ?? 0, 1);
  allerA(1, { focus: false });
} else {
  allerA(0, { focus: false });
}
