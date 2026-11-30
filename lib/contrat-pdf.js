// Fabrique le contrat de location (PDF) rempli et signé. Rien n'est enregistré sur le serveur (l'hébergement gratuit efface
// ses fichiers) : le PDF est renvoyé à l'écran puis envoyé par courriel.
// - Contrats signés ÉLECTRONIQUEMENT (à distance ou en personne), depuis le 30 novembre 2026 : contrat simplifié en 13 articles,
//   fait entièrement par le code (lib/contrat-simple-pdf.js), avec le texte de lib/contrat-texte.js.
// - COPIES de contrats signés SUR PAPIER (ancien formulaire) : on écrit les valeurs sur l'ancien contrat vierge
//   (lib/gabarit/Contrat-Location-YBMTL-FR.pdf, PRIVÉ). Les positions du tableau L ont été relevées sur CE gabarit ; s'il change,
//   il faut les relever à nouveau et mettre à jour TEMPLATE_SHA256 (en attendant, gabaritOk() renvoie false).
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const config = require('../config');
const { frDate } = require('./format');
const { withTaxes } = require('./pricing');
const { dessinerContrat } = require('./contrat-simple-pdf');

const TEMPLATE = path.join(__dirname, 'gabarit', 'Contrat-Location-YBMTL-FR.pdf'); // gabarit privé (jamais servi tel quel au public)
const TEMPLATE_SHA256 = '698cebb6318e904d498a20c7edd1e6ba7999139a3b79e1b850ad4854610a20c8';

// Position de chaque ligne du gabarit (points PDF, origine en bas à gauche) : [page, x début, x fin, y du trait]
const L = {
  nom:          [0, 133.5, 567.0, 556.5],
  adresse:      [0,  91.5, 567.0, 539.2],
  telephone:    [0, 102.8, 567.0, 521.2],
  permis:       [0, 156.8, 567.0, 503.2],
  naissance:    [0, 135.8, 567.0, 485.2],
  vehicule:     [0, 133.5, 567.0, 434.2],
  annee:        [0,  84.8, 567.0, 416.2],
  plaque:       [0, 172.5, 567.0, 399.0],
  km:           [0, 158.2, 567.0, 381.0],
  etat:         [0, 219.0, 567.0, 363.0],
  depart:       [0, 162.0, 567.0, 312.0],
  retour:       [0, 198.0, 567.0, 294.0],
  prolongation: [0, 170.2, 567.0, 276.0],
  journalier:   [0, 126.8, 567.0, 225.8],
  hebdo:        [0, 146.2, 567.0, 207.8],
  mensuel:      [0, 117.8, 567.0, 189.8],
  depot:        [1, 116.2, 168.8, 701.2],
  faita:        [3,  76.5, 306.0, 195.8],
  faitle:       [3, 329.2, 559.5, 195.8],
  nomSign:      [3, 133.5, 567.0, 171.8],
  sigLoc:       [3, 156.0, 567.0, 147.8],
  sigRep:       [3, 269.2, 567.0, 123.8],
};

const TZ = 'America/Toronto'; // heure de Montréal (le serveur Render tourne en UTC)

let gabaritVerifie = null;
function gabaritOk() {
  if (gabaritVerifie === null) {
    try {
      const h = crypto.createHash('sha256').update(fs.readFileSync(TEMPLATE)).digest('hex');
      gabaritVerifie = h === TEMPLATE_SHA256;
    } catch (e) {
      gabaritVerifie = false;
    }
  }
  return gabaritVerifie;
}

// ---------- Petits utilitaires d'affichage ----------

// Date et heure actuelles à Montréal : { iso: 'AAAA-MM-JJ', heure: 'HH:MM' }
function maintenantMontreal(date) {
  const parts = new Intl.DateTimeFormat('fr-CA', {
    timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(date || new Date());
  const g = (t) => parts.find((p) => p.type === t).value;
  return { iso: `${g('year')}-${g('month')}-${g('day')}`, heure: `${g('hour')}:${g('minute')}` };
}

// '12:30' -> '12 h 30' ; '09:05' -> '9 h 05' ; '12:00' -> '12 h'
function fmtHeure(hhmm) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm || '');
  if (!m) return '';
  const h = parseInt(m[1], 10);
  return m[2] === '00' ? `${h} h` : `${h} h ${m[2]}`;
}

