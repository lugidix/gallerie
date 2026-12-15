// Le trajet de la visite guidée : un seul p de 0 à 1, des plans (suites d'images clés) reliés par des raccords.
// Dans un plan, la position et le point regardé suivent deux courbes Catmull-Rom ; entre deux plans, fondu au noir.
import * as THREE from 'three';
import { MURS, NIVEAUX, PIECES, DEHORS, CHAPITRES, ESCALIER } from './plan.js';
import { decouper } from './plans.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const OEIL = 1.65, E = NIVEAUX.etage.y + OEIL, T = NIVEAUX.toit.y + OEIL;
// hauteur de l'œil sur l'escalier (la marche sous la caméra + 1,65 m)
const surMarche = (x) => Math.min(NIVEAUX.etage.y, Math.max(0, (ESCALIER.x0 - x) / ESCALIER.giron) * NIVEAUX.etage.y / ESCALIER.n) + OEIL + 0.05;

// [p, position, point regardé, raccord ?]
const CLES = [
  // 01 · arriver de nuit : on descend au-dessus des pins vers la cour
  [0.000, V(-70, 46, -120), V(4, 0, -4)],
  [0.040, V(-34, 22, -78), V(2, 1, -10)],
  [0.075, V(-9, 5.5, -50), V(0, 1.6, -14)],
  [0.100, V(-1.2, 1.7, -33), V(0, 1.6, -14)],
  // 02 · le seuil : sous l'auvent, la porte pivote, vestibule bas
  [0.130, V(0, OEIL, -22), V(0, 1.5, -12)],
  [0.152, V(0, OEIL, -14.2), V(0, 1.55, -10)],
  [0.178, V(0, OEIL, -10.0), V(0, 1.75, -4)],
  // 03 · le hall : on lève les yeux, puis la vallée
  [0.205, V(0, OEIL, -6.2), V(0, 4.6, 0)],
  [0.235, V(0.3, OEIL, -3.5), V(0, 7.5, 2)],
  [0.265, V(0, OEIL, 0), V(0, 1.2, 14)],
  // 04 · le séjour : le feu, puis la baie
  [0.300, V(-2.0, OEIL, 3.0), V(-10.5, 0.9, -2)],
  [0.330, V(-7, 1.6, 5.2), V(-10.5, 0.9, -1.8)],
  [0.355, V(-12.5, 1.6, 4.8), V(-4, 1.1, 10)],
  // 05 · la bibliothèque, un seul cadre ouvert sur le sud
  [0.385, V(-16, OEIL, 2.6), V(-23.5, 1.9, 1.5)],
  [0.410, V(-19.4, OEIL, 2.5), V(-23.5, 2.2, -3)],
  [0.440, V(-21, 2.4, 5.2), V(-23, 1.8, -6)],
  // 06 · retour par le hall vers la table et la cuisine
  [0.465, V(-16.2, OEIL, 2.5), V(-2, 1.6, 3.5)],
  [0.490, V(-3.5, OEIL, 3.6), V(8, 1.4, 3.6)],
  [0.510, V(3.4, OEIL, 5.6), V(7, 1.0, 2.2)],
  [0.530, V(9.6, 1.75, 4.4), V(14.5, 0.9, 0)],
  [0.555, V(12, 1.75, 4.0), V(15, 1.0, -4)],
  // 07 · le spa, par la porte vitrée
  [0.585, V(16.8, 1.7, -3.6), V(19.6, 1.4, -4.4)],
  [0.600, V(19.3, 1.7, -4.4), V(21.5, 0.6, 1)],
  [0.625, V(20.2, 1.7, -5.2), V(21.4, 0.4, 5)],
  // 08 · l'escalier en console, le palier, la passerelle au-dessus du vide
  [0.655, V(17.6, 1.75, -4.4), V(12, 1.6, -4.7)],
  [0.675, V(11.2, 1.75, -4.7), V(6, 3.2, -4.7)],
  [0.700, V(8.0, surMarche(8.0), -4.7), V(3.5, 5.6, -4.7)],
  [0.720, V(5.0, surMarche(5.0), -4.7), V(1, E, -4.7)],
  [0.738, V(3.3, E, -4.5), V(-2, 6.0, -4.6)],
  [0.758, V(0, E, -4.8), V(0, 4.0, 5)],
  // 09 · la galerie haute, la suite du porte-à-faux et sa baie cadrée
  [0.785, V(3.3, E, -2.6), V(12, 6.0, -3.0)],
  [0.810, V(12, E, -3.2), V(21, 6.0, -3.6)],
  [0.835, V(21.2, E, -3.8), V(24, 6.1, -3.6)],
  [0.855, V(23.4, E, -3.6), V(30, 5.6, 2.5)],
  [0.875, V(24.2, 6.4, 0.2), V(30, 5.8, 3)],
  // 10 · raccord sur le toit, le bassin du ciel, le belvédère, puis on s'éloigne au-dessus de la falaise
  [0.895, V(6.5, T, 1.8), V(14, 8.0, 0), true],
  [0.925, V(20.5, T, 2.5), V(30, 9.2, -2)],
  [0.950, V(27, T, 4.0), V(5, 2, 60)],
  [0.975, V(34, 13, 42), V(2, 3, 0)],
  [1.000, V(10, 16, 78), V(0, 2.5, 4)],
];

