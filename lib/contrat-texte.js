// Texte du contrat de location (version simplifiée, approuvée par la direction le 30 novembre 2026) : 13 articles.
// C'est la SEULE source du texte : la page de signature (à distance et en personne) l'affiche, et le PDF du contrat signé
// (lib/contrat-simple-pdf.js) l'imprime mot pour mot. Les PDF publics (français, anglais, espagnol) sont faits avec le même texte
// (outils-contrat/generer-contrat-pdf.js).
// Marques : **gras** ; {{depot}} = montant du dépôt de garantie (rempli à l'écran et dans le PDF ; laissé en blanc sur le contrat vierge).
// Les traductions anglaise et espagnole sont des traductions de courtoisie : la version française est la version officielle (article 13).
// La copie d'un contrat signé sur PAPIER avant le 30 novembre 2026 garde l'ancien formulaire (lib/gabarit/, voir lib/contrat-pdf.js).

const INTERAC = 'yblocation514@outlook.com';
const TELEPHONE = '(438) 453-9983';
const ENTETE_SOCIETE = `Centre de LOCATION YBMTL inc  ·  ${INTERAC}  ·  ${TELEPHONE}  ·  locationybmtl.ca`;

// ---------------------------------------------------------------- Français (version officielle)
const FRAIS = [
  ['Retard au retour du véhicule', '75 $ par jour'],
  ['Contravention non signalée dans les 48 heures', '50 $, en plus de l’amende'],
  ['Péage (A25, A30 ou autre réseau)', 'Montant du péage + 15 $ par avis'],
  ['Nettoyage standard', '50 $'],
  ['Nettoyage exceptionnel (odeurs, taches, déchets, poils d’animaux)', '150 $'],
  ['Fumée ou vapotage dans le véhicule', '250 $'],
  ['Carburant manquant au retour', 'Coût du carburant au prix courant + 20 $'],
  ['Clé perdue ou endommagée', '300 $ par clé'],
  ['Télécommande, carte ou autre accessoire perdu ou endommagé', '100 $ par accessoire'],
  ['Remorquage, récupération ou déplacement causé par le Locataire', 'Coût réel, sur facture'],
  ['Annulation moins de 24 heures avant le départ, ou non-présentation', '50 $'],
  ['Somme impayée après l’avis écrit (article 3)', '1,5 % par mois (18 % par année)'],
];

