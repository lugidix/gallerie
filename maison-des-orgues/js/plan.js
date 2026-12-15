// Maison des Orgues : le plan d'architecte, source unique.
// La maquette 3D, les plans cotés, la coupe, les fiches et les surfaces sortent tous de ce fichier.
// Repère : x vers l'est, z vers le sud (le jardin, le bassin et la vallée), y vers le haut. Unité : le mètre.

export const NIVEAUX = {
  rdc:   { nom: 'Rez-de-chaussée', court: 'RDC', y: 0, haut: 4.2 },
  etage: { nom: 'Étage', court: 'Étage', y: 4.5, haut: 3.0 },
  toit:  { nom: 'Toit-terrasse', court: 'Toit', y: 7.8, haut: 2.8 },
};

// Pièces : rectangle [x0, z0, x1, z1], hauteur libre, matières, lumière, et ce qu'on y raconte.
export const PIECES = [
  // ---------- rez-de-chaussée ----------
  { id: 'vestibule', nom: 'Vestibule', niveau: 'rdc', r: [-2.5, -12, 2.5, -7], h: 2.4,
    sol: 'Basalte flammé', murs: 'Basalte, joints creux', lumiere: 'Une seule fente au plafond',
    texte: 'Plafond à 2,40 m, sans fenêtre : on entre comprimé, pour mieux recevoir le hall.' },
  { id: 'hall', nom: 'Hall', niveau: 'rdc', r: [-2.5, -7, 2.5, 7], h: 7.8, vide: true,
    sol: 'Basalte flammé', murs: 'Béton banché, trous de banche apparents', lumiere: 'Verrière zénithale de 5 × 9,5 m',
    texte: 'Sept mètres quatre-vingts sous la verrière. Dans l’axe, la nappe du bassin et la vallée.' },
  { id: 'sejour', nom: 'Séjour', niveau: 'rdc', r: [-18, -2, -2.5, 7], h: 4.2,
    sol: 'Chêne huilé, lames de 3 m', murs: 'Verre au sud, basalte au nord', lumiere: '15,5 m de baie sans montant plein',
    texte: 'Un poêle de masse en pierre tient la chaleur toute la nuit. La baie coulisse entièrement sur la terrasse.' },
  { id: 'galerie', nom: 'Galerie nord', niveau: 'rdc', r: [-18, -7, -2.5, -2], h: 4.2,
    sol: 'Chêne huilé', murs: 'Basalte, fentes verticales', lumiere: 'Neuf fentes de 30 cm',
    texte: 'Neuf fentes découpent la cour d’arrivée en bandes. La nuit, chacune devient un trait de lumière.' },
  { id: 'bibliotheque', nom: 'Bibliothèque', niveau: 'rdc', r: [-24, -7, -18, 7], h: 4.2,
    sol: 'Chêne fumé', murs: 'Rayonnages en chêne noir sur 4 m', lumiere: 'Une baie cadrée sur le puy',
    texte: 'Une seule grande fenêtre, un cadre d’acier de 4 × 2,6 m, tournée vers le puy de Dôme.' },
  { id: 'table', nom: 'Salle à manger', niveau: 'rdc', r: [2.5, -1, 10.5, 7], h: 4.2,
    sol: 'Chêne huilé', murs: 'Verre au sud', lumiere: 'Suspension filaire au-dessus de la table',
    texte: 'Douze couverts face au bassin. La table est posée dans l’axe du soleil couchant d’été.' },
  { id: 'escalier', nom: 'Escalier', niveau: 'rdc', r: [2.5, -7, 10.5, -1], h: 7.8,
    sol: 'Marches de basalte en console', murs: 'Béton banché', lumiere: 'Fente verticale sur toute la hauteur',
    texte: 'Vingt-quatre marches de basalte scellées dans le voile, sans limon : elles flottent.' },
  { id: 'cuisine', nom: 'Cuisine', niveau: 'rdc', r: [10.5, -7, 18.5, 7], h: 4.2,
    sol: 'Basalte adouci', murs: 'Chêne noir, inox', lumiere: 'Îlot de 4,8 m éclairé par en dessous',
    texte: 'Un îlot monolithe de 4,80 m taillé dans un seul bloc de lave de Volvic.' },
  { id: 'spa', nom: 'Spa', niveau: 'rdc', r: [18.5, -7, 24, 7], h: 4.2,
    sol: 'Terrazzo de lave', murs: 'Verre à l’est et au sud', lumiere: 'Bassin intérieur éclairé par le fond',
    texte: 'Bain chaud, hammam et douche à l’est. On voit le lever du soleil depuis l’eau.' },

  // ---------- étage ----------
  { id: 'salon', nom: 'Salon d’étage', niveau: 'etage', r: [-10, -6, -2.5, 6], h: 3.0,
    sol: 'Chêne huilé', murs: 'Verre à l’ouest et au sud', lumiere: 'Ouvert sur le vide du hall',
    texte: 'Le salon des soirées longues : il regarde le hall d’un côté, les toits de lave de l’autre.' },
  { id: 'passerelle', nom: 'Passerelle', niveau: 'etage', r: [-2.5, -6, 2.5, -3.5], h: 3.0,
    sol: 'Caillebotis d’acier', murs: 'Garde-corps de verre', lumiere: 'Sous la verrière',
    texte: 'Deux mètres cinquante de large, suspendue au-dessus du hall : on traverse le vide.' },
  { id: 'galerie-haute', nom: 'Galerie haute', niveau: 'etage', r: [2.5, -6, 22, -1.5], h: 3.0,
    sol: 'Chêne huilé', murs: 'Basalte, bandeau vitré', lumiere: 'Bandeau de 60 cm sur 19 m',
    texte: 'Un bandeau vitré à hauteur des yeux file sur dix-neuf mètres, comme un horizon.' },
  { id: 'suite-1', nom: 'Suite Volvic', niveau: 'etage', r: [2.5, -1.5, 9, 6], h: 3.0, suite: true, prix: 640,
    sol: 'Chêne huilé', murs: 'Verre au sud, brise-soleil de basalte', lumiere: 'Plein sud',
    texte: 'Lit face à la vallée, douche à l’italienne en lave. Chambre pour deux.' },
  { id: 'suite-2', nom: 'Suite Pariou', niveau: 'etage', r: [9, -1.5, 15.5, 6], h: 3.0, suite: true, prix: 640,
    sol: 'Chêne huilé', murs: 'Verre au sud, brise-soleil de basalte', lumiere: 'Plein sud',
    texte: 'La suite du milieu : elle domine le bassin et ses reflets d’étoiles.' },
  { id: 'suite-3', nom: 'Suite Gravenoire', niveau: 'etage', r: [15.5, -1.5, 22, 6], h: 3.0, suite: true, prix: 680,
    sol: 'Chêne huilé', murs: 'Verre au sud, brise-soleil de basalte', lumiere: 'Sud et est',
    texte: 'La plus proche du porte-à-faux, avec une baignoire en pierre devant la baie.' },
  { id: 'suite-parentale', nom: 'Suite du Porte-à-faux', niveau: 'etage', r: [22, -6, 30, 6], h: 3.0, suite: true, prix: 980,
    sol: 'Chêne huilé', murs: 'Cadre vitré de 12 × 3 m à l’est', lumiere: 'Six mètres dans le vide',
    texte: 'La chambre avance de six mètres au-dessus du jardin, sans un poteau. Le lit regarde le lever du jour.' },

  // ---------- toit ----------
  { id: 'belvedere', nom: 'Belvédère', niveau: 'toit', r: [22, -6, 30, 6], h: 2.8,
    sol: 'Basalte flammé', murs: 'Ouvert, pergola d’acier', lumiere: 'Le ciel entier',
    texte: 'Au-dessus du porte-à-faux, une pergola d’acier et deux transats. La chaîne des Puys sur trente kilomètres.' },
  { id: 'bassin-ciel', nom: 'Bassin du ciel', niveau: 'toit', r: [8, -3, 20, 3], h: 0,
    sol: 'Eau, 12 cm', murs: 'Margelle de basalte', lumiere: 'Reflet des étoiles',
    texte: 'Douze centimètres d’eau noire sur le toit : par nuit calme, il double le ciel.' },
];

