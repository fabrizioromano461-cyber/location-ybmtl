// Met en page le contrat de location (version simplifiée, 13 articles : lib/contrat-texte.js) dans un PDF, avec pdf-lib,
// entièrement par le code (pas de gabarit) : en-tête avec le logo, champs du locataire et de la location, récapitulatif
// financier, articles, reconnaissance, signatures, mentions et pied de page sur chaque page.
// Sert pour : le contrat signé électroniquement (à distance ou en personne, voir lib/contrat-pdf.js) et les PDF publics
// vierges en français, anglais et espagnol (outils-contrat/generer-contrat-pdf.js).
const fs = require('fs');
const path = require('path');

const LOGO = path.join(__dirname, '..', 'public', 'img', 'logo-rogne.png');
let logoOctets = null;

const LARGEUR = 612;
const HAUTEUR = 792;
const MARGE = 50;
const HAUT = 44;          // marge du haut
const BAS = 58;           // espace réservé au pied de page
const UTILE = LARGEUR - 2 * MARGE;
const COL = 246;          // largeur d'une colonne de champs
const X2 = MARGE + 262;   // début de la 2e colonne

// Garde les caractères que la police sait écrire (WinAnsi) ; retire l'accent des autres, sinon met « ? ».
function sur(font, texte) {
  let out = '';
  for (const ch of String(texte == null ? '' : texte).replace(/[    ]/g, ' ').replace(/[\r\n\t]+/g, ' ')) {
    try { font.encodeText(ch); out += ch; continue; } catch (e) { /* non supporté */ }
    const base = ch.normalize('NFD').replace(/[̀-ͯ]/g, '');
    try { if (base) { font.encodeText(base); out += base; continue; } } catch (e) { /* non supporté */ }
    out += '?';
  }
  return out;
}