const ARTICLES = [
  { titre: 'Article 1 – Prix et paiement', blocs: [
    { p: `Le prix de la location (indiqué ci-dessus) et le dépôt de garantie sont payables **au plus tard au départ**, à la prise de possession du véhicule, par **virement Interac (${INTERAC}) ou en argent comptant**. Les prix sont avant taxes : la TPS et la TVQ s’ajoutent au prix de la location, pas au dépôt.` },
  ] },
  { titre: 'Article 2 – Annulation, prolongation et retour anticipé', blocs: [
    { p: 'Le Locataire peut annuler sans frais jusqu’à 24 heures avant l’heure de départ ; après ce délai, ou s’il ne se présente pas, des frais de 50 $ s’appliquent. Une prolongation doit être demandée au moins 48 heures à l’avance ; elle est accordée selon la disponibilité du véhicule, au tarif du contrat. Un retour anticipé ne donne droit à aucun remboursement des jours non utilisés.' },
  ] },
  { titre: 'Article 3 – Dépôt de garantie', blocs: [
    { p: 'Le Locataire verse au départ un dépôt de garantie de **{{depot}} $**, qui garantit toutes ses obligations ; il ne sert jamais de paiement de la location. Le Locateur peut y prélever toute somme due : location impayée, dommages, frais de l’article 10, contraventions et péages, même si ces avis arrivent après le retour du véhicule.' },
    { p: 'Le dépôt est remboursé **dans les 3 jours suivant le retour**, moins les sommes dues, sauf une **retenue de 150 $**, gardée 14 jours pour les péages, contraventions et autres sommes qui arrivent plus tard, puis remboursée moins ces sommes. Le remboursement se fait par virement Interac ou en argent comptant, et le Locateur envoie par courriel le détail de toute somme retenue. Si les sommes dues dépassent le dépôt, le solde est payable dans les 10 jours suivant un avis écrit.' },
  ] },
  { titre: 'Article 4 – Conducteurs', blocs: [
    { p: 'Seul le Locataire peut conduire, sauf un conducteur additionnel déclaré et accepté par écrit par le Locateur avant le départ (sans frais). Tout conducteur doit avoir **au moins 25 ans**, un **permis valide depuis au moins 3 ans**, et présenter son permis et une pièce d’identité. Le Locataire et le conducteur additionnel sont solidairement responsables. Si une personne non autorisée conduit, le Locataire reste entièrement responsable (dommages, vol, contraventions, péages), l’assurance peut refuser de couvrir, et le Locateur peut reprendre le véhicule sans préavis, aux frais du Locataire.' },
  ] },
  { titre: 'Article 5 – Utilisation du véhicule', blocs: [
    { p: 'Le Locataire respecte le Code de la sécurité routière. Il est interdit de sous-louer le véhicule, de l’utiliser pour transporter des personnes ou livrer contre rémunération (Uber, Lyft, DoorDash, etc.) sans autorisation écrite, de faire des courses, de conduire hors route, de remorquer, de conduire sous l’effet de l’alcool, de drogues ou de médicaments, et de fumer ou vapoter dans le véhicule. Le véhicule peut être conduit **au Canada et aux États-Unis**, sans frais ; tout autre pays exige une autorisation écrite. Le kilométrage est **illimité**, sauf mention contraire au contrat.' },
  ] },
  { titre: 'Article 6 – Assurance et responsabilité', blocs: [
    { p: 'Chaque location comprend l’assurance de base en responsabilité civile (dommages causés aux autres). Le Locataire est responsable de tout dommage au véhicule pendant la location (mécanique, intérieur ou extérieur), sauf preuve d’un défaut mécanique qui ne lui est pas imputable, ainsi que de la perte ou du vol du véhicule, jusqu’à sa valeur, sous réserve des assurances applicables. Ne sont jamais couverts : la conduite sous l’effet de l’alcool, de drogues ou de médicaments, les usages interdits à l’article 5, et les dommages aux pneus, jantes, clés ou équipements dus à la négligence. Si le véhicule doit être réparé à cause d’un dommage imputable au Locataire, celui-ci paie aussi, pour chaque jour de réparation (30 jours au plus), le tarif hebdomadaire divisé par 7.' },
  ] },
  { titre: 'Article 7 – Accident, vol et panne', blocs: [
    { p: `Le Locataire appelle **immédiatement Location YBMTL au ${TELEPHONE}** (et le 911 s’il y a des blessés). En cas d’accident, il remplit le constat, n’admet pas sa responsabilité, note les coordonnées, l’assurance et la plaque des autres personnes, relève les témoins et prend des photos. En cas de vol ou de vandalisme, il fournit un rapport de police dans les 24 heures et collabore avec les autorités. Il signale immédiatement toute panne ou anomalie et ne fait ni réparer ni remorquer le véhicule sans l’accord du Locateur ; utiliser le véhicule en sachant qu’il a un problème non signalé engage sa responsabilité. Si la panne ne lui est pas imputable, le Locateur lui propose un véhicule de remplacement, selon les disponibilités, ou un ajustement du prix.` },
  ] },
  { titre: 'Article 8 – Retour du véhicule', blocs: [
    { p: 'Le Locataire rend le véhicule à la date, à l’heure et au lieu convenus, dans le même état qu’au départ (usure normale exceptée), avec le même niveau de carburant et propre ; le véhicule est inspecté avec lui. Tout retard coûte **75 $ par jour** ; après 24 heures de retard sans nouvelles, le Locateur peut signaler le véhicule comme volé aux autorités.' },
  ] },
  { titre: 'Article 9 – Contraventions et péages', blocs: [
    { p: 'Le Locataire paie les contraventions, amendes, frais de stationnement ou de remorquage et péages (A25, A30 et autres réseaux) de la période de location, même s’ils arrivent après le retour du véhicule. Il avise le Locateur de toute contravention reçue dans les 48 heures.' },
  ] },
  { titre: 'Article 10 – Tableau des frais', blocs: [
    { table: { entetes: ['Situation', 'Montant'], lignes: FRAIS } },
    { p: 'Montants en dollars canadiens, avant taxes. Ces frais peuvent être prélevés sur le dépôt de garantie (article 3).' },
  ] },
  { titre: 'Article 11 – Localisation, non-paiement et résiliation', blocs: [
    { p: 'Le véhicule peut être équipé d’un dispositif de localisation (GPS) et d’immobilisation à distance. La localisation sert seulement à retrouver un véhicule volé, non rendu ou non payé, à porter assistance et à vérifier le territoire permis ; jamais à suivre les déplacements personnels du Locataire ; les données de localisation sont conservées seulement le temps nécessaire à ces fins. Si une somme reste impayée à la fin de la location, le Locateur peut immobiliser le véhicule à distance, sans préavis, 48 heures après la fin de la location, et seulement lorsqu’il est à l’arrêt ; le Locataire y consent en signant. Si le Locataire ne respecte pas le contrat, le Locateur peut le résilier sans préavis et reprendre le véhicule, sans perdre ses autres recours. Toute somme impayée peut faire l’objet d’une mise en demeure, d’un recours à une agence de recouvrement ou d’une poursuite, avec les intérêts et les frais de recouvrement permis par la loi.' },
  ] },
  { titre: 'Article 12 – Renseignements, avis et signature', blocs: [
    { p: 'Le Locataire déclare ses renseignements exacts et avise le Locateur de tout changement d’adresse, de téléphone ou de courriel pendant 6 mois après la location. Il autorise la vérification de son permis auprès de la SAAQ et la conservation des photos de son permis le temps nécessaire au dossier. Les avis, factures et réclamations peuvent lui être envoyés par courriel ou par texto. Le Locateur peut communiquer les renseignements nécessaires aux autorités, aux assureurs et, en cas de non-paiement, à une agence de recouvrement (politique de confidentialité : locationybmtl.ca/confidentialite). La signature électronique a la même valeur qu’une signature manuscrite.' },
  ] },
  { titre: 'Article 13 – Dispositions générales', blocs: [
    { p: 'Le contrat est régi par les lois du Québec et les lois fédérales applicables. Si une clause est jugée invalide, les autres restent en vigueur. La version française est la version officielle ; les traductions anglaise et espagnole sont offertes par courtoisie.' },
  ] },
];