// Extérieurs nommés (pas de murs) : pour les plans et les fiches.
export const DEHORS = [
  { id: 'cour', nom: 'Cour d’arrivée', niveau: 'rdc', r: [-12, -32, 12, -16], sol: 'Gravier de pouzzolane rouge',
    texte: 'Une cour de pouzzolane rouge, la pierre de lave concassée du pays. Les pas crissent.' },
  { id: 'auvent', nom: 'Auvent', niveau: 'rdc', r: [-6, -16, 6, -12], sol: 'Basalte',
    texte: 'Un auvent de béton de 12 × 4 m, porté par le seul mur du vestibule.' },
  { id: 'terrasse', nom: 'Terrasse', niveau: 'rdc', r: [-24, 7, 24, 13.5], sol: 'Basalte flammé',
    texte: 'Quarante-huit mètres de dalles de basalte, au ras du séjour : la baie ouverte, dedans et dehors se confondent.' },
  { id: 'bassin', nom: 'Bassin à débordement', niveau: 'rdc', r: [-14, 14.5, 12, 18.5], sol: 'Mosaïque de lave',
    texte: 'Vingt-six mètres de nappe qui déborde vers la falaise d’orgues.' },
  { id: 'orgues', nom: 'Falaise d’orgues', niveau: 'rdc', r: [-40, 20, 40, 34], sol: 'Colonnes de basalte',
    texte: 'Des colonnes de lave refroidie, hexagonales, nées d’une coulée d’il y a quarante mille ans.' },
];

