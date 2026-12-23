// Point d'entree du site Location YBMTL.
// Lance le serveur web, branche les pages publiques et le panneau admin.
const express = require('express');
const session = require('express-session');
const SQLiteStore = require('./lib/session-store')(session); // sessions admin (better-sqlite3)
const path = require('path');
const config = require('./config');
const db = require('./db');
const { runSeed } = require('./seed');
const { money, frDate, minDepartDate } = require('./lib/format');
const { moneyCents } = require('./lib/pricing');
const { hiverActif, noelActif, fermetureActive } = require('./lib/saison');
const { photoUrl, photoSrcset } = require('./lib/images');

// Change a chaque demarrage (donc a chaque deploiement) : sert a renouveler les fichiers CSS/JS en cache.
const BOOT_ID = Date.now().toString(36);

// Cree le compte admin + le vehicule de demo au premier lancement.
runSeed();

const app = express();

// Ne pas annoncer « X-Powered-By: Express » a tous les visiteurs.
app.disable('x-powered-by');

// En-tetes de securite de base (pas de nouvelle dependance, juste des en-tetes HTTP).
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Strict-Transport-Security', 'max-age=15552000; includeSubDomains');
  next();
});

// Moteur de pages (EJS = HTML avec des variables, aucune compilation).
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Lecture des formulaires et du JSON envoye par le calendrier admin.
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Fichiers statiques (CSS, JS, images, photos televersees).
// Cache : photos et images gardees 7 jours (noms de fichiers uniques), CSS/JS 1 an quand l'adresse porte
// la version (?v=...), sinon 5 minutes. Cloudflare peut alors les garder aussi : site plus rapide, moins de bande passante.
app.use((req, res, next) => {
  if (/^\/(uploads|img)\//.test(req.path)) res.setHeader('Cache-Control', 'public, max-age=604800');
  else if (/^\/(css|js)\//.test(req.path)) {
    res.setHeader('Cache-Control', req.query.v ? 'public, max-age=31536000, immutable' : 'public, max-age=300');
  }
  next();
});
app.use(express.static(path.join(__dirname, 'public')));

// Sessions (pour garder la connexion admin). Stockees dans data/sessions.db
// pour survivre aux redemarrages du serveur.
app.use(
  session({
    store: new SQLiteStore({ db: 'sessions.db', dir: path.join(__dirname, 'data') }),
    secret: config.sessionSecret,
    resave: false,
    saveUninitialized: false,
    // sameSite 'lax' : le navigateur n'envoie pas la connexion admin avec les formulaires d'autres sites.
    cookie: { httpOnly: true, sameSite: 'lax', maxAge: 1000 * 60 * 60 * 24 * 7 }, // 7 jours
  })
);

// Variables disponibles dans toutes les pages.
app.use((req, res, next) => {
  res.locals.currentUser = req.session.user || null;
  res.locals.company = config.company;
  res.locals.money = money;
  res.locals.frDate = frDate;
  res.locals.moneyCents = moneyCents;
  res.locals.tax = config.tax;
  res.locals.analyticsId = config.analyticsId;
  res.locals.minDepart = minDepartDate(); // depart au plus tot le lendemain (heure de Montreal)
  res.locals.path = req.path;
  res.locals.winter = hiverActif(); // theme hiver : 1er nov. au 31 mars (voir lib/saison.js)
  res.locals.noel = noelActif();   // decor de Noel : 1er nov. au 1er janvier (retire le 2 janvier)
  res.locals.fermeture = fermetureActive(); // bandeau « fermes du 24 decembre au 2 janvier » : 22 dec. 2026 au 2 janv. 2027 inclus (voir lib/saison.js)
  res.locals.photoUrl = photoUrl;       // photos legeres (WebP) avec repli sur l'original
  res.locals.photoSrcset = photoSrcset;
  res.locals.assetV = BOOT_ID;          // version des fichiers CSS/JS
  res.locals.avisData = require('./lib/avis'); // avis Google (accueil FR et EN)
  res.locals.en = require('./lib/en');         // formats et textes de la version anglaise (/en)
  // Liste des marques (pour le menu « table des matieres » de recherche).
  res.locals.menuMakes = db
    .prepare(
      `SELECT make, COUNT(*) AS count FROM vehicles
       WHERE is_published = 1 GROUP BY make ORDER BY make`
    )
    .all();
  // Bornes de prix hebdomadaire (pour la barre de recherche par prix).
  res.locals.priceBounds = db
    .prepare(
      `SELECT MIN(weekly_rate) AS min, MAX(weekly_rate) AS max FROM vehicles
       WHERE is_published = 1 AND coming_soon = 0`
    )
    .get() || { min: 0, max: 1000 };
  // Valeurs de recherche courantes (pour pre-remplir le menu de recherche).
  res.locals.query = req.query || {};
  next();
});

// Routes.
app.use('/', require('./routes/public'));
app.use('/admin', require('./routes/admin'));
// Contrat des clients : accessible seulement avec un lien prive signe cree par Location YBMTL (voir routes/contrat.js).
app.use('/contrat', require('./routes/contrat'));

// Page 404.
app.use((req, res) => {
  const anglais = req.path === '/en' || req.path.startsWith('/en/');
  res.status(404).render(anglais ? 'en/404' : '404');
});

app.listen(config.port, () => {
  console.log('');
  console.log('  Location YBMTL est en ligne !');
  console.log('  Site public  : http://localhost:' + config.port);
  console.log('  Panneau admin: http://localhost:' + config.port + '/admin');
  console.log('');
});