const LIBELLES_FR = {
  titreDoc: 'CONTRAT DE LOCATION DE VÉHICULE',
  suite: 'Contrat de location de véhicule — Location YBMTL (suite)',
  locataire: 'Locataire',
  vehiculeLocation: 'Véhicule et location',
  nom: 'Nom', adresse: 'Adresse', telephone: 'Téléphone', courriel: 'Courriel', permis: 'N° de permis', naissance: 'Date de naissance',
  vehicule: 'Marque et modèle', anneePlaque: 'Année et plaque', km: 'Km au départ', etat: 'État au départ',
  depart: 'Départ (date, heure)', retour: 'Retour prévu (date, heure)',
  prix: 'Prix de la location (avant taxes)', depot: 'Dépôt de garantie', total: 'Total de la location, taxes incluses',
  typePrix: 'Type de prix :', semaine: 'par semaine', jour: 'par jour', forfait: 'prix spécial pour toute la location',
  note: 'Note', recap: 'Récapitulatif financier',
  faitA: 'Fait à (lieu)', le: 'Le (date)', nomLoc: 'Nom du locataire', sigLoc: 'Signature du locataire',
  sigRep: 'Signature du représentant de Location YBMTL',
  initiales: 'Initiales du locataire : ________',
  page: (i, n) => `Page ${i} de ${n}`,
  ref: 'Réf.',
};

