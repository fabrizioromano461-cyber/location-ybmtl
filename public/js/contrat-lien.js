// Page admin « Lien client » : crée un lien PRIVÉ de contrat pour une location confirmée,
// puis permet de l'envoyer au client (texto, WhatsApp…) ou de le copier.
(function () {
  'use strict';
  const page = document.getElementById('lienPage');
  if (!page) return;

  const $ = (id) => document.getElementById(id);
  const form = $('lienForm');
  const TPS_K = Math.round(parseFloat(page.dataset.tps) * 100000);
  const TVQ_K = Math.round(parseFloat(page.dataset.tvq) * 100000);
  const AUJ = page.dataset.aujourdhui; // AAAA-MM-JJ (heure de Montréal)

  const argent = (cents) =>
    (cents / 100).toLocaleString('fr-CA', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' $';
  const dateFr = (iso) =>
    new Date(iso + 'T00:00:00').toLocaleDateString('fr-CA', { day: 'numeric', month: 'long', year: 'numeric' });
  const ajouterJours = (iso, n) => {
    const t = new Date(iso + 'T00:00:00Z');
    t.setUTCDate(t.getUTCDate() + n);
    return t.toISOString().slice(0, 10);
  };
  const montant = (v) => {
    const n = parseFloat(String(v || '').replace(',', '.').replace(/[^\d.]/g, ''));
    return isNaN(n) ? null : Math.round(n * 100);
  };

  form.departDate.min = AUJ;

  // ---------- Prix (celui du site, modifiable), type de prix et total en direct ----------
  // Par semaine : le prix du site s'écrit tout seul. Par jour / Prix spécial : tu tapes le montant (avant taxes).
  // Ce que tu as tapé pour chaque type est gardé si tu changes d'avis.
  const sel = $('vehiculeSel');
  const champTarif = $('tarifHebdo');
  const TYPES = {
    semaine: { label: 'Tarif / sem. ($)', exemple: '' },
    jour: { label: 'Prix / jour ($)', exemple: 'ex. 80' },
    forfait: { label: 'Prix total ($)', exemple: 'ex. 250' },
  };
  let mode = 'semaine';
  const montants = { semaine: '', jour: '', forfait: '' };
  function prixDuSite() {
    const o = sel.options[sel.selectedIndex];
    if (!o || !o.value) return;
    montants.semaine = o.dataset.tarif;
    if (mode === 'semaine') champTarif.value = o.dataset.tarif;
    $('depot').value = o.dataset.depot;
  }
  function choisirType(t) {
    if (!TYPES[t] || t === mode) return;
    montants[mode] = champTarif.value;
    mode = t;
    $('typePrix').value = t;
    document.querySelectorAll('[data-type]').forEach((b) => {
      const on = b.dataset.type === t;
      b.classList.toggle('actif', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    $('tarifTexte').textContent = TYPES[t].label;
    champTarif.placeholder = TYPES[t].exemple;
    champTarif.value = montants[t] || '';
    if (t !== 'semaine' && !champTarif.value) champTarif.focus();
    majRecap();
  }
  document.querySelectorAll('[data-type]').forEach((b) => b.addEventListener('click', () => choisirType(b.dataset.type)));

  function majRecap() {
    const box = $('recapPrix');
    const tarif = montant(champTarif.value);
    const a = form.departDate.value;
    const b = form.retourDate.value;
    const t0 = Date.parse(a + 'T00:00:00Z');
    const t1 = Date.parse(b + 'T00:00:00Z');
    if (!tarif || !a || !b || isNaN(t0) || isNaN(t1) || t1 <= t0) {
      box.textContent = mode === 'semaine'
        ? 'Choisissez la voiture et les dates pour voir le total.'
        : 'Entrez le prix et les dates pour voir le total.';
      return;
    }
    const days = Math.round((t1 - t0) / 86400000);
    const weeks = Math.ceil(days / 7);
    const s = days > 1 ? 's' : '';
    let subtotal;
    let ligne1;
    if (mode === 'jour') {
      subtotal = days * tarif;
      ligne1 = '<strong>' + days + ' jour' + s + '</strong> × ' + argent(tarif) + ' par jour';
    } else if (mode === 'forfait') {
      subtotal = tarif;
      ligne1 = '<strong>Prix spécial</strong> pour ' + days + ' jour' + s + ' : ' + argent(tarif);
    } else {
      subtotal = weeks * tarif;
      ligne1 = '<strong>' + weeks + ' semaine' + (weeks > 1 ? 's' : '') + '</strong> (' + days + ' jour' + s + ') × ' + argent(tarif);
    }
    const tps = Math.round((subtotal * TPS_K) / 100000);
    const tvq = Math.round((subtotal * TVQ_K) / 100000);
    const depot = montant($('depot').value);
    const conseil = mode === 'semaine' && days < 7
      ? '<br><span class="c-recap-conseil">Location de ' + days + ' jour' + s + ' : au prix par semaine, le client paie une semaine complète. Pour 1 à 6 jours, choisis « Par jour » ou « Prix spécial ».</span>'
      : '';
    box.innerHTML = ligne1 + '<br>' +
      'Sous-total ' + argent(subtotal) + ' · TPS ' + argent(tps) + ' · TVQ ' + argent(tvq) + '<br>' +
      '<strong>Total taxes incluses : ' + argent(subtotal + tps + tvq) + '</strong>' +
      (depot != null ? '<br>Dépôt de garantie (non taxé) : ' + argent(depot) : '') + conseil;
  }
  sel.addEventListener('change', () => { prixDuSite(); majRecap(); });
  form.departDate.addEventListener('change', () => {
    const d = form.departDate.value;
    // Retour proposé : 7 jours plus tard au prix par semaine, le lendemain sinon (modifiable).
    if (d && (!form.retourDate.value || form.retourDate.value <= d)) form.retourDate.value = ajouterJours(d, mode === 'semaine' ? 7 : 1);
    majRecap();
  });
  ['retourDate', 'tarifHebdo', 'depot'].forEach((n) => {
    form[n].addEventListener('input', majRecap);
    form[n].addEventListener('change', majRecap);
  });
  if (sel.value) prixDuSite(); // voiture déjà choisie (depuis la liste des demandes)
  majRecap();

  // ---------- Note sur le contrat (facultative) : compteur de caractères ----------
  const note = $('note');
  const majCompte = () => { $('noteCompte').textContent = String(Array.from(note.value).length); };
  note.addEventListener('input', majCompte);
  majCompte();

  // ---------- Création du lien ----------
  function erreur(msg) {
    const el = $('lienErreur');
    el.textContent = msg || '';
    el.hidden = !msg;
    if (msg) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }

  let messageClient = '';
  let titrePartage = 'Contrat de location YBMTL';
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    erreur('');
    const btn = $('btnCreer');
    const texte = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Création du lien…';
    try {
      const res = await fetch('/admin/contrat/lien', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'Accept': 'application/json' },
        body: new URLSearchParams(new FormData(form)),
        credentials: 'same-origin',
        redirect: 'manual',
      });
      if (res.type === 'opaqueredirect' || res.status === 401 || res.status === 302) {
        throw new Error('Ta session est terminée. Reconnecte-toi à l’admin puis recommence.');
      }
      const type = res.headers.get('content-type') || '';
      if (type.indexOf('application/json') === -1) throw new Error('Réponse inattendue. Recharge la page et recommence.');
      const data = await res.json();
      if (!res.ok) throw new Error(data.erreur || 'Impossible de créer le lien.');
      afficher(data);
    } catch (err) {
      erreur(err && err.message ? err.message : 'Erreur de réseau. Réessaie.');
    } finally {
      btn.disabled = false;
      btn.textContent = texte;
    }
  });

  function afficher(data) {
    const dl = $('lienResume');
    dl.textContent = '';
    (data.resume || []).forEach(([k, v]) => {
      const dt = document.createElement('dt');
      dt.textContent = k;
      const dd = document.createElement('dd');
      dd.textContent = v;
      dl.append(dt, dd);
    });
    $('lienUrl').value = data.url;
    $('btnOuvrir').href = data.url;
    $('lienExpire').textContent = 'Valide jusqu’au ' + dateFr(data.expire) + '.';
    messageClient = data.lang === 'en'
      ? 'Hello! Here is your link to fill out and sign your Location YBMTL rental agreement (about 3 minutes, on your phone): ' + data.url
      : 'Bonjour ! Voici votre lien pour remplir et signer votre contrat de location Location YBMTL (environ 3 minutes, sur votre cellulaire) : ' + data.url;
    titrePartage = data.lang === 'en' ? 'Location YBMTL rental agreement' : 'Contrat de location YBMTL';
    $('btnPartager').hidden = !navigator.share;
    form.hidden = true;
    $('lienResultat').hidden = false;
    window.scrollTo(0, 0);
  }

  $('btnPartager').addEventListener('click', async () => {
    try { await navigator.share({ title: titrePartage, text: messageClient }); } catch (_) { /* annulé */ }
  });

  $('btnCopier').addEventListener('click', async () => {
    const champ = $('lienUrl');
    const btn = $('btnCopier');
    let ok = false;
    try { await navigator.clipboard.writeText(champ.value); ok = true; } catch (_) { /* repli ci-dessous */ }
    if (!ok) {
      champ.focus();
      champ.select();
      try { ok = document.execCommand('copy'); } catch (_) { ok = false; }
    }
    const avant = btn.textContent;
    btn.textContent = ok ? 'Lien copié ✓' : 'Sélectionné : fais « Copier »';
    setTimeout(() => { btn.textContent = avant; }, 2500);
  });

  $('btnAutre').addEventListener('click', () => {
    $('lienResultat').hidden = true;
    form.hidden = false;
    window.scrollTo(0, 0);
  });
})();
