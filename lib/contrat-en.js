// Page de signature du contrat EN ANGLAIS (/contrat/<lien>?lang=en) : formats et messages en anglais.
// Le contrat SIGNÉ reste toujours la version FRANÇAISE officielle (article 13) : à l'écran, le client lit la
// traduction anglaise de courtoisie (lib/contrat-texte.js, partie .en), et il reçoit les deux par courriel.

const MOIS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// 75000 -> "750.00" ; argent(75000) -> "$750.00"
const nombre = (cents) => (cents / 100).toLocaleString('en-CA', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const argent = (cents) => '$' + nombre(cents);

// "2026-12-03" -> "December 3, 2026"
function date(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
  if (!m) return iso || '';
  return `${MOIS[parseInt(m[2], 10) - 1]} ${parseInt(m[3], 10)}, ${m[1]}`;
}

// "12:00" -> "12:00 p.m." ; "09:30" -> "9:30 a.m."
function heure(hhmm) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm || '');
  if (!m) return '';
  const h = parseInt(m[1], 10);
  return `${h % 12 === 0 ? 12 : h % 12}:${m[2]} ${h < 12 ? 'a.m.' : 'p.m.'}`;
}

// ("2026-12-03", "12:00") -> "December 3, 2026, 12:00 p.m."
function dateHeure(iso, hhmm) {
  const h = heure(hhmm);
  return date(iso) + (h ? ', ' + h : '');
}

// Le prix en une ligne (même calcul que decrirePrix de lib/contrat-pdf.js) : « 3 days at $80.00 per day (before taxes) ».
function decrirePrix(calc, tarifCents) {
  const s = calc.days > 1 ? 's' : '';
  if (calc.mode === 'jour') return `${calc.days} day${s} at ${argent(tarifCents)} per day (before taxes)`;
  if (calc.mode === 'forfait') return `Special price of ${argent(tarifCents)} for ${calc.days} day${s} (before taxes)`;
  return `${calc.weeks} week${calc.weeks > 1 ? 's' : ''} at ${argent(tarifCents)} per week (before taxes)`;
}

// Messages renvoyés par le serveur à la page anglaise (mêmes clés que la version française de lib/contrat-client.js).
const MESSAGES = {
  invalide: 'This link is not valid. Use exactly the link Location YBMTL sent you.',
  expire: 'This link has expired. Call us to get a new one.',
  voiture: 'This car is no longer available for rent. Call us.',
  envoiRefuse: 'Submission refused.',
  manque: (liste) => 'Missing: ' + liste.join(', ') + '.',
  champs: {
    nom: 'your full name',
    adresse: 'your address',
    telephone: 'your phone number',
    courriel: 'your email (you will receive your copy there)',
    permis: "your driver's licence number",
  },
  courrielInvalide: "Your email doesn't seem valid. Please check it (example: name@gmail.com).",
  naissanceInvalide: 'Your date of birth is invalid.',
  naissanceVerifier: 'Please check your date of birth.',
  pageMiseAJour: "This page has been updated: reload it to add the photos of your driver's licence.",
  nomPermis: 'Check the box confirming that the name on your licence is identical to the name on the agreement.',
  accepte: 'Check “I have read and accept the terms of the rental agreement”.',
  signature: 'Signature missing or invalid. Please sign in the box.',
  domaine: 'This email does not seem to exist (domain not found). Please check it: you will receive your copy of the agreement there.',
  imagesLourdes: "One of the images is too large. Retake the photos of the licence or redo the signature.",
  envoiInvalide: 'Invalid submission. Reload the page and try again.',
  indisponible: (tel) => `Service temporarily unavailable. Call us at ${tel}.`,
  echec: (tel) => `The agreement can't be created right now. Try again or call us at ${tel}.`,
  limites: {
    'Le contrat en ligne n’est plus disponible pour aujourd’hui. Appelez-nous pour finaliser votre contrat.':
      'Online agreements are no longer available today. Call us to finalize your agreement.',
    'Beaucoup de contrats sont en cours en ce moment. Réessayez dans quelques minutes.':
      'Many agreements are being processed right now. Please try again in a few minutes.',
    'Trop de contrats envoyés depuis cet appareil. Réessayez plus tard ou appelez-nous.':
      'Too many agreements sent from this device. Please try again later or call us.',
    'Ce lien a déjà servi plusieurs fois aujourd’hui. Si vous avez un problème, appelez-nous.':
      'This link has already been used several times today. If you have a problem, call us.',
    'Cette adresse courriel a déjà reçu plusieurs copies aujourd’hui. Appelez-nous si vous avez un problème.':
      'This email address has already received several copies today. Call us if you have a problem.',
  },
  limiteParDefaut: 'Too many attempts. Please try again later or call us.',
};

module.exports = { nombre, argent, date, heure, dateHeure, decrirePrix, MESSAGES };
