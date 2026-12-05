// Petite bibliotheque pour gerer la disponibilite des vehicules.
// Une date "bloquee" = une journee ou le vehicule n'est pas disponible
// (loue, en entretien, etc.). C'est l'admin qui les ajoute manuellement.
const db = require('../db');
const { todayMontreal, maintenantMontreal } = require('./format'); // le serveur en ligne tourne en heure UTC
const fs = require('fs');
const path = require('path');

// Retourne toutes les dates AAAA-MM-JJ entre start et end (inclus).
function datesInRange(start, end) {
  const out = [];
  if (!start || !end) return out;
  const d = new Date(start + 'T00:00:00');
  const last = new Date(end + 'T00:00:00');
  if (isNaN(d) || isNaN(last) || d > last) return out;
  while (d <= last) {
    out.push(d.toISOString().slice(0, 10));
    d.setDate(d.getDate() + 1);
  }
  return out;
}

// Retourne la liste des dates bloquees d'un vehicule (tableau de AAAA-MM-JJ).
function getBlockedDates(vehicleId) {
  return db
    .prepare('SELECT date FROM blocked_dates WHERE vehicle_id = ? ORDER BY date')
    .all(vehicleId)
    .map((r) => r.date);
}

// Vrai si le vehicule est libre sur TOUTE la periode [start, end].
function isAvailableForRange(vehicleId, start, end) {
  const range = datesInRange(start, end);
  if (range.length === 0) return true; // pas de periode demandee = on ne filtre pas
  const placeholders = range.map(() => '?').join(',');
  const row = db
    .prepare(
      `SELECT COUNT(*) AS n FROM blocked_dates
       WHERE vehicle_id = ? AND date IN (${placeholders})`
    )
    .get(vehicleId, ...range);
  return row.n === 0;
}

// Vrai si le vehicule est loue/bloque aujourd'hui (pour le badge des cartes).
// « Aujourd'hui » = la date a Montreal : avec la date UTC, des 19 h le soir, on regardait deja le lendemain.
function isRentedToday(vehicleId) {
  const today = todayMontreal();
  const row = db
    .prepare('SELECT 1 FROM blocked_dates WHERE vehicle_id = ? AND date = ?')
    .get(vehicleId, today);
  return !!row;
}

// ---------- Texte de la pastille des voitures louees (« Loué jusqu'à lundi 19 h ») ----------
// disponibilites.json « retour_affiche » (AAAA-MM-JJTHH:MM, heure de Montreal) : affiche pour les voitures louees qui ne
// sont PAS listees dans « voitures ». Une fois ce moment passe : « Loué actuellement » (elles restent louees tant que
// leurs dates sont bloquees, voir « autres_jusqu_au »).
const normaliser = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const JOURS_FR = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const JOURS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
let specLue; // lu une seule fois : le serveur redemarre a chaque mise en ligne

function lireSpec() {
  if (specLue === undefined) {
    try { specLue = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'disponibilites.json'), 'utf8')); }
    catch (e) { specLue = null; }
  }
  return specLue;
}

// maintenant (« AAAA-MM-JJTHH:MM » a Montreal) et spec ne servent qu'aux essais.
function texteLoue(vehicle, lang, maintenant, spec) {
  const en = lang === 'en';
  const defaut = en ? 'Currently rented' : 'Loué actuellement';
  const d = spec === undefined ? lireSpec() : spec;
  const m = d && /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})$/.exec(d.retour_affiche || '');
  if (!m || !vehicle) return defaut;
  const listees = Object.keys(d.voitures || {}).map(normaliser);
  if (listees.includes(normaliser(`${vehicle.make} ${vehicle.model}`))) return defaut;
  const now = maintenant || maintenantMontreal();
  if (now >= d.retour_affiche) return defaut;

  const [, date, hh, mm] = m;
  const jours = Math.round((Date.parse(date + 'T00:00:00Z') - Date.parse(now.slice(0, 10) + 'T00:00:00Z')) / 86400000);
  const midi = new Date(date + 'T12:00:00Z');
  const h = parseInt(hh, 10);
  if (en) {
    const heure = `${h % 12 || 12}${mm === '00' ? '' : ':' + mm} ${h < 12 ? 'a.m.' : 'p.m.'}`;
    if (jours === 0) return `Rented until ${heure}`;
    const jour = jours < 7 ? JOURS_EN[midi.getUTCDay()] : midi.toLocaleDateString('en-CA', { month: 'short', day: 'numeric', timeZone: 'UTC' });
    return `Rented until ${jour} ${heure}`;
  }
  const heure = mm === '00' ? `${h} h` : `${h} h ${mm}`;
  if (jours === 0) return `Loué jusqu'à ${heure}`;
  if (jours < 7) return `Loué jusqu'à ${JOURS_FR[midi.getUTCDay()]} ${heure}`;
  return `Loué jusqu'au ${midi.toLocaleDateString('fr-CA', { day: 'numeric', month: 'short', timeZone: 'UTC' })} ${heure}`;
}

module.exports = {
  datesInRange,
  getBlockedDates,
  isAvailableForRange,
  isRentedToday,
  texteLoue,
};