// Murs : [x0, z0, x1, z1], niveau, type, ouvertures [{ a: distance depuis le départ, l: largeur, b: allège, h: hauteur, t }]
// Types : basalte (façade, 0,45 m), beton (refend, 0,22 m), verre (façade vitrée), garde (garde-corps vitré, 1,05 m).
const fentes = (de, a, pas, b = 0.6, h = 3.0, l = 0.3) => {
  const o = []; for (let d = de; d <= a + 1e-6; d += pas) o.push({ a: d, l, b, h, t: 'fente' }); return o;
};
export const MURS = [
  // ===== RDC : façades =====
  { p: [-24, -7, -2.5, -7], n: 'rdc', t: 'basalte', o: fentes(7.2, 19.5, 1.6) },
  { p: [2.5, -7, 24, -7], n: 'rdc', t: 'basalte', o: [...fentes(8.6, 15.0, 1.6), { a: 18.4, l: 1.2, b: 0, h: 2.4, t: 'porte' }] },
  { p: [-2.5, -7, 2.5, -7], n: 'rdc', t: 'basalte', h: 4.5, o: [{ a: 0, l: 5, b: 0, h: 2.4, t: 'baie' }] }, // tympan au-dessus de l'entrée du hall
  { p: [-2.5, -12, -2.5, -7], n: 'rdc', t: 'basalte', h: 2.4 },
  { p: [2.5, -12, 2.5, -7], n: 'rdc', t: 'basalte', h: 2.4 },
  { p: [-2.5, -12, 2.5, -12], n: 'rdc', t: 'basalte', h: 2.4, o: [{ a: 1.7, l: 1.6, b: 0, h: 2.4, t: 'pivot' }] },
  { p: [-24, -7, -24, 7], n: 'rdc', t: 'basalte', o: [{ a: 5.0, l: 4.0, b: 0.7, h: 2.6, t: 'cadre' }] },
  { p: [-24, 7, -18, 7], n: 'rdc', t: 'basalte', o: [{ a: 1.4, l: 3.2, b: 0.4, h: 3.0, t: 'cadre' }] },
  { p: [-18, 7, 24, 7], n: 'rdc', t: 'verre', pas: 2.625 },
  { p: [24, -7, 24, 7], n: 'rdc', t: 'verre', pas: 2.333 },
  // ===== RDC : refends =====
  { p: [-18, -7, -18, 7], n: 'rdc', t: 'beton', o: [{ a: 1.6, l: 2.2, b: 0, h: 3.0, t: 'baie' }, { a: 8.4, l: 2.2, b: 0, h: 3.0, t: 'baie' }] },
  { p: [-12.5, -2, -8.5, -2], n: 'rdc', t: 'basalte', foyer: true },
  { p: [-2.5, -7, -2.5, 7], n: 'rdc', t: 'beton', h: 7.8, o: [{ a: 0.6, l: 3.8, b: 0, h: 3.2, t: 'baie' }, { a: 7.2, l: 5.2, b: 0, h: 4.2, t: 'baie' }] },
  { p: [2.5, -7, 2.5, 7], n: 'rdc', t: 'beton', h: 7.8, o: [{ a: 1.6, l: 3.0, b: 0, h: 3.0, t: 'baie' }, { a: 1.6, l: 3.0, b: 4.5, h: 2.6, t: 'baie' }, { a: 8.6, l: 4.6, b: 0, h: 4.2, t: 'baie' }] },
  { p: [2.5, -1, 10.5, -1], n: 'rdc', t: 'beton' },
  { p: [10.5, -7, 10.5, 7], n: 'rdc', t: 'beton', o: [{ a: 1.4, l: 1.4, b: 0, h: 2.6, t: 'baie' }, { a: 7.6, l: 4.8, b: 0, h: 3.4, t: 'baie' }] },
  { p: [18.5, -7, 18.5, 7], n: 'rdc', t: 'verre', pas: 2.333, o: [{ a: 2.0, l: 1.2, b: 0, h: 2.6, t: 'porte' }] },
  // ===== étage : façades =====
  { p: [-10, -6, 30, -6], n: 'etage', t: 'basalte', o: [{ a: 13.0, l: 18.6, b: 1.25, h: 0.6, t: 'bandeau' }, { a: 3.0, l: 3.6, b: 0.5, h: 2.1, t: 'cadre' }, { a: 34.0, l: 4.0, b: 0.6, h: 2.0, t: 'cadre' }] },
  { p: [-10, 6, 30, 6], n: 'etage', t: 'verre', pas: 1.6, ailettes: true },
  { p: [-10, -6, -10, 6], n: 'etage', t: 'verre', pas: 2.4 },
  { p: [30, -6, 30, 6], n: 'etage', t: 'verre', pas: 4.0, cadre: true },
  // ===== étage : intérieur =====
  { p: [-2.5, -3.5, 2.5, -3.5], n: 'etage', t: 'garde' },
  { p: [-2.5, -3.5, -2.5, 6], n: 'etage', t: 'garde' },
  { p: [2.5, -3.5, 2.5, -1.5], n: 'etage', t: 'garde' },
  { p: [2.5, -1.5, 2.5, 6], n: 'etage', t: 'beton' },
  { p: [2.5, -1.5, 22, -1.5], n: 'etage', t: 'beton', o: [{ a: 1.0, l: 1.0, b: 0, h: 2.4, t: 'porte' }, { a: 7.6, l: 1.0, b: 0, h: 2.4, t: 'porte' }, { a: 14.1, l: 1.0, b: 0, h: 2.4, t: 'porte' }] },
  { p: [9, -1.5, 9, 6], n: 'etage', t: 'beton' },
  { p: [15.5, -1.5, 15.5, 6], n: 'etage', t: 'beton' },
  { p: [22, -6, 22, 6], n: 'etage', t: 'beton', o: [{ a: 1.6, l: 1.2, b: 0, h: 2.4, t: 'porte' }] },
  // ===== toit : garde-corps =====
  { p: [-10, -6, 30, -6], n: 'toit', t: 'garde' },
  { p: [-10, 6, 30, 6], n: 'toit', t: 'garde' },
  { p: [-10, -6, -10, 6], n: 'toit', t: 'garde' },
  { p: [30, -6, 30, 6], n: 'toit', t: 'garde' },
];