// ---------------------------------------------------------------- English (courtesy translation)
const FRAIS_EN = [
  ['Late return of the vehicle', '$75 per day'],
  ['Ticket not reported within 48 hours', '$50, in addition to the fine'],
  ['Toll (A25, A30 or any other network)', 'Toll amount + $15 per notice'],
  ['Standard cleaning', '$50'],
  ['Exceptional cleaning (odours, stains, garbage, pet hair)', '$150'],
  ['Smoking or vaping in the vehicle', '$250'],
  ['Missing fuel at return', 'Cost of fuel at the current price + $20'],
  ['Lost or damaged key', '$300 per key'],
  ['Lost or damaged remote, card or other accessory', '$100 per accessory'],
  ['Towing, recovery or relocation caused by the Renter', 'Actual cost, on invoice'],
  ['Cancellation less than 24 hours before departure, or no-show', '$50'],
  ['Amount unpaid after the written notice (article 3)', '1.5% per month (18% per year)'],
];
const EN = {
  titre: 'Vehicle rental agreement',
  societe: 'Centre de LOCATION YBMTL inc',
  avis: 'Courtesy translation — the French version is the official version (article 13).',
  articles: [
    { titre: 'Article 1 – Price and payment', blocs: [
      { p: `The rental price (shown above) and the security deposit are payable **no later than at departure**, when the Renter takes possession of the vehicle, by **Interac e-Transfer (${INTERAC}) or in cash**. Prices are before taxes: GST and QST are added to the rental price, not to the deposit.` },
    ] },
    { titre: 'Article 2 – Cancellation, extension and early return', blocs: [
      { p: 'The Renter may cancel free of charge up to 24 hours before the departure time; after that, or in case of a no-show, a $50 fee applies. An extension must be requested at least 48 hours in advance; it is granted subject to the vehicle’s availability, at the agreement’s rate. An early return gives no right to a refund for unused days.' },
    ] },
    { titre: 'Article 3 – Security deposit', blocs: [
      { p: 'At departure, the Renter pays a security deposit of **${{depot}}**, which guarantees all of the Renter’s obligations; it is never used as payment of the rental. The Lessor may deduct from it any amount owed: unpaid rental, damage, fees in article 10, tickets and tolls, even if these notices arrive after the vehicle is returned.' },
      { p: 'The deposit is refunded **within 3 days after the return**, minus any amounts owed, except a **$150 hold**, kept for 14 days for tolls, tickets and other amounts that arrive later, then refunded minus those amounts. The refund is made by Interac e-Transfer or in cash, and the Lessor emails the details of any amount withheld. If the amounts owed exceed the deposit, the balance is payable within 10 days of a written notice.' },
    ] },
    { titre: 'Article 4 – Drivers', blocs: [
      { p: 'Only the Renter may drive, except an additional driver declared to and accepted in writing by the Lessor before departure (free of charge). Every driver must be **at least 25 years old**, hold a **licence valid for at least 3 years**, and show the licence and a piece of identification. The Renter and the additional driver are jointly and severally liable. If an unauthorized person drives, the Renter remains fully responsible (damage, theft, tickets, tolls), the insurance may refuse coverage, and the Lessor may take back the vehicle without notice, at the Renter’s expense.' },
    ] },
    { titre: 'Article 5 – Use of the vehicle', blocs: [
      { p: 'The Renter complies with the Highway Safety Code. It is forbidden to sublet the vehicle, to use it to carry people or make deliveries for pay (Uber, Lyft, DoorDash, etc.) without written permission, to race, to drive off-road, to tow, to drive under the influence of alcohol, drugs or medication, and to smoke or vape in the vehicle. The vehicle may be driven **in Canada and the United States**, at no extra cost; any other country requires written permission. Mileage is **unlimited**, unless otherwise stated in the agreement.' },
    ] },
    { titre: 'Article 6 – Insurance and liability', blocs: [
      { p: 'Each rental includes basic third-party liability insurance (damage caused to others). The Renter is responsible for any damage to the vehicle during the rental (mechanical, interior or exterior), unless proof is given of a mechanical defect not attributable to the Renter, as well as for the loss or theft of the vehicle, up to its value, subject to applicable insurance. Never covered: driving under the influence of alcohol, drugs or medication, the uses forbidden in article 5, and damage to tires, rims, keys or equipment caused by negligence. If the vehicle must be repaired because of damage attributable to the Renter, the Renter also pays, for each day of repairs (30 days at most), the weekly rate divided by 7.' },
    ] },
    { titre: 'Article 7 – Accident, theft and breakdown', blocs: [
      { p: `The Renter **immediately calls Location YBMTL at ${TELEPHONE}** (and 911 if anyone is injured). In case of an accident, the Renter fills out the accident report, does not admit liability, notes the contact information, insurance and licence plate of the other people involved, identifies witnesses and takes photos. In case of theft or vandalism, the Renter provides a police report within 24 hours and cooperates with the authorities. The Renter immediately reports any breakdown or anomaly and does not have the vehicle repaired or towed without the Lessor’s consent; using the vehicle while knowing of an unreported problem engages the Renter’s liability. If the breakdown is not attributable to the Renter, the Lessor offers a replacement vehicle, subject to availability, or a price adjustment.` },
    ] },
    { titre: 'Article 8 – Return of the vehicle', blocs: [
      { p: 'The Renter returns the vehicle on the agreed date, at the agreed time and place, in the same condition as at departure (normal wear excepted), with the same fuel level and clean; the vehicle is inspected with the Renter. Any delay costs **$75 per day**; after a 24-hour delay without news, the Lessor may report the vehicle as stolen to the authorities.' },
    ] },
    { titre: 'Article 9 – Tickets and tolls', blocs: [
      { p: 'The Renter pays the tickets, fines, parking or towing fees and tolls (A25, A30 and other networks) of the rental period, even if they arrive after the vehicle is returned. The Renter notifies the Lessor of any ticket received within 48 hours.' },
    ] },
    { titre: 'Article 10 – Fee schedule', blocs: [
      { table: { entetes: ['Situation', 'Amount'], lignes: FRAIS_EN } },
      { p: 'Amounts in Canadian dollars, before taxes. These fees may be deducted from the security deposit (article 3).' },
    ] },
    { titre: 'Article 11 – Tracking, non-payment and termination', blocs: [
      { p: 'The vehicle may be equipped with a location (GPS) and remote immobilization device. Location is used only to find a stolen, unreturned or unpaid vehicle, to provide assistance and to check the permitted territory; never to follow the Renter’s personal travels; location data is kept only as long as needed for these purposes. If an amount remains unpaid at the end of the rental, the Lessor may immobilize the vehicle remotely, without notice, 48 hours after the end of the rental, and only when it is stopped; the Renter consents to this by signing. If the Renter does not comply with the agreement, the Lessor may terminate it without notice and take back the vehicle, without losing its other remedies. Any unpaid amount may be subject to a formal demand, a collection agency or a lawsuit, with the interest and collection costs allowed by law.' },
    ] },
    { titre: 'Article 12 – Information, notices and signature', blocs: [
      { p: 'The Renter declares that their information is accurate and notifies the Lessor of any change of address, telephone number or email for 6 months after the rental. The Renter authorizes the verification of their licence with the SAAQ and the keeping of the licence photos for as long as needed for the file. Notices, invoices and claims may be sent to the Renter by email or text message. The Lessor may share the necessary information with the authorities, insurers and, in case of non-payment, a collection agency (privacy policy: locationybmtl.ca/en/privacy). An electronic signature has the same value as a handwritten signature.' },
    ] },
    { titre: 'Article 13 – General provisions', blocs: [
      { p: 'The agreement is governed by the laws of Quebec and the applicable federal laws. If a clause is held invalid, the others remain in force. The French version is the official version; the English and Spanish translations are provided as a courtesy.' },
    ] },
  ],
  reconnaissance: 'By signing, the Renter acknowledges having read and understood this agreement, accepts all of its terms and is responsible for any amounts that may be claimed in connection with the use of the vehicle during the rental.',
  FRAIS: FRAIS_EN,
  libelles: {
    titreDoc: 'VEHICLE RENTAL AGREEMENT',
    suite: 'Vehicle rental agreement — Location YBMTL (continued)',
    locataire: 'Renter', vehiculeLocation: 'Vehicle and rental',
    nom: 'Name', adresse: 'Address', telephone: 'Telephone', courriel: 'Email', permis: 'Licence no.', naissance: 'Date of birth',
    vehicule: 'Make and model', anneePlaque: 'Year and plate', km: 'Km at departure', etat: 'Condition at departure',
    depart: 'Departure (date, time)', retour: 'Planned return (date, time)',
    prix: 'Rental price (before taxes)', depot: 'Security deposit', total: 'Rental total, taxes included',
    typePrix: 'Price type:', semaine: 'per week', jour: 'per day', forfait: 'special price for the whole rental',
    note: 'Note', recap: 'Financial summary',
    faitA: 'Signed at (place)', le: 'On (date)', nomLoc: 'Renter’s name', sigLoc: 'Renter’s signature',
    sigRep: 'Signature of the representative of Location YBMTL',
    initiales: 'Renter’s initials: ________',
    page: (i, n) => `Page ${i} of ${n}`,
    ref: 'Ref.',
  },
};