// découpe en plans aux raccords
const PLANS = [];
for (const c of CLES) {
  if (!PLANS.length || c[3]) PLANS.push({ cles: [] });
  PLANS[PLANS.length - 1].cles.push(c);
}
for (const pl of PLANS) {
  pl.p0 = pl.cles[0][0]; pl.p1 = pl.cles[pl.cles.length - 1][0];
  const pos = pl.cles.map((c) => c[1]), vis = pl.cles.map((c) => c[2]);
  if (pos.length === 1) { pos.push(pos[0].clone()); vis.push(vis[0].clone()); }
  pl.pos = new THREE.CatmullRomCurve3(pos, false, 'centripetal');
  pl.vis = new THREE.CatmullRomCurve3(vis, false, 'centripetal');
}
export const RACCORDS = PLANS.slice(1).map((pl) => pl.p0);

// début de chaque chapitre, dans l'ordre de CHAPITRES
export const DEBUTS = [0, 0.105, 0.19, 0.28, 0.37, 0.455, 0.57, 0.64, 0.775, 0.89];
export const chapitreA = (p) => { let i = 0; while (i < DEBUTS.length - 1 && p >= DEBUTS[i + 1]) i++; return i; };
// p où chaque chapitre se pose (milieu de sa première image clé utile)
// où s'arrête la caméra quand on saute à un chapitre : le plan qui montre le mieux la pièce
export const POSE = [0.085, 0.15, 0.205, 0.292, 0.382, 0.467, 0.582, 0.758, 0.865, 0.925];

// Pose la caméra à l'instant p. Renvoie l'opacité du voile noir (raccords).
export function poser(p, pos, vis) {
  p = Math.min(1, Math.max(0, p));
  let pl = PLANS[0];
  for (const x of PLANS) if (p >= x.p0) pl = x;
  const k = pl.cles;
  let i = 0; while (i < k.length - 2 && p > k[i + 1][0]) i++;
  const seg = k.length > 1 ? Math.min(1, Math.max(0, (p - k[i][0]) / ((k[i + 1]?.[0] ?? k[i][0] + 1) - k[i][0]))) : 0;
  const t = k.length > 1 ? (i + seg) / (k.length - 1) : 0;
  pl.pos.getPoint(t, pos); pl.vis.getPoint(t, vis);
  let voile = 0;
  for (const r of RACCORDS) voile = Math.max(voile, 1 - Math.min(1, Math.abs(p - r) / 0.012));
  return voile;
}
// la porte pivotante s'ouvre quand on arrive sous l'auvent
export const ouverturePorte = (p) => { const t = Math.min(1, Math.max(0, (p - 0.128) / 0.024)); return t * t * (3 - 2 * t); };