// T : textes d'une langue (lib/contrat-texte.js, ou .en / .es). opts :
//  valeurs    : null = contrat VIERGE (à imprimer) ; sinon { nom, adresse, telephone, courriel, permis, naissance, vehicule,
//               anneePlaque, km, etat, depart, retour, prix, depotTexte, total, note, depot (montant pour l'article 3), lieu, date }.
//               Une valeur peut être { t: 'texte', gris: true } (ex. « à compléter au départ du véhicule »).
//  typePrix   : 'semaine' | 'jour' | 'forfait' | null (case cochée)
//  recap      : lignes du récapitulatif financier (ou null)
//  ref        : référence du contrat (en haut à droite de la page 1) ou null
//  signatures : null (vierge) ou { locataire: PDFImage, locataireTape, estampeLoc, representant: PDFImage | null,
//               representantTape, representantPrefaite, estampeRep, repTexte }
//  mentions   : lignes grises sous les signatures (preuves de la signature électronique)
//  piedRef    : texte du pied de page des contrats signés (sinon : ligne des initiales, pour le contrat à imprimer)
// Renvoie le nombre de pages ajoutées.
async function dessinerContrat(pdf, T, opts) {
  const { StandardFonts, rgb } = require('pdf-lib');
  const o = opts || {};
  const v = o.valeurs || null;
  const L = T.libelles;
  const corps = await pdf.embedFont(StandardFonts.TimesRoman);
  const gras = await pdf.embedFont(StandardFonts.TimesRomanBold);
  const sans = await pdf.embedFont(StandardFonts.Helvetica);
  const sansGras = await pdf.embedFont(StandardFonts.HelveticaBold);
  const NAVY = rgb(0.06, 0.12, 0.35);
  const BLEU = rgb(0.11, 0.31, 0.85);
  const GRIS = rgb(0.42, 0.44, 0.5);
  const NOIR = rgb(0.08, 0.08, 0.1);
  const TRAIT = rgb(0.72, 0.76, 0.84);
  const FOND = rgb(0.94, 0.96, 1);
  const LIGNE = rgb(0.45, 0.5, 0.6);
  const TAILLE = 9.6;
  const INTER = 11.7;

  const pages = [];
  let page = null;
  let y = 0;
  function nouvellePage() {
    page = pdf.addPage([LARGEUR, HAUTEUR]);
    page.drawRectangle({ x: 0, y: 0, width: LARGEUR, height: HAUTEUR, color: rgb(1, 1, 1) }); // fond blanc
    pages.push(page);
    y = HAUTEUR - HAUT;
    if (pages.length > 1) {
      page.drawText(sur(sansGras, L.suite), { x: MARGE, y: y - 8, size: 8, font: sansGras, color: GRIS });
      y -= 22;
    }
  }
  const assurer = (h) => { if (!page || y - h < BAS) nouvellePage(); };

  // Texte en morceaux : « **gras** » ; un mot collé à la ponctuation qui suit reste collé (pas d'espace ajoutée).
  function runsDe(texte, normal, fort) {
    const runs = [];
    String(texte).split('**').forEach((morceau, i) => { if (morceau) runs.push({ t: morceau, f: i % 2 ? fort : normal }); });
    return runs;
  }
  function lignes(runs, taille, largeur) {
    const mots = [];
    let finEspace = true;
    runs.forEach((r) => {
      const t = sur(r.f, r.t);
      t.split(' ').forEach((w, i) => {
        if (!w) return;
        const colle = i === 0 && mots.length > 0 && !finEspace && !/^ /.test(t);
        const prec = mots.length ? mots[mots.length - 1] : null;
        // « 150 $ », « 1,5 % » : le symbole reste sur la même ligne que le montant (jamais seul au début d'une ligne).
        const symbole = !colle && prec && /^[$%]/.test(w) && /[\d_]$/.test(prec[prec.length - 1].t);
        if (colle) prec.push({ t: w, f: r.f });
        else if (symbole) prec.push({ t: ' ' + w, f: r.f });
        else mots.push([{ t: w, f: r.f }]);
      });
      if (t) finEspace = / $/.test(t);
    });
    const esp = corps.widthOfTextAtSize(' ', taille);
    const largeurMot = (m) => m.reduce((s, p) => s + p.f.widthOfTextAtSize(p.t, taille), 0);
    const out = [];
    let cour = [];
    let larg = 0;
    for (const m of mots) {
      const lm = largeurMot(m);
      if (cour.length && larg + esp + lm > largeur) { out.push(cour); cour = []; larg = 0; }
      larg += (cour.length ? esp : 0) + lm;
      cour.push(m);
    }
    if (cour.length) out.push(cour);
    return out;
  }
  function ecrireLigne(l, x, yy, taille, couleur) {
    const esp = corps.widthOfTextAtSize(' ', taille);
    let xx = x;
    l.forEach((m, i) => {
      if (i) xx += esp;
      for (const p of m) { page.drawText(p.t, { x: xx, y: yy, size: taille, font: p.f, color: couleur }); xx += p.f.widthOfTextAtSize(p.t, taille); }
    });
  }
  function paragraphe(runs, { taille = TAILLE, inter = INTER, x = MARGE, largeur = UTILE, couleur = NOIR, apres = 3 } = {}) {
    for (const l of lignes(runs, taille, largeur)) { assurer(inter); ecrireLigne(l, x, y - taille, taille, couleur); y -= inter; }
    y -= apres;
  }
  // Une ligne qui doit tenir dans `maxW` : la police rapetisse (jusqu'à 7 pt), puis le texte est coupé avec « … ».
  function ajuste(font, texte, x, yy, maxW, taille, couleur) {
    let t = sur(font, texte);
    if (!t) return;
    let s = taille;
    while (s > 7 && font.widthOfTextAtSize(t, s) > maxW) s -= 0.5;
    if (font.widthOfTextAtSize(t, s) > maxW) {
      while (t.length > 1 && font.widthOfTextAtSize(t + '…', s) > maxW) t = t.slice(0, -1);
      t += '…';
    }
    page.drawText(t, { x, y: yy, size: s, font, color: couleur });
  }
  const valeur = (cle) => {
    if (!v) return null;
    const x = v[cle];
    if (x == null || x === '') return null;
    return typeof x === 'object' ? x : { t: String(x) };
  };
  const avecDepot = (s) => String(s).replace(/\{\{depot\}\}/g, v && v.depot ? v.depot : '________');

  // ---------- En-tête ----------
  nouvellePage();
  if (!logoOctets) logoOctets = fs.readFileSync(LOGO);
  const logo = await pdf.embedPng(logoOctets);
  const lw = 128;
  const lh = lw * logo.height / logo.width;
  page.drawImage(logo, { x: (LARGEUR - lw) / 2, y: y - lh, width: lw, height: lh });
  if (o.ref) {
    const r = sur(sans, `${L.ref} ${o.ref}`);
    page.drawText(r, { x: MARGE + UTILE - sans.widthOfTextAtSize(r, 8), y: y - 8, size: 8, font: sans, color: GRIS });
  }
  y -= lh + 16;
  const titre = sur(sansGras, L.titreDoc);
  page.drawText(titre, { x: (LARGEUR - sansGras.widthOfTextAtSize(titre, 15)) / 2, y, size: 15, font: sansGras, color: NAVY });
  y -= 13;
  const soc = sur(sans, T.enteteSociete);
  page.drawText(soc, { x: (LARGEUR - sans.widthOfTextAtSize(soc, 8.5)) / 2, y, size: 8.5, font: sans, color: GRIS });
  if (T.avis) {
    y -= 11;
    const avis = sur(sans, T.avis);
    page.drawText(avis, { x: (LARGEUR - sans.widthOfTextAtSize(avis, 8)) / 2, y, size: 8, font: sans, color: BLEU });
  }
  y -= 12;
  page.drawLine({ start: { x: MARGE, y }, end: { x: MARGE + UTILE, y }, thickness: 0.8, color: TRAIT });
  y -= 13;

  // ---------- Champs : locataire, véhicule et location ----------
  function champ(libelle, x, largeur, cle) {
    const lab = sur(sans, libelle);
    const wl = sans.widthOfTextAtSize(lab, 8) + 4;
    page.drawText(lab, { x, y: y - 9, size: 8, font: sans, color: GRIS });
    page.drawLine({ start: { x: x + wl, y: y - 10.5 }, end: { x: x + largeur, y: y - 10.5 }, thickness: 0.5, color: LIGNE });
    const val = valeur(cle);
    if (val) ajuste(sans, val.t, x + wl + 2, y - 8.5, largeur - wl - 4, val.gris ? 8 : 9, val.gris ? GRIS : NAVY);
  }
  const titreBloc = (t) => {
    page.drawText(sur(sansGras, t), { x: MARGE, y: y - 9, size: 9.5, font: sansGras, color: BLEU });
    y -= 15;
  };
  const RANG = 16.5;
  titreBloc(L.locataire);
  champ(L.nom, MARGE, UTILE, 'nom'); y -= RANG;
  champ(L.adresse, MARGE, UTILE, 'adresse'); y -= RANG;
  champ(L.telephone, MARGE, COL, 'telephone'); champ(L.courriel, X2, UTILE - 262, 'courriel'); y -= RANG;
  champ(L.permis, MARGE, COL, 'permis'); champ(L.naissance, X2, UTILE - 262, 'naissance'); y -= RANG + 3;
  titreBloc(L.vehiculeLocation);
  champ(L.vehicule, MARGE, COL, 'vehicule'); champ(L.anneePlaque, X2, UTILE - 262, 'anneePlaque'); y -= RANG;
  champ(L.depart, MARGE, COL, 'depart'); champ(L.retour, X2, UTILE - 262, 'retour'); y -= RANG;
  champ(L.km, MARGE, COL, 'km'); champ(L.etat, X2, UTILE - 262, 'etat'); y -= RANG;
  champ(L.prix, MARGE, UTILE, 'prix'); y -= RANG;
  champ(L.depot, MARGE, COL, 'depotTexte'); champ(L.total, X2, UTILE - 262, 'total'); y -= RANG;

  // Type de prix : trois cases, celle du contrat est cochée.
  {
    let x = MARGE;
    const lab = sur(sans, L.typePrix);
    page.drawText(lab, { x, y: y - 9, size: 8, font: sans, color: GRIS });
    x += sans.widthOfTextAtSize(lab, 8) + 8;
    for (const cle of ['semaine', 'jour', 'forfait']) {
      page.drawRectangle({ x, y: y - 10, width: 7.5, height: 7.5, borderColor: LIGNE, borderWidth: 0.7 });
      if (o.typePrix === cle) {
        page.drawLine({ start: { x: x + 1.4, y: y - 8.6 }, end: { x: x + 6.1, y: y - 3.9 }, thickness: 1.1, color: NAVY });
        page.drawLine({ start: { x: x + 1.4, y: y - 3.9 }, end: { x: x + 6.1, y: y - 8.6 }, thickness: 1.1, color: NAVY });
      }
      const t = sur(sans, L[cle]);
      page.drawText(t, { x: x + 11, y: y - 9, size: 8, font: sans, color: o.typePrix === cle ? NAVY : GRIS });
      x += 11 + sans.widthOfTextAtSize(t, 8) + 14;
    }
    y -= RANG;
  }

  // Note : sur la ligne, puis (si elle est longue) sur une 2e ligne.
  {
    const lab = sur(sans, L.note);
    const wl = sans.widthOfTextAtSize(lab, 8) + 4;
    page.drawText(lab, { x: MARGE, y: y - 9, size: 8, font: sans, color: GRIS });
    page.drawLine({ start: { x: MARGE + wl, y: y - 10.5 }, end: { x: MARGE + UTILE, y: y - 10.5 }, thickness: 0.5, color: LIGNE });
    const val = valeur('note');
    if (val) {
      const ls = lignes([{ t: val.t, f: sans }], 8.5, UTILE - wl - 4);
      ecrireLigne(ls[0], MARGE + wl + 2, y - 8.5, 8.5, NAVY);
      if (ls.length > 1) {
        y -= 12;
        const reste = ls.slice(1).map((l) => l.map((m) => m.map((p) => p.t).join('')).join(' ')).join(' ');
        ajuste(sans, reste, MARGE + wl + 2, y - 8.5, UTILE - wl - 4, 8.5, NAVY);
        page.drawLine({ start: { x: MARGE + wl, y: y - 10.5 }, end: { x: MARGE + UTILE, y: y - 10.5 }, thickness: 0.5, color: LIGNE });
      }
    }
    y -= RANG + 2;
  }

  // Récapitulatif financier (contrat signé) : sous-total, TPS, TVQ, total, dépôt.
  if (o.recap && o.recap.length) {
    const h = 18 + o.recap.length * 11;
    page.drawRectangle({ x: MARGE, y: y - h, width: UTILE, height: h, color: FOND, borderColor: TRAIT, borderWidth: 0.6 });
    page.drawText(sur(sansGras, L.recap), { x: MARGE + 7, y: y - 11, size: 8.5, font: sansGras, color: NAVY });
    o.recap.forEach((t, i) => ajuste(i === o.recap.length - 1 ? sansGras : sans, t, MARGE + 7, y - 22 - i * 11, UTILE - 14, 8.5, NAVY));
    y -= h + 8;
  } else {
    y -= 4;
  }

  // ---------- Articles ----------
  for (const art of T.articles) {
    assurer(40); // un titre n'est jamais seul au bas d'une page
    y -= 2;
    paragraphe([{ t: art.titre, f: sansGras }], { taille: 9.6, inter: 12, couleur: NAVY, apres: 1 });
    for (const b of art.blocs) {
      if (b.table) {
        const cols = [UTILE * 0.62, UTILE * 0.38];
        const t8 = 8.3;
        const il = 10;
        const pad = 3;
        const ligneT = (cells, entete) => {
          const police = entete ? sansGras : sans;
          const ls = cells.map((c, i) => lignes([{ t: c, f: police }], t8, cols[i] - 2 * pad));
          const h = Math.max(...ls.map((l) => l.length)) * il + 2 * pad - 1;
          assurer(h + 1);
          let xx = MARGE;
          cells.forEach((c, i) => {
            page.drawRectangle({ x: xx, y: y - h, width: cols[i], height: h, color: entete ? FOND : undefined, borderColor: TRAIT, borderWidth: 0.5 });
            ls[i].forEach((l, k) => ecrireLigne(l, xx + pad, y - pad - t8 - k * il + 1.6, t8, entete ? NAVY : NOIR));
            xx += cols[i];
          });
          y -= h;
        };
        ligneT(b.table.entetes, true);
        b.table.lignes.forEach((l) => ligneT(l, false));
        y -= 4;
      } else if (b.ul) {
        b.ul.forEach((li) => paragraphe(runsDe('• ' + avecDepot(li), corps, gras), { x: MARGE + 8, largeur: UTILE - 8, apres: 1 }));
      } else {
        paragraphe(runsDe((b.lead ? `**${b.lead}** ` : '') + avecDepot(b.p), corps, gras));
      }
    }
  }

  // ---------- Reconnaissance et signatures (jamais coupées entre deux pages) ----------
  const s = o.signatures || null;
  const mentions = o.mentions || [];
  const hMentions = mentions.reduce((h, m) => h + lignes([{ t: m, f: sans }], 7.3, UTILE).length * 9, 0);
  assurer(196 + hMentions);
  y -= 4;
  paragraphe(runsDe(T.reconnaissance, gras, gras), { apres: 10 });

  // Une ligne à signer ou à remplir. `haut` = espace au-dessus du trait (place de la signature).
  function ligneSig(libelle, x, largeur, haut, texte) {
    const yl = y - haut;
    page.drawLine({ start: { x, y: yl }, end: { x: x + largeur, y: yl }, thickness: 0.7, color: NOIR });
    page.drawText(sur(sans, libelle), { x, y: yl - 10, size: 8, font: sans, color: GRIS });
    if (texte) ajuste(sans, texte.t, x + 2, yl + 3, largeur - 4, texte.gris ? 8.5 : 9.5, texte.gris ? GRIS : NAVY);
    return yl;
  }
  function poserImage(img, x, yl, maxW, maxH, descente) {
    const k = Math.min(maxW / img.width, maxH / img.height);
    page.drawImage(img, { x: x + 6, y: yl + 2 - (descente || 0), width: img.width * k, height: img.height * k });
  }
  // Date et heure de la signature : sous le libellé de la ligne.
  function estampe(texte, x, largeur, yl) {
    if (!texte) return;
    ajuste(sans, texte, x, yl - 19, largeur, 6.8, GRIS);
  }
  const W2 = UTILE - 262;
  ligneSig(L.faitA, MARGE, COL, 16, valeur('lieu'));
  ligneSig(L.le, X2, W2, 16, valeur('date'));
  y -= 30;
  ligneSig(L.nomLoc, MARGE, COL, 30, valeur('nom'));
  const ylLoc = ligneSig(L.sigLoc, X2, W2, 30, null);
  if (s && s.locataire) poserImage(s.locataire, X2, ylLoc, W2 - 12, s.locataireTape ? 21 : 26);
  if (s) estampe(s.estampeLoc, X2, W2, ylLoc);
  y -= 54;
  const ylRep = ligneSig(L.sigRep, X2, W2, 30, null);
  if (s && s.representant) {
    if (s.representantPrefaite) poserImage(s.representant, X2, ylRep, W2 - 30, 30, 6);
    else poserImage(s.representant, X2, ylRep, W2 - 12, s.representantTape ? 21 : 26);
  } else if (s && s.repTexte) {
    page.drawText(sur(sans, s.repTexte), { x: X2 + 4, y: ylRep + 3, size: 8.5, font: sans, color: GRIS });
  }
  if (s) estampe(s.estampeRep, X2, W2, ylRep);
  y -= 58;

  // Mentions (preuves de la signature électronique)
  if (mentions.length) {
    for (const m of mentions) paragraphe([{ t: m, f: sans }], { taille: 7.3, inter: 9, couleur: GRIS, apres: 0 });
  }

  // ---------- Pied de page de chaque page ----------
  const n = pages.length;
  pages.forEach((p, i) => {
    p.drawLine({ start: { x: MARGE, y: BAS - 14 }, end: { x: MARGE + UTILE, y: BAS - 14 }, thickness: 0.5, color: TRAIT });
    const gauche = sur(sans, o.piedRef || L.initiales);
    p.drawText(gauche, { x: MARGE, y: BAS - 27, size: 8, font: sans, color: o.piedRef ? GRIS : NOIR });
    const num = sur(sans, L.page(i + 1, n));
    p.drawText(num, { x: MARGE + UTILE - sans.widthOfTextAtSize(num, 8), y: BAS - 27, size: 8, font: sans, color: GRIS });
  });
  return n;
}

module.exports = { dessinerContrat };