// ---------------------------------------------------------------- Español (traducción de cortesía)
const FRAIS_ES = [
  ['Retraso en la devolución del vehículo', '75 $ por día'],
  ['Multa no comunicada en las 48 horas', '50 $, además de la multa'],
  ['Peaje (A25, A30 u otra red)', 'Importe del peaje + 15 $ por aviso'],
  ['Limpieza estándar', '50 $'],
  ['Limpieza excepcional (olores, manchas, basura, pelos de animales)', '150 $'],
  ['Fumar o vapear en el vehículo', '250 $'],
  ['Combustible faltante en la devolución', 'Costo del combustible al precio actual + 20 $'],
  ['Llave perdida o dañada', '300 $ por llave'],
  ['Control remoto, tarjeta u otro accesorio perdido o dañado', '100 $ por accesorio'],
  ['Remolque, recuperación o traslado causado por el Arrendatario', 'Costo real, según factura'],
  ['Cancelación menos de 24 horas antes de la salida, o no presentación', '50 $'],
  ['Suma impaga después del aviso escrito (artículo 3)', '1,5 % por mes (18 % por año)'],
];
const ES = {
  titre: 'Contrato de alquiler de vehículo',
  societe: 'Centre de LOCATION YBMTL inc',
  avis: 'Traducción de cortesía — la versión francesa es la versión oficial (artículo 13).',
  articles: [
    { titre: 'Artículo 1 – Precio y pago', blocs: [
      { p: `El precio del alquiler (indicado arriba) y el depósito de garantía se pagan **a más tardar en la salida**, al tomar posesión del vehículo, por **transferencia Interac (${INTERAC}) o en efectivo**. Los precios no incluyen impuestos: la TPS y la TVQ se añaden al precio del alquiler, no al depósito.` },
    ] },
    { titre: 'Artículo 2 – Cancelación, prórroga y devolución anticipada', blocs: [
      { p: 'El Arrendatario puede cancelar sin cargo hasta 24 horas antes de la hora de salida; después de ese plazo, o si no se presenta, se cobran 50 $. Una prórroga debe solicitarse con al menos 48 horas de antelación; se concede según la disponibilidad del vehículo, a la tarifa del contrato. Una devolución anticipada no da derecho a ningún reembolso de los días no utilizados.' },
    ] },
    { titre: 'Artículo 3 – Depósito de garantía', blocs: [
      { p: 'En la salida, el Arrendatario entrega un depósito de garantía de **{{depot}} $**, que garantiza todas sus obligaciones; nunca sirve como pago del alquiler. El Arrendador puede descontar de él cualquier suma adeudada: alquiler impago, daños, cargos del artículo 10, multas y peajes, incluso si esos avisos llegan después de la devolución del vehículo.' },
      { p: 'El depósito se reembolsa **dentro de los 3 días siguientes a la devolución**, menos las sumas adeudadas, salvo una **retención de 150 $**, guardada 14 días para los peajes, multas y otras sumas que lleguen más tarde, y luego reembolsada menos esas sumas. El reembolso se hace por transferencia Interac o en efectivo, y el Arrendador envía por correo electrónico el detalle de toda suma retenida. Si las sumas adeudadas superan el depósito, el saldo se paga dentro de los 10 días siguientes a un aviso escrito.' },
    ] },
    { titre: 'Artículo 4 – Conductores', blocs: [
      { p: 'Solo el Arrendatario puede conducir, salvo un conductor adicional declarado y aceptado por escrito por el Arrendador antes de la salida (sin cargo). Todo conductor debe tener **al menos 25 años**, un **permiso válido desde hace al menos 3 años**, y presentar su permiso y una identificación. El Arrendatario y el conductor adicional son solidariamente responsables. Si conduce una persona no autorizada, el Arrendatario sigue siendo plenamente responsable (daños, robo, multas, peajes), el seguro puede negarse a cubrir, y el Arrendador puede recuperar el vehículo sin previo aviso, a cargo del Arrendatario.' },
    ] },
    { titre: 'Artículo 5 – Uso del vehículo', blocs: [
      { p: 'El Arrendatario respeta el Código de seguridad vial. Está prohibido subarrendar el vehículo, usarlo para transportar personas o hacer entregas a cambio de pago (Uber, Lyft, DoorDash, etc.) sin autorización escrita, participar en carreras, conducir fuera de carretera, remolcar, conducir bajo los efectos del alcohol, drogas o medicamentos, y fumar o vapear en el vehículo. El vehículo puede conducirse **en Canadá y en los Estados Unidos**, sin cargo; cualquier otro país requiere una autorización escrita. El kilometraje es **ilimitado**, salvo indicación contraria en el contrato.' },
    ] },
    { titre: 'Artículo 6 – Seguro y responsabilidad', blocs: [
      { p: 'Cada alquiler incluye el seguro básico de responsabilidad civil (daños causados a terceros). El Arrendatario es responsable de todo daño al vehículo durante el alquiler (mecánico, interior o exterior), salvo prueba de un defecto mecánico que no le sea imputable, así como de la pérdida o el robo del vehículo, hasta su valor, sujeto a los seguros aplicables. Nunca están cubiertos: la conducción bajo los efectos del alcohol, drogas o medicamentos, los usos prohibidos en el artículo 5, y los daños a neumáticos, llantas, llaves o equipos por negligencia. Si el vehículo debe repararse por un daño imputable al Arrendatario, este paga además, por cada día de reparación (30 días como máximo), la tarifa semanal dividida entre 7.' },
    ] },
    { titre: 'Artículo 7 – Accidente, robo y avería', blocs: [
      { p: `El Arrendatario llama **de inmediato a Location YBMTL al ${TELEPHONE}** (y al 911 si hay heridos). En caso de accidente, llena el parte de accidente, no admite su responsabilidad, anota los datos de contacto, el seguro y la placa de las otras personas, identifica a los testigos y toma fotos. En caso de robo o vandalismo, entrega un informe de policía dentro de las 24 horas y colabora con las autoridades. Informa de inmediato toda avería o anomalía y no hace reparar ni remolcar el vehículo sin el acuerdo del Arrendador; usar el vehículo sabiendo que tiene un problema no informado compromete su responsabilidad. Si la avería no le es imputable, el Arrendador le propone un vehículo de reemplazo, según la disponibilidad, o un ajuste del precio.` },
    ] },
    { titre: 'Artículo 8 – Devolución del vehículo', blocs: [
      { p: 'El Arrendatario devuelve el vehículo en la fecha, la hora y el lugar acordados, en el mismo estado que en la salida (salvo el desgaste normal), con el mismo nivel de combustible y limpio; el vehículo se inspecciona con él. Cada día de retraso cuesta **75 $**; después de 24 horas de retraso sin noticias, el Arrendador puede denunciar el vehículo como robado ante las autoridades.' },
    ] },
    { titre: 'Artículo 9 – Multas y peajes', blocs: [
      { p: 'El Arrendatario paga las multas, infracciones, gastos de estacionamiento o de remolque y peajes (A25, A30 y otras redes) del período de alquiler, incluso si llegan después de la devolución del vehículo. Avisa al Arrendador de toda multa recibida dentro de las 48 horas.' },
    ] },
    { titre: 'Artículo 10 – Tabla de cargos', blocs: [
      { table: { entetes: ['Situación', 'Monto'], lignes: FRAIS_ES } },
      { p: 'Montos en dólares canadienses, sin impuestos. Estos cargos pueden descontarse del depósito de garantía (artículo 3).' },
    ] },
    { titre: 'Artículo 11 – Localización, impago y resolución', blocs: [
      { p: 'El vehículo puede estar equipado con un dispositivo de localización (GPS) y de inmovilización a distancia. La localización solo sirve para encontrar un vehículo robado, no devuelto o impago, para prestar asistencia y para verificar el territorio permitido; nunca para seguir los desplazamientos personales del Arrendatario; los datos de localización se conservan solo el tiempo necesario para esos fines. Si una suma sigue impaga al final del alquiler, el Arrendador puede inmovilizar el vehículo a distancia, sin previo aviso, 48 horas después del final del alquiler, y solo cuando esté detenido; el Arrendatario lo consiente al firmar. Si el Arrendatario no respeta el contrato, el Arrendador puede resolverlo sin previo aviso y recuperar el vehículo, sin perder sus demás recursos. Toda suma impaga puede ser objeto de una intimación de pago, del recurso a una agencia de cobro o de una demanda, con los intereses y los gastos de cobro permitidos por la ley.' },
    ] },
    { titre: 'Artículo 12 – Datos, avisos y firma', blocs: [
      { p: 'El Arrendatario declara que sus datos son exactos e informa al Arrendador de todo cambio de dirección, teléfono o correo electrónico durante 6 meses después del alquiler. Autoriza la verificación de su permiso ante la SAAQ y la conservación de las fotos de su permiso durante el tiempo necesario para el expediente. Los avisos, facturas y reclamaciones pueden enviársele por correo electrónico o por mensaje de texto. El Arrendador puede comunicar los datos necesarios a las autoridades, a las aseguradoras y, en caso de impago, a una agencia de cobro (política de privacidad: locationybmtl.ca/confidentialite). La firma electrónica tiene el mismo valor que una firma manuscrita.' },
    ] },
    { titre: 'Artículo 13 – Disposiciones generales', blocs: [
      { p: 'El contrato se rige por las leyes de Quebec y las leyes federales aplicables. Si una cláusula se declara inválida, las demás siguen vigentes. La versión francesa es la versión oficial; las traducciones al inglés y al español se ofrecen por cortesía.' },
    ] },
  ],
  reconnaissance: 'Con su firma, el Arrendatario reconoce haber leído y comprendido el presente contrato, acepta todas sus condiciones y es responsable de las sumas que puedan reclamarse en relación con el uso del vehículo durante el alquiler.',
  FRAIS: FRAIS_ES,
  libelles: {
    titreDoc: 'CONTRATO DE ALQUILER DE VEHÍCULO',
    suite: 'Contrato de alquiler de vehículo — Location YBMTL (continuación)',
    locataire: 'Arrendatario', vehiculeLocation: 'Vehículo y alquiler',
    nom: 'Nombre', adresse: 'Dirección', telephone: 'Teléfono', courriel: 'Correo electrónico', permis: 'N.º de permiso', naissance: 'Fecha de nacimiento',
    vehicule: 'Marca y modelo', anneePlaque: 'Año y placa', km: 'Km en la salida', etat: 'Estado en la salida',
    depart: 'Salida (fecha, hora)', retour: 'Devolución prevista (fecha, hora)',
    prix: 'Precio del alquiler (sin impuestos)', depot: 'Depósito de garantía', total: 'Total del alquiler, impuestos incluidos',
    typePrix: 'Tipo de precio:', semaine: 'por semana', jour: 'por día', forfait: 'precio especial por todo el alquiler',
    note: 'Nota', recap: 'Resumen financiero',
    faitA: 'Hecho en (lugar)', le: 'El (fecha)', nomLoc: 'Nombre del arrendatario', sigLoc: 'Firma del arrendatario',
    sigRep: 'Firma del representante de Location YBMTL',
    initiales: 'Iniciales del arrendatario: ________',
    page: (i, n) => `Página ${i} de ${n}`,
    ref: 'Ref.',
  },
};

const tableau = (frais, entetes) => ({ entetes, lignes: frais });

module.exports = {
  titre: 'Contrat de location de véhicule',
  societe: 'Centre de LOCATION YBMTL inc',
  enteteSociete: ENTETE_SOCIETE,
  interac: INTERAC,
  telephone: TELEPHONE,
  avis: '',
  articles: ARTICLES,
  reconnaissance: 'Par sa signature, le Locataire reconnaît avoir lu et compris le présent contrat, en accepter toutes les conditions et être responsable des sommes qui pourraient être réclamées en lien avec l’utilisation du véhicule pendant la location.',
  FRAIS,
  tableFrais: tableau(FRAIS, ['Situation', 'Montant']),
  libelles: LIBELLES_FR,
  en: Object.assign(EN, { enteteSociete: ENTETE_SOCIETE, tableFrais: tableau(FRAIS_EN, ['Situation', 'Amount']) }),
  es: Object.assign(ES, { enteteSociete: ENTETE_SOCIETE, tableFrais: tableau(FRAIS_ES, ['Situación', 'Monto']) }),
};
