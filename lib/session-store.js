// Sessions de connexion à l'admin, gardées dans data/sessions.db avec better-sqlite3 (déjà utilisé par le site).
// Remplace connect-sqlite3 + sqlite3 (décembre 2026) : leurs outils d'installation avaient des alertes de sécurité.
// Usage (server.js) : const Magasin = require('./lib/session-store')(session);  new Magasin({ dir, db })
const path = require('path');
const Database = require('better-sqlite3');

const UN_JOUR = 1000 * 60 * 60 * 24;

module.exports = (session) => class MagasinSessions extends session.Store {
  constructor({ dir, db = 'sessions.db' }) {
    super();
    this.base = new Database(path.join(dir, db));
    this.base.pragma('journal_mode = WAL');
    this.base.exec('CREATE TABLE IF NOT EXISTS sessions_v2 (sid TEXT PRIMARY KEY, expire INTEGER NOT NULL, donnees TEXT NOT NULL)');
    this.lire = this.base.prepare('SELECT donnees, expire FROM sessions_v2 WHERE sid = ?');
    this.ecrire = this.base.prepare('INSERT OR REPLACE INTO sessions_v2 (sid, expire, donnees) VALUES (?, ?, ?)');
    this.prolonger = this.base.prepare('UPDATE sessions_v2 SET expire = ? WHERE sid = ?');
    this.effacer = this.base.prepare('DELETE FROM sessions_v2 WHERE sid = ?');
    this.menage = this.base.prepare('DELETE FROM sessions_v2 WHERE expire <= ?');
    this.menage.run(Date.now());
  }

  // Fin de validité : celle du cookie (7 jours, voir server.js), sinon 1 jour.
  fin(sess) {
    const t = sess && sess.cookie && sess.cookie.expires ? new Date(sess.cookie.expires).getTime() : NaN;
    return Number.isFinite(t) ? t : Date.now() + UN_JOUR;
  }

  get(sid, retour) {
    try {
      const ligne = this.lire.get(sid);
      if (!ligne) return retour(null, null);
      if (ligne.expire <= Date.now()) { this.effacer.run(sid); return retour(null, null); }
      return retour(null, JSON.parse(ligne.donnees));
    } catch (e) { return retour(e); }
  }

  set(sid, sess, retour = () => {}) {
    try {
      this.menage.run(Date.now());
      this.ecrire.run(sid, this.fin(sess), JSON.stringify(sess));
      retour(null);
    } catch (e) { retour(e); }
  }

  touch(sid, sess, retour = () => {}) {
    try { this.prolonger.run(this.fin(sess), sid); retour(null); } catch (e) { retour(e); }
  }

  destroy(sid, retour = () => {}) {
    try { this.effacer.run(sid); retour(null); } catch (e) { retour(e); }
  }
};