// ('2026-10-20', '12:30') -> '20 octobre 2026, à 12 h 30'
function fmtDateHeure(iso, hhmm) {
  const h = fmtHeure(hhmm);
  return frDate(iso) + (h ? ', à ' + h : '');
}

const nombre = (cents) =>
  (cents / 100).toLocaleString('fr-CA', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const argent = (cents) => nombre(cents) + ' $';
const pct = (r) => (r * 100).toLocaleString('fr-CA', { maximumFractionDigits: 3 });

// Durée + prix, plus TPS et TVQ. Null si dates invalides. `mode` (tarifCents est toujours AVANT taxes) :
//  - 'semaine' (défaut) : semaines entamées x prix par semaine (le site public reste à 1 semaine minimum) ;
//  - 'jour'             : jours x prix par jour (location de 1, 2, 3 jours… faite par le proprio) ;
//  - 'forfait'          : prix spécial pour toute la location.
function calculerLocation(departDate, retourDate, tarifCents, mode) {
  const a = Date.parse(departDate + 'T00:00:00Z');
  const b = Date.parse(retourDate + 'T00:00:00Z');
  if (isNaN(a) || isNaN(b) || b <= a) return null;
  const days = Math.round((b - a) / 86400000);
  const weeks = Math.ceil(days / 7);
  const m = mode === 'jour' || mode === 'forfait' ? mode : 'semaine';
  const base = m === 'jour' ? days * tarifCents : m === 'forfait' ? tarifCents : weeks * tarifCents;
  return { days, weeks, mode: m, ...withTaxes(base) };
}

// Le prix en une ligne, pour l'écran et les courriels : « 2 jours à 80,00 $ par jour (avant taxes) ».
function decrirePrix(calc, tarifCents) {
  const s = calc.days > 1 ? 's' : '';
  if (calc.mode === 'jour') return `${calc.days} jour${s} à ${argent(tarifCents)} par jour (avant taxes)`;
  if (calc.mode === 'forfait') return `Prix spécial de ${argent(tarifCents)} pour ${calc.days} jour${s} (avant taxes)`;
  return `${calc.weeks} semaine${calc.weeks > 1 ? 's' : ''} à ${argent(tarifCents)} par semaine (avant taxes)`;
}

// Coupe un texte en lignes : la première ligne peut être plus courte (place d'une étiquette). Renvoie les lignes.
function couperLignes(font, texte, taille, largeurPremiere, largeur) {
  const mots = sureWinAnsi(font, texte).split(' ').filter(Boolean);
  const lignes = [];
  let cour = '';
  for (const mot of mots) {
    const max = lignes.length === 0 ? largeurPremiere : largeur;
    const essai = cour ? cour + ' ' + mot : mot;
    if (cour && font.widthOfTextAtSize(essai, taille) > max) { lignes.push(cour); cour = mot; } else cour = essai;
  }
  if (cour) lignes.push(cour);
  return lignes;
}

// ---------- Texte compatible avec la police standard du PDF ----------

function nettoyer(s) {
  return String(s == null ? '' : s)
    .replace(/[\u00a0\u202f\u2009\u2007]/g, ' ')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

// Garde les caractères que la police sait écrire ; retire l'accent des autres (ễ -> e), sinon met « ? ».
function sureWinAnsi(font, texte) {
  let out = '';
  for (const ch of nettoyer(texte)) {
    try { font.encodeText(ch); out += ch; continue; } catch (e) { /* non supporté */ }
    const base = ch.normalize('NFD').replace(/[̀-ͯ]/g, '');
    try { if (base) { font.encodeText(base); out += base; continue; } } catch (e) { /* non supporté */ }
    out += '?';
  }
  return out;
}

// Écrit le texte sur une ligne ; réduit la taille (jusqu'à 7 pt), puis coupe avec « … » s'il dépasse encore.
function ecrire(page, font, texte, x, y, maxW, taille, couleur) {
  let t = sureWinAnsi(font, texte);
  if (!t) return;
  let s = taille;
  while (s > 7 && font.widthOfTextAtSize(t, s) > maxW) s -= 0.5;
  if (font.widthOfTextAtSize(t, s) > maxW) {
    while (t.length > 1 && font.widthOfTextAtSize(t + '…', s) > maxW) t = t.slice(0, -1);
    t += '…';
  }
  page.drawText(t, { x, y, size: s, font, color: couleur });
}

// Paragraphe sur plusieurs lignes (retour à la ligne automatique). Renvoie le y où la ligne suivante peut commencer.
function paragraphe(page, font, texte, x, y, largeur, taille, interligne, couleur) {
  const mots = sureWinAnsi(font, texte).split(' ').filter(Boolean);
  let courante = '';
  let yy = y;
  const poser = (t) => { page.drawText(t, { x, y: yy, size: taille, font, color: couleur }); yy -= interligne; };
  for (let mot of mots) {
    while (font.widthOfTextAtSize(mot, taille) > largeur && mot.length > 1) mot = mot.slice(0, -2) + '…'; // un « mot » plus large que la page
    const essai = courante ? courante + ' ' + mot : mot;
    if (courante && font.widthOfTextAtSize(essai, taille) > largeur) { poser(courante); courante = mot; } else courante = essai;
  }
  if (courante) poser(courante);
  return yy;
}

function slug(s) {
  return nettoyer(s).normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'client';
}

// Pièce jointe RÉSERVÉE AU PROPRIO (dernière page du PDF qu'il reçoit) : photos recto et verso du permis du locataire.
// Elle n'est jamais dans la copie envoyée au client. `d.photosPermis` : { recto: {buffer}, verso: {buffer} } (JPEG déjà vérifiés).
async function ajouterAnnexePermis(pdf, d, ref, now, font, bold, couleurs) {
  const { rgb } = require('pdf-lib');
  const { NAVY, GRIS } = couleurs;
  const BORDURE = rgb(0.75, 0.8, 0.9);
  const page = pdf.addPage([612, 792]);
  page.drawRectangle({ x: 0, y: 0, width: 612, height: 792, color: rgb(1, 1, 1) }); // fond blanc (certains lecteurs affichent une page vide en noir)
  const gauche = 45;
  const largeur = 522;

  page.drawText('PIÈCE JOINTE — PERMIS DE CONDUIRE DU LOCATAIRE', { x: gauche, y: 744, size: 14, font: bold, color: NAVY });
  ecrire(page, font, `Contrat ${ref}  ·  Photos reçues le ${frDate(now.iso)} à ${fmtHeure(now.heure)} (heure de Montréal)`, gauche, 727, largeur, 9, GRIS);
  page.drawLine({ start: { x: gauche, y: 718 }, end: { x: gauche + largeur, y: 718 }, thickness: 0.8, color: BORDURE });

  // Le nom du contrat, bien en vue, pour le comparer d'un coup d'œil avec le nom sur le permis.
  const etiquette = 'Nom inscrit au contrat :';
  const wEtiquette = font.widthOfTextAtSize(etiquette, 10) + 6;
  page.drawText(etiquette, { x: gauche, y: 700, size: 10, font, color: GRIS });
  ecrire(page, bold, d.nom, gauche + wEtiquette, 699, largeur - wEtiquette, 13, NAVY);

  let y = 680;
  for (const [cote, titre] of [['recto', 'Recto (devant)'], ['verso', 'Verso (derrière)']]) {
    const img = await pdf.embedJpg(d.photosPermis[cote].buffer);
    const s = Math.min(430 / img.width, 235 / img.height);
    const w = img.width * s;
    const h = img.height * s;
    page.drawText(titre, { x: gauche, y: y - 9, size: 10, font: bold, color: NAVY });
    const yImg = y - 18 - h;
    const xImg = (612 - w) / 2;
    page.drawRectangle({ x: xImg - 1, y: yImg - 1, width: w + 2, height: h + 2, borderColor: BORDURE, borderWidth: 0.8 });
    page.drawImage(img, { x: xImg, y: yImg, width: w, height: h });
    y = yImg - 16;
  }

  y -= 4;
  if (d.distance) {
    y = paragraphe(page, font, 'Le locataire a confirmé, en signant son contrat à distance, que ce permis est le sien et que le nom qui y est inscrit est identique au nom du contrat.', gauche, y, largeur, 9, 12, NAVY);
    y = paragraphe(page, font, "À vérifier par Location YBMTL : que le nom sur ces photos est bien celui du contrat (ci-dessus), que le permis est valide (date d'expiration) et, au départ du véhicule, que la personne présente est bien le titulaire du permis.", gauche, y - 2, largeur, 9, 12, NAVY);
  } else {
    y = paragraphe(page, font, 'Le représentant de Location YBMTL a confirmé, au moment de la signature du contrat en personne, avoir vérifié le permis du locataire et que le nom qui y est inscrit est identique au nom du contrat.', gauche, y, largeur, 9, 12, NAVY);
    y = paragraphe(page, font, "À vérifier : que le nom sur ces photos est bien celui du contrat (ci-dessus) et que le permis est valide (date d'expiration).", gauche, y - 2, largeur, 9, 12, NAVY);
  }
  paragraphe(page, font, "Document confidentiel (renseignements personnels), réservé à Location YBMTL : à ne pas transmettre (par exemple à un comptable). La copie du contrat envoyée au locataire ne contient pas cette page.", gauche, y - 6, largeur, 7.5, 10, GRIS);
}

// Référence d'une COPIE de contrat signé sur papier : stable (même contrat = même référence), du genre
// YB-P-20261012-3F9A. Calculée à partir du contrat lui-même pour ne jamais se répéter d'un contrat à l'autre.
function refPapier(d) {
  const h = crypto.createHash('sha1')
    .update([d.nom, d.permis, d.plaque, d.departDate].map(nettoyer).join('|'))
    .digest('hex').slice(0, 4).toUpperCase();
  return 'YB-P-' + String(d.signeLe).replace(/-/g, '') + '-' + h;
}

// ---------- Fabrication du PDF ----------
// d : { nom, adresse, telephone, courriel, naissance, permis, vehicule, annee, plaque, km, etat,
//       departDate, departHeure, retourDate, retourHeure, tarifCents, tarifMode, depotCents, note, lieu, recap,
//       sigLocataire (Buffer PNG), sigRepresentant (Buffer PNG) ou sigRepresentantPrefaite, photosPermis, distance, ip }
// - Contrat signé ÉLECTRONIQUEMENT (à distance ou en personne) : contrat simplifié en 13 articles, fait par le code
//   (lib/contrat-simple-pdf.js, texte de lib/contrat-texte.js), depuis le 30 novembre 2026.
// - COPIE d'un contrat déjà signé SUR PAPIER (d.papier = true, d.signeLe = 'AAAA-MM-JJ') : l'ancien formulaire de 4 pages
//   (gabarit lib/gabarit/), puisque c'est celui que ces clients ont signé ; aucune signature n'est posée.
async function genererContrat(d) {
  return d && d.papier ? genererCopiePapier(d) : genererContratElectronique(d);
}

// Contrat simplifié signé électroniquement. Renvoie { bytes (copie du client), bytesProprio (avec la pièce jointe des photos
// du permis), ref, calc, repSignee, nomFichier, nomFichierProprio }.
async function genererContratElectronique(d) {
  const { PDFDocument, StandardFonts, rgb } = require('pdf-lib');
  const T = require('./contrat-texte');
  const mode = d.tarifMode === 'jour' || d.tarifMode === 'forfait' ? d.tarifMode : 'semaine';
  const calc = calculerLocation(d.departDate, d.retourDate, d.tarifCents == null ? 0 : d.tarifCents, mode);
  if (!calc) throw new Error('Dates invalides');

  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const NAVY = rgb(0.06, 0.12, 0.35);
  const GRIS = rgb(0.45, 0.47, 0.52);

  const now = maintenantMontreal(d.maintenant);
  const distance = !!d.distance;
  const ref = 'YB-' + now.iso.replace(/-/g, '') + '-' + now.heure.replace(':', '') +
    (distance ? '-' + crypto.randomBytes(2).toString('hex').toUpperCase() : '');
  const quand = `${frDate(now.iso)} à ${fmtHeure(now.heure)}`;

  // Signatures : celle du locataire est obligatoire (une image illisible fait échouer le contrat, AVANT tout courriel).
  const sigLoc = await pdf.embedPng(d.sigLocataire);
  let sigRep = null;
  let repSignee = false; // signature préfaite du représentant apposée ? (contrats à distance)
  if (distance) {
    if (d.sigRepresentantPrefaite) {
      try { sigRep = await pdf.embedPng(d.sigRepresentantPrefaite); repSignee = true; } catch (e) {
        console.error('[contrat] Signature préfaite du représentant ignorée :', e.message);
      }
    }
  } else {
    sigRep = await pdf.embedPng(d.sigRepresentant);
  }

  const gris = (t) => ({ t, gris: true });
  const aCompleter = 'à compléter au départ du véhicule';
  const valeurs = {
    nom: d.nom,
    adresse: d.adresse,
    telephone: d.telephone,
    courriel: d.courriel || '',
    permis: d.permis,
    naissance: frDate(d.naissance),
    vehicule: d.vehicule,
    anneePlaque: d.plaque ? `${d.annee} · ${d.plaque}` : (distance ? `${d.annee} · plaque ${aCompleter}` : d.annee),
    km: d.km ? `${d.km} km` : (distance ? gris(aCompleter) : ''),
    etat: d.etat || (distance ? gris(aCompleter) : ''),
    depart: fmtDateHeure(d.departDate, d.departHeure),
    retour: fmtDateHeure(d.retourDate, d.retourHeure),
    prix: decrirePrix(calc, d.tarifCents).replace(' (avant taxes)', ''),
    depotTexte: argent(d.depotCents) + ' (non taxé)',
    total: argent(calc.total),
    note: d.note || '',
    depot: nombre(d.depotCents),
    lieu: d.lieu || 'Montréal',
    date: frDate(now.iso),
  };
  const s = calc.days > 1 ? 's' : '';
  const duree = mode === 'jour'
    ? `${calc.days} jour${s} × ${argent(d.tarifCents)} par jour`
    : mode === 'forfait'
      ? `Prix spécial convenu pour toute la location (${calc.days} jour${s})`
      : `${calc.weeks} semaine${calc.weeks > 1 ? 's' : ''} (${calc.days} jour${s}) × ${argent(d.tarifCents)} par semaine`;
  const recap = [
    `${duree} · Sous-total : ${argent(calc.subtotal)} · TPS (${pct(config.tax.tps)} %) : ${argent(calc.tps)} · TVQ (${pct(config.tax.tvq)} %) : ${argent(calc.tvq)}`,
    `Total de la location, taxes incluses : ${argent(calc.total)}  ·  Dépôt de garantie : ${argent(d.depotCents)} (non taxé)`,
  ];

  const mentions = [];
  // Page en anglais (?lang=en) : le client a lu la traduction anglaise de courtoisie ; ce contrat (version française) est l'officiel.
  const preuve = d.lang === 'en'
    ? `Le locataire a choisi la page en anglais : il a lu à l'écran la traduction anglaise de courtoisie du contrat (la version française officielle lui était offerte sur la même page) et coché « I have read and accept the terms of the rental agreement… I understand that the French version is the official version » avant de signer, le ${quand} (heure de Montréal). La version française est la version officielle (article 13).`
    : `Le locataire a lu les conditions du contrat à l'écran et coché « J'ai lu et j'accepte les conditions » avant de signer, le ${quand} (heure de Montréal).`;
  if (distance) {
    mentions.push(`Contrat ${ref} — rempli et signé électroniquement à distance par le locataire (locationybmtl.ca).`, preuve);
    if (d.photosPermis) mentions.push('Le locataire a joint les photos recto et verso de son permis de conduire et confirme que le nom qui y est inscrit est identique à celui du contrat.');
    if (d.sigModeLocataire === 'clavier') mentions.push("Signature du locataire : nom tapé au clavier à l'écran (signature électronique).");
    if (repSignee) mentions.push('Signature du représentant de Location YBMTL : signature préenregistrée, apposée automatiquement lors de la signature du locataire.');
    if (d.ip && /^[0-9a-fA-F:.]{3,45}$/.test(d.ip)) mentions.push(`Signature électronique à distance — adresse IP : ${d.ip}`);
  } else {
    mentions.push(`Contrat ${ref} — signatures apposées électroniquement sur l'appareil de Location YBMTL.`, preuve);
    if (d.photosPermis) mentions.push('Le représentant de Location YBMTL a vérifié le permis de conduire du locataire (photos recto et verso au dossier) : le nom inscrit est identique à celui du contrat.');
    const claviers = [];
    if (d.sigModeLocataire === 'clavier') claviers.push('du locataire');
    if (d.sigModeRepresentant === 'clavier') claviers.push('du représentant');
    if (claviers.length) {
      mentions.push((claviers.length > 1 ? 'Signatures ' : 'Signature ') + claviers.join(' et ') +
        (claviers.length > 1 ? ' : noms tapés' : ' : nom tapé') + " au clavier à l'écran (signature électronique).");
    }
  }

  await dessinerContrat(pdf, T, {
    valeurs,
    typePrix: mode,
    recap,
    ref,
    signatures: {
      locataire: sigLoc,
      locataireTape: d.sigModeLocataire === 'clavier',
      estampeLoc: `Signé le ${quand}`,
      representant: sigRep,
      representantTape: !distance && d.sigModeRepresentant === 'clavier',
      representantPrefaite: distance && repSignee,
      estampeRep: distance ? (repSignee ? `Apposée automatiquement le ${quand}` : '') : `Signé le ${quand}`,
      repTexte: distance && !repSignee ? 'à apposer au départ du véhicule' : '',
    },
    mentions,
    piedRef: `Contrat ${ref} · ${nettoyer(d.nom)}`,
  });

  pdf.setTitle('Contrat de location de véhicule — Location YBMTL');
  pdf.setSubject('Contrat ' + ref);
  pdf.setAuthor('Location YBMTL');
  pdf.setCreator('Location YBMTL');
  pdf.setProducer('Location YBMTL');

  // Copie du client (et téléchargement à l'écran) : le contrat, sans les photos du permis.
  const bytes = await pdf.save({ useObjectStreams: true });

  // Copie du PROPRIO : le même contrat + la pièce jointe avec les photos recto et verso du permis (dernière page).
  let bytesProprio = null;
  if (d.photosPermis) {
    await ajouterAnnexePermis(pdf, d, ref, now, font, bold, { NAVY, GRIS });
    bytesProprio = Buffer.from(await pdf.save({ useObjectStreams: true }));
  }

  return {
    bytes: Buffer.from(bytes),
    bytesProprio,
    ref,
    calc,
    repSignee,
    nomFichier: `Contrat-Location-YBMTL-${slug(d.nom)}-${now.iso}.pdf`,
    nomFichierProprio: bytesProprio ? `Contrat-Location-YBMTL-${slug(d.nom)}-${now.iso}-AVEC-PERMIS.pdf` : null,
  };
}

// COPIE d'un contrat signé sur PAPIER (ancien formulaire de 4 pages, gabarit lib/gabarit/) : on reprend ce qui est écrit à la
// main sur le contrat, sans rien inventer ; les lignes de signature restent vides et portent « Signé sur papier le … ».
async function genererCopiePapier(d) {
  const { PDFDocument, StandardFonts, rgb } = require('pdf-lib');

  // Type de prix : par semaine (défaut), par jour, ou prix spécial pour toute la location.
  const mode = d.tarifMode === 'jour' || d.tarifMode === 'forfait' ? d.tarifMode : 'semaine';
  // Copie d'un contrat papier au mois : pas de tarif par semaine, donc seulement la durée (jamais de total inventé).
  const calc = calculerLocation(d.departDate, d.retourDate, d.tarifCents == null ? 0 : d.tarifCents, mode);
  if (!calc) throw new Error('Dates invalides');

  const pdf = await PDFDocument.load(fs.readFileSync(TEMPLATE), { ignoreEncryption: true });
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const pages = pdf.getPages();
  const NAVY = rgb(0.06, 0.12, 0.35);
  const GRIS = rgb(0.45, 0.47, 0.52);
  const ref = refPapier(d);

  const ligne = (cle, texte, taille) => {
    const [p, x0, x1, y] = L[cle];
    ecrire(pages[p], font, texte, x0 + 3, y + 3.2, x1 - x0 - 6, taille || 10.5, NAVY);
  };

  // 1. Informations du client
  ligne('nom', d.nom);
  ligne('adresse', d.adresse);
  ligne('telephone', d.telephone + (d.courriel ? ' · Courriel : ' + d.courriel : ''));
  ligne('permis', d.permis);
  ligne('naissance', frDate(d.naissance));
  // 2. Véhicule loué
  ligne('vehicule', d.vehicule);
  ligne('annee', d.annee);
  ligne('plaque', d.plaque);
  ligne('km', d.km ? d.km + ' km' : '');
  ligne('etat', d.etat);
  // 3. Durée de location : le préavis est celui écrit à la main sur le contrat (sinon : 48 h).
  ligne('depart', fmtDateHeure(d.departDate, d.departHeure));
  ligne('retour', fmtDateHeure(d.retourDate, d.retourHeure));
  ligne('prolongation', d.prolongation || 'Préavis de 48 h requis (voir article 6)');
  // 4. Tarifs et dépôt. Contrat signé avant l'arrivée des taxes (récapitulatif décoché) : pas de « avant taxes ».
  const sansMentionTaxes = d.recap === false;
  const avantTaxes = sansMentionTaxes ? '' : ' (avant taxes)';
  const aTarif = d.tarifCents != null;
  if (mode === 'jour' && aTarif) {
    ligne('journalier', argent(d.tarifCents) + ' par jour' + avantTaxes);
    ligne('hebdo', 'Non applicable (prix par jour)');
  } else if (mode === 'forfait' && aTarif) {
    ligne('journalier', 'Non applicable (prix spécial pour toute la location)');
    ligne('hebdo', 'Prix spécial : ' + argent(d.tarifCents) + ' pour toute la location' + avantTaxes);
  } else {
    ligne('journalier', 'Non applicable (location minimale de 7 jours)');
    ligne('hebdo', aTarif ? argent(d.tarifCents) + ' par semaine' + avantTaxes : '—');
  }
  ligne('mensuel', d.tarifMensuelCents == null ? '—' : argent(d.tarifMensuelCents) + ' par mois' + avantTaxes);
  if (d.depotCents != null) ligne('depot', nombre(d.depotCents)); // contrat papier sans dépôt écrit : la ligne reste vide

  // Référence du contrat (en haut à droite de la page 1).
  const txtRef = 'Réf. ' + ref;
  pages[0].drawText(txtRef, { x: 567 - font.widthOfTextAtSize(txtRef, 8), y: 776, size: 8, font, color: GRIS });

  // Note (« Note : … ») : 2 lignes au plus, dans l'encadré du bas de la page 1.
  const x0 = 45, larg = 522, HAUT_ENCADRE = 122;
  const etiquetteNote = 'Note : ';
  let lignesNote = [];
  let tailleNote = 9;
  if (d.note) {
    for (tailleNote of [9, 8]) {
      const wEt = bold.widthOfTextAtSize(etiquetteNote, tailleNote);
      lignesNote = couperLignes(font, d.note, tailleNote, larg - 16 - wEt, larg - 16);
      if (lignesNote.length <= 2) break;
    }
    if (lignesNote.length > 2) {
      let l2 = lignesNote[1];
      while (l2.length > 1 && font.widthOfTextAtSize(l2 + '…', tailleNote) > larg - 16) l2 = l2.slice(0, -1);
      lignesNote = [lignesNote[0], l2.replace(/\s+$/, '') + '…'];
    }
  }
  function poserNote(p, yPremiere) {
    const wEt = bold.widthOfTextAtSize(etiquetteNote, tailleNote);
    p.drawText(etiquetteNote, { x: x0 + 8, y: yPremiere, size: tailleNote, font: bold, color: NAVY });
    lignesNote.forEach((t, i) => {
      p.drawText(t, { x: x0 + 8 + (i === 0 ? wEt : 0), y: yPremiere - i * 11.2, size: tailleNote, font, color: NAVY });
    });
  }

  // Récapitulatif des taxes au bas de la page 1 (l'ancien formulaire n'a pas de ligne pour les taxes).
  if (d.recap !== false && d.tarifCents != null) {
    const p = pages[0];
    const s = calc.days > 1 ? 's' : '';
    const duree = mode === 'jour'
      ? `Durée : ${calc.days} jour${s} × ${argent(d.tarifCents)} par jour`
      : mode === 'forfait'
        ? `Prix spécial convenu : ${argent(d.tarifCents)} pour toute la location (${calc.days} jour${s})`
        : `Durée : ${calc.weeks} semaine${calc.weeks > 1 ? 's' : ''} (${calc.days} jour${s}) × ${argent(d.tarifCents)} par semaine`;
    const lignes = [
      duree,
      `Sous-total : ${argent(calc.subtotal)} · TPS (${pct(config.tax.tps)} %) : ${argent(calc.tps)} · TVQ (${pct(config.tax.tvq)} %) : ${argent(calc.tvq)}`,
      `Total de la location, taxes incluses : ${argent(calc.total)}`,
      ...(d.depotCents != null ? [`Dépôt de garantie : ${argent(d.depotCents)} (non taxé)`] : []),
    ];
    const haut = lignesNote.length ? 27 + (lignes.length + lignesNote.length - 1) * 11.2 + 6 : 66;
    p.drawRectangle({
      x: x0, y: HAUT_ENCADRE - haut, width: larg, height: haut,
      color: rgb(0.96, 0.97, 1), borderColor: rgb(0.75, 0.8, 0.9), borderWidth: 0.8,
    });
    p.drawText('Récapitulatif financier de la location', { x: x0 + 8, y: HAUT_ENCADRE - 14, size: 9.5, font: bold, color: NAVY });
    lignes.forEach((t, i) => {
      ecrire(p, i === 2 ? bold : font, t, x0 + 8, HAUT_ENCADRE - 27 - i * 11.2, larg - 16, 9, NAVY);
    });
    if (lignesNote.length) poserNote(p, HAUT_ENCADRE - 27 - lignes.length * 11.2);
  } else if (lignesNote.length) {
    const p = pages[0];
    const haut = 27 + (lignesNote.length - 1) * 11.2 + 6;
    p.drawRectangle({
      x: x0, y: HAUT_ENCADRE - haut, width: larg, height: haut,
      color: rgb(0.96, 0.97, 1), borderColor: rgb(0.75, 0.8, 0.9), borderWidth: 0.8,
    });
    p.drawText('Note de Location YBMTL', { x: x0 + 8, y: HAUT_ENCADRE - 14, size: 9.5, font: bold, color: NAVY });
    poserNote(p, HAUT_ENCADRE - 27);
  }

  // Dernière page : lieu, date, nom ; lignes de signature vides avec « Signé sur papier le … ».
  const p4 = pages[3];
  ligne('faita', d.lieu || 'Montréal');
  ligne('faitle', frDate(d.signeLe));
  ligne('nomSign', d.nom);
  const estampeP = `Signé sur papier le ${frDate(d.signeLe)}`;
  const wP = font.widthOfTextAtSize(estampeP, 7);
  p4.drawText(estampeP, { x: 567 - wP, y: L.sigLoc[3] + 2.4, size: 7, font, color: GRIS });
  p4.drawText(estampeP, { x: 567 - wP, y: L.sigRep[3] + 2.4, size: 7, font, color: GRIS });
  const piedP = `Contrat ${ref} — copie du contrat signé sur papier le ${frDate(d.signeLe)}`;
  p4.drawText(piedP, { x: (612 - font.widthOfTextAtSize(piedP, 7.5)) / 2, y: 70, size: 7.5, font, color: GRIS });
  const avisP = "Cette copie reprend les informations du contrat original signé à la main ; en cas de différence, l'original signé sur papier fait foi.";
  const sAvisP = font.widthOfTextAtSize(avisP, 7) > 520 ? 6.5 : 7;
  p4.drawText(avisP, { x: (612 - font.widthOfTextAtSize(avisP, sAvisP)) / 2, y: 60, size: sAvisP, font, color: GRIS });

  pdf.setTitle('Copie du contrat de location de véhicule — Location YBMTL');
  pdf.setSubject('Copie du contrat ' + ref);
  pdf.setAuthor('Location YBMTL');
  pdf.setCreator('Location YBMTL');
  pdf.setProducer('Location YBMTL');
  const bytes = await pdf.save({ useObjectStreams: true });

  return {
    bytes: Buffer.from(bytes),
    bytesProprio: null,
    ref,
    calc,
    repSignee: false,
    nomFichier: `Copie-Contrat-Location-YBMTL-${slug(d.nom)}-${slug(d.vehicule)}-${d.signeLe}.pdf`,
    nomFichierProprio: null,
  };
}

module.exports = {
  genererContrat, gabaritOk, calculerLocation, decrirePrix, maintenantMontreal,
  fmtDateHeure, fmtHeure, argent, nombre,
};