// ---------- vues des pièces (fiche « voir en 3D », visite libre) ----------
const VUES = {
  cour: [V(-9, 1.7, -31), V(0, 2.4, -10)],
  auvent: [V(0, 1.7, -24), V(0, 2, -12)],
  terrasse: [V(-17, 2.2, 13), V(0, 3.4, 2)],
  bassin: [V(-12, 1.6, 13.8), V(12, -1.5, 34)],
  orgues: [V(22, -6, 62), V(0, -4, 20)],
  vestibule: [V(0, OEIL, -11.2), V(0, 1.75, -4)],
  hall: [V(0, OEIL, -6), V(0, 6, 3)],
  sejour: [V(-3.4, OEIL, -1.2), V(-12, 1.0, 4)],
  galerie: [V(-3.4, OEIL, -4.5), V(-16, 1.4, -5.2)],
  bibliotheque: [V(-19.4, OEIL, 2.5), V(-23.5, 2.2, -3)],
  table: [V(3.4, OEIL, 5.6), V(7, 1.0, 2.2)],
  escalier: [V(11.2, 1.75, -4.7), V(4, 4, -4.7)],
  cuisine: [V(12, 1.75, 4.0), V(15, 1.0, -4)],
  spa: [V(19.3, 1.7, -4.4), V(21.5, 0.6, 1)],
  salon: [V(-3.4, E, -4.8), V(-8, 5.2, 3)],
  passerelle: [V(0, E, -4.8), V(0, 4.0, 5)],
  'galerie-haute': [V(3.3, E, -2.6), V(14, 6.0, -3.2)],
  'suite-parentale': [V(23.4, E, -3.6), V(30, 5.6, 2.5)],
  belvedere: [V(27, T, 4.0), V(5, 2, 60)],
  'bassin-ciel': [V(6.5, T, 1.8), V(14, 8.0, 0)],
};
export function vuePiece(id) {
  if (VUES[id]) return { pos: VUES[id][0].clone(), vis: VUES[id][1].clone() };
  const p = PIECES.find((x) => x.id === id) || DEHORS.find((x) => x.id === id);
  if (!p) return null;
  const [x0, z0, x1, z1] = p.r, y = NIVEAUX[p.niveau].y;
  // depuis le côté nord (la porte), regard vers la vallée
  return { pos: V(x0 + (x1 - x0) * 0.22, y + OEIL, z0 + 0.9), vis: V(x0 + (x1 - x0) * 0.7, y + 1.0, z1 + 2) };
}
// une vue est « dedans » si elle tombe dans l'emprise de la maison : on y va en fondu, pas en vol
export const dedans = (v) => v.x > -24.5 && v.x < 30.5 && v.z > -12.5 && v.z < 7.5 && v.y < 10.5;

// ---------- vérification : le trajet ne traverse ni mur plein ni vitre ----------
export function verifierParcours(pas = 0.0005) {
  const a = V(0, 0, 0), b = V(0, 0, 0), va = V(0, 0, 0), vb = V(0, 0, 0), heurts = [];
  poser(0, a, va);
  for (let p = pas; p <= 1 + 1e-9; p += pas) {
    if (RACCORDS.some((r) => p >= r && p - pas < r)) { poser(p, a, va); continue; }
    poser(p, b, vb);
    for (const m of MURS) {
      const [x0, z0, x1, z1] = m.p, hor = z0 === z1, N = NIVEAUX[m.n];
      const H = m.h || (m.t === 'garde' ? 1.05 : N.haut);
      const c = hor ? z0 : x0, ua = hor ? a.z : a.x, ub = hor ? b.z : b.x;
      if ((ua - c) * (ub - c) > 0 || ua === ub) continue;
      const t = (c - ua) / (ub - ua), le = hor ? a.x + (b.x - a.x) * t : a.z + (b.z - a.z) * t, y = a.y + (b.y - a.y) * t;
      const lo = Math.min(hor ? x0 : z0, hor ? x1 : z1), hi = Math.max(hor ? x0 : z0, hor ? x1 : z1);
      if (le < lo - 0.05 || le > hi + 0.05 || y < N.y || y > N.y + H) continue;
      const d = le - (hor ? Math.min(x0, x1) : Math.min(z0, z1));
      const ouvert = decouper(m).ouv.some((o) => d > o.a + 0.15 && d < o.a + o.l - 0.15 && y > N.y + o.b && y < N.y + o.b + o.h && o.t !== 'fente' && o.t !== 'cadre' && o.t !== 'bandeau');
      if (!ouvert) heurts.push({ p: +p.toFixed(4), mur: m.p.join(','), n: m.n, t: m.t });
    }
    a.copy(b); va.copy(vb);
  }
  return heurts;
}
export { CHAPITRES };
