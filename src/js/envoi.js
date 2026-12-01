// Envoi des formulaires (devis détaillé et rappel express) + règles de validation communes.

// Laisser vide = mode démo (envoi simulé). Pour brancher Formspree :
// export const FORMSPREE = 'https://formspree.io/f/votre-id';
export const FORMSPREE = '';

export const REGLES = {
  email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v),
  tel: (v) => /^(\+|00)?[\d\s./-]+$/.test(v) && v.replace(/\D/g, '').length >= 9 && v.replace(/\D/g, '').length <= 13,
  code_postal: (v) => /^\d{4}$/.test(v),
};

// Un brouillon du devis détaillé compte seulement si le visiteur a saisi quelque chose
export function brouillonUtile(valeurs) {
  return Object.entries(valeurs ?? {}).some(([nom, v]) => nom !== 'estimation' && (Array.isArray(v) ? v.length > 0 : String(v).trim() !== ''));
}

// Envoie un FormData à Formspree, ou simule l'envoi en mode démo
export async function envoyer(donnees) {
  if (FORMSPREE) {
    const rep = await fetch(FORMSPREE, { method: 'POST', body: donnees, headers: { Accept: 'application/json' } });
    if (!rep.ok) throw new Error(`HTTP ${rep.status}`);
  } else {
    await new Promise((r) => setTimeout(r, 900));
  }
}
