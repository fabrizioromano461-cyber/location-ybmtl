// Themes saisonniers du site (heure de Montreal).
//  - HIVER : actif du 1er novembre au 31 mars.
//  - NOEL  : decor de Noel (Pere Noel, sapins, bonhommes de neige), actif du 1er novembre au 1er janvier
//            inclus : il disparait tout seul le 2 janvier, il ne reste alors que le theme hiver.
//  - FERMETURE DES FETES : bandeau « Nous sommes fermes du 24 decembre au 2 janvier » en haut de toutes les pages
//            publiques (FR et EN). Affiche du 22 decembre 2026 au 2 janvier 2027 INCLUS (dates COMPLETES, avec l'annee :
//            il ne reviendra donc pas tout seul l'an prochain) ; il disparait tout seul le 3 janvier 2027.
// Pour forcer ou couper sans toucher au code (variables d'environnement, p. ex. dans Render) :
//   WINTER_THEME=on|off     NOEL_THEME=on|off     FERMETURE_BANNER=on|off     (sans variable : selon la date)
// Une autre fermeture plus tard : changer les deux dates ci-dessous ET le texte des deux fichiers
// views/partials/avis-fermeture.ejs et views/en/partials/avis-fermeture.ejs.
const FERMETURE_AFFICHAGE = { du: '2026-12-22', au: '2027-01-02' };

function force(valeur) {
  const f = String(valeur || '').trim().toLowerCase();
  if (['on', 'oui', '1', 'true'].includes(f)) return true;
  if (['off', 'non', '0', 'false'].includes(f)) return false;
  return null;
}

// Securite : si la date ne peut pas etre lue pour une raison quelconque, les themes restent coupes
// (le site ne doit JAMAIS tomber a cause d'un theme decoratif).
function moisEtJour(date) {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto', month: 'numeric', day: 'numeric' }).formatToParts(date);
    const get = (t) => Number(parts.find((p) => p.type === t).value);
    return { mois: get('month'), jour: get('day') };
  } catch (e) {
    return null;
  }
}

// Date du jour a Montreal (« AAAA-MM-JJ »), ou null si elle ne peut pas etre lue (le bandeau reste alors coupe).
function jourMontreal(date) {
  try {
    const jour = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
    return /^\d{4}-\d{2}-\d{2}$/.test(jour) ? jour : null;
  } catch (e) {
    return null;
  }
}

function hiverActif(date = new Date(), env = process.env.WINTER_THEME) {
  const f = force(env);
  if (f !== null) return f;
  const d = moisEtJour(date);
  if (!d) return false;
  return d.mois >= 11 || d.mois <= 3;
}

function noelActif(date = new Date(), env = process.env.NOEL_THEME) {
  const f = force(env);
  if (f !== null) return f;
  const d = moisEtJour(date);
  if (!d) return false;
  return d.mois >= 11 || (d.mois === 1 && d.jour <= 1);
}

function fermetureActive(date = new Date(), env = process.env.FERMETURE_BANNER) {
  const f = force(env);
  if (f !== null) return f;
  const jour = jourMontreal(date);
  if (!jour) return false;
  return jour >= FERMETURE_AFFICHAGE.du && jour <= FERMETURE_AFFICHAGE.au;
}

module.exports = { hiverActif, noelActif, fermetureActive };