// Dalles : dessus à y, rectangle, épaisseur, trous (vide du hall, trémies).
export const DALLES = [
  { y: 0, r: [-24, -12, 24, 7], e: 0.6, nom: 'socle' },
  { y: 4.5, r: [-24, -7, 24, 7], e: 0.3, trous: [[-2.5, -3.5, 2.5, 6], [4.1, -7, 10.5, -3.7]] },
  { y: 4.5, r: [24, -6, 30, 6], e: 0.3 },
  { y: 7.8, r: [-10, -6, 30, 6], e: 0.35, trous: [[-2.5, -3.5, 2.5, 6], [2.5, -6, 6, -3]] },
  { y: 2.4, r: [-2.5, -12, 2.5, -7], e: 0.3 },
  { y: 3.0, r: [-6, -16, 6, -12], e: 0.4 },
];

// Escalier : 22 marches de basalte (giron 0,28, hauteur 0,205) en console dans un voile de béton à z = -5,75,
// montant d'est en ouest ; derrière le voile, une fente de lumière sur toute la hauteur.
export const ESCALIER = { x0: 10.3, n: 22, giron: 0.28, z0: -5.62, z1: -3.75, voile: -5.75 };
export const VERRIERE = { r: [-2.5, -3.5, 2.5, 6], y: 7.8 };
export const BASSIN = { r: [-14, 14.5, 12, 18.5], y: -0.08 };
export const BASSIN_CIEL = { r: [8, -3, 20, 3], y: 7.8 };
export const TOIT_VEGETAL = { r: [-24, -7, -10, 7], y: 4.5 };

// Chapitres de la visite guidée.
export const CHAPITRES = [
  { id: 'arrivee', piece: 'cour', titre: 'Arriver de nuit', sur: 'Cour d’arrivée' },
  { id: 'seuil', piece: 'vestibule', titre: 'Le seuil', sur: 'Auvent et vestibule' },
  { id: 'hall', piece: 'hall', titre: 'Sept mètres quatre-vingts', sur: 'Hall' },
  { id: 'sejour', piece: 'sejour', titre: 'Une baie de quinze mètres', sur: 'Séjour' },
  { id: 'bibliotheque', piece: 'bibliotheque', titre: 'Un seul cadre', sur: 'Bibliothèque' },
  { id: 'table', piece: 'cuisine', titre: 'Un bloc de lave', sur: 'Table et cuisine' },
  { id: 'spa', piece: 'spa', titre: 'L’eau chaude à l’est', sur: 'Spa' },
  { id: 'passerelle', piece: 'passerelle', titre: 'Traverser le vide', sur: 'Passerelle et suites' },
  { id: 'porte-a-faux', piece: 'suite-parentale', titre: 'Six mètres dans le vide', sur: 'Suite du Porte-à-faux' },
  { id: 'toit', piece: 'belvedere', titre: 'Le ciel posé sur le toit', sur: 'Toit et falaise d’orgues' },
];

// ---------- outils ----------
export const surface = (r) => Math.abs((r[2] - r[0]) * (r[3] - r[1]));
export const piece = (id) => PIECES.find((p) => p.id === id) || DEHORS.find((p) => p.id === id);
export const centre = (r) => [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2];
export const totalHabitable = () => PIECES.filter((p) => p.niveau !== 'toit').reduce((s, p) => s + surface(p.r), 0);
