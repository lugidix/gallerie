// Le bâti de la Maison des Orgues, construit à partir de plan.js : dalles évidées, murs percés,
// façades vitrées, escalier en console, verrière, porte pivotante, bassins, pergola.
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { NIVEAUX, PIECES, MURS, DALLES, VERRIERE, BASSIN, BASSIN_CIEL, TOIT_VEGETAL, ESCALIER } from './plan.js';
import { decouper } from './plans.js';
import { pbr, M, Lot, lumiere, animes, uvMonde } from './lib.js';

export const MAT_LUEUR = lumiere(0xffc58a, 2.4);
export const MAT_FENTE = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffb46a).multiplyScalar(1.6), toneMapped: false, side: THREE.DoubleSide });
export const MAT_BASSIN = lumiere(0x8fd0d8, 2.0);

export const MAT = {};
function matieres() {
  Object.assign(MAT, {
    basalte: pbr('volcanic_rock_tiles', { color: 0x9a968e, normal: 1.3 }),
    basalteSol: pbr('volcanic_herringbone_01', { color: 0x8c8a85, normal: 0.9, rough: 0.9 }),
    basalteAdouci: pbr('dark_rock', { color: 0xbab6ae, rough: 0.55, env: 1.2 }),
    beton: pbr('brushed_concrete', { color: 0xd6d1c8, normal: 0.8 }),
    plafond: pbr('grey_plaster', { color: 0xbcb7ae, normal: 0.5 }),
    chene: pbr('oak_veneer_01', { color: 0xc9b49a, rough: 0.75 }),
    cheneNoir: pbr('black_oak_veneer', { color: 0x4a4540, rough: 0.6 }),
    corten: pbr('rusty_metal_02', { color: 0x8a4a2c, rough: 0.9, normal: 1.2 }),
    terrazzo: pbr('terrazzo_tiles', { color: 0x5a524c, rough: 0.4 }),
    dallage: pbr('slate_floor', { color: 0x9a948c, rough: 0.85 }),
    sedum: pbr('sparse_grass', { color: 0x7d8466 }),
    caillebotis: new THREE.MeshStandardMaterial({ color: 0x2a2b2d, metalness: 0.85, roughness: 0.5 }),
  });
}
// Le sol d'une pièce se lit dans sa fiche (plan.js) : une seule source pour la 3D et le texte.
const SOL = (txt = '') => {
  if (/Chêne fumé/.test(txt)) return MAT.cheneNoir;
  if (/Chêne/.test(txt)) return MAT.chene;
  if (/adouci|Marches/.test(txt)) return MAT.basalteAdouci;
  if (/Basalte/.test(txt)) return MAT.basalteSol;
  if (/Terrazzo/.test(txt)) return MAT.terrazzo;
  if (/Caillebotis/.test(txt)) return MAT.caillebotis;
  return MAT.beton;
};

// Rectangle moins des trous : découpe en bandes sur la grille des bords.
export function rectsMoins(r, trous = []) {
  const xs = [...new Set([r[0], r[2], ...trous.flatMap((t) => [t[0], t[2]])])].filter((x) => x >= r[0] && x <= r[2]).sort((a, b) => a - b);
  const zs = [...new Set([r[1], r[3], ...trous.flatMap((t) => [t[1], t[3]])])].filter((z) => z >= r[1] && z <= r[3]).sort((a, b) => a - b);
  const out = [];
  for (let j = 0; j < zs.length - 1; j++) {
    let run = null;
    for (let i = 0; i < xs.length - 1; i++) {
      const cx = (xs[i] + xs[i + 1]) / 2, cz = (zs[j] + zs[j + 1]) / 2;
      const dedans = trous.some((t) => cx > t[0] && cx < t[2] && cz > t[1] && cz < t[3]);
      if (!dedans) { if (run) run[2] = xs[i + 1]; else run = [xs[i], zs[j], xs[i + 1], zs[j + 1]]; }
      else if (run) { out.push(run); run = null; }
    }
    if (run) out.push(run);
  }
  return out;
}

const EP = { basalte: 0.45, beton: 0.22, verre: 0.14, garde: 0.06 };

export function construireMaison(scene) {
  matieres();
  const G = new THREE.Group(); G.name = 'maison'; scene.add(G);
  const L = new Lot(), vitres = new Lot(), lueurs = new Lot();
  const sources = [];   // points de lumière proposés : main.js n'en allume que quelques-uns près de la caméra

  // ---------- dalles ----------
  for (const d of DALLES) {
    const mat = d.e >= 0.6 ? MAT.basalte : MAT.beton;
    for (const r of rectsMoins(d.r, d.trous)) L.boite(mat, r[0], d.y - d.e, r[1], r[2], d.y, r[3], 2.2);
  }
  // rives de dalle en basalte : le bandeau sombre qui dessine les deux niveaux en façade
  L.boite(MAT.basalte, -24.25, 4.18, 6.95, 24.25, 4.52, 7.25, 1.2);
  L.boite(MAT.basalte, -10.2, 7.42, 5.95, 30.2, 7.82, 6.25, 1.2);
  L.boite(MAT.basalte, -10.2, 7.42, -6.25, 30.2, 7.82, -5.95, 1.2);
  L.boite(MAT.basalte, 29.95, 4.18, -6.25, 30.25, 7.82, -5.95, 1.2);
  L.boite(MAT.basalte, 29.95, 4.18, 5.95, 30.25, 7.82, 6.25, 1.2);

  // ---------- sols et plafonds ----------
  for (const p of PIECES) {
    if (p.niveau === 'toit') continue;
    const y = NIVEAUX[p.niveau].y, mat = SOL(p.sol), [x0, z0, x1, z1] = p.r;
    if (p.id !== 'escalier') L.boite(mat, x0, y + 0.001, z0, x1, y + 0.02, z1, mat === MAT.chene ? 1.6 : 1.4);
    if (p.vide || p.id === 'escalier' || p.id === 'passerelle') continue;
    const yp = y + p.h;
    L.boite(MAT.plafond, x0, yp - 0.012, z0, x1, yp, z1, 3);
    // fente lumineuse au plafond, le long du grand côté, à 70 cm du mur nord
    const long = (x1 - x0) >= (z1 - z0), lg = (long ? x1 - x0 : z1 - z0) - 1.2;
    if (lg > 1.5) {
      const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      lueurs.ajouter(MAT_LUEUR, new THREE.BoxGeometry(long ? lg : 0.05, 0.01, long ? 0.05 : lg).translate(long ? cx : x0 + 0.7, yp - 0.02, long ? z0 + 0.7 : cz));
      sources.push({ id: p.id, p: new THREE.Vector3(cx, yp - 0.5, cz), c: 0xffc58a, i: 7, d: Math.max(9, lg) });
    }
  }

  // ---------- murs ----------
  const flammes = [];
  for (const m of MURS) murer(m);

  function murer(m) {
    const N = NIVEAUX[m.n], y0 = N.y, H = m.h || (m.t === 'garde' ? 1.05 : N.haut);
    const e = EP[m.t], { L: lg, ouv, pleins } = decouper(m);
    const [x0, z0] = m.p, hor = m.p[1] === m.p[3];
    // côté extérieur du mur, pour poser cadres et ailettes dehors
    const ext = hor ? (z0 > 0 ? 1 : -1) : (x0 > 3 ? 1 : -1);
    const box = (mat, a, b, ya, yb, ep = e, decal = 0, s = 2) => {
      if (b - a < 1e-3 || yb - ya < 1e-3) return;
      if (hor) L.boite(mat, x0 + a, ya, z0 - ep / 2 + decal, x0 + b, yb, z0 + ep / 2 + decal, s);
      else L.boite(mat, x0 - ep / 2 + decal, ya, z0 + a, x0 + ep / 2 + decal, yb, z0 + b, s);
    };
    const vitre = (a, b, ya, yb, mat = M.verre) => {
      if (b - a < 1e-3 || yb - ya < 1e-3) return;
      if (hor) vitres.ajouter(mat, new THREE.BoxGeometry(b - a, yb - ya, 0.02).translate(x0 + (a + b) / 2, (ya + yb) / 2, z0));
      else vitres.ajouter(mat, new THREE.BoxGeometry(0.02, yb - ya, b - a).translate(x0, (ya + yb) / 2, z0 + (a + b) / 2));
    };

    if (m.t === 'garde') {   // garde-corps : verre feuilleté et main courante d'acier
      vitre(0, lg, y0, y0 + H, M.verreGarde);
      box(M.acierNoir, 0, lg, y0 + H - 0.01, y0 + H + 0.03, 0.05);
      return;
    }
    if (m.t === 'verre') {   // façade vitrée : montants fins tous les « pas », traverses haute et basse
      const pas = m.pas || 2.4, yh = y0 + H, porte = ouv.find((o) => o.t === 'porte');
      for (let d = 0; d < lg - 1e-3; d += pas) {
        const a = d + 0.03, b = Math.min(lg, d + pas) - 0.03;
        if (porte && a < porte.a + porte.l && b > porte.a) {
          vitre(a, porte.a, y0, yh); vitre(porte.a + porte.l, b, y0, yh); vitre(porte.a, porte.a + porte.l, y0 + porte.h, yh);
          box(M.acierNoir, porte.a, porte.a + porte.l, y0 + porte.h - 0.03, y0 + porte.h, 0.08);
        } else vitre(a, b, y0, yh);
      }
      for (let d = 0; d <= lg + 1e-3; d += pas) box(M.acierNoir, Math.max(0, d - 0.03), Math.min(lg, d + 0.03), y0, yh, 0.12);
      box(M.acierNoir, 0, lg, y0, y0 + 0.06, 0.14); box(M.acierNoir, 0, lg, yh - 0.08, yh, 0.14);
      if (m.ailettes) for (let d = pas; d < lg - 1e-3; d += pas) box(MAT.basalte, d - 0.07, d + 0.07, y0 - 0.3, yh + 0.32, 0.8, ext * 0.42, 1.2);
      if (m.cadre) {   // cadre de corten épais autour de la grande baie du porte-à-faux
        const c = 0.32, prof = 0.7, dec = ext * 0.3;
        box(MAT.corten, -0.3, lg + 0.3, y0 - 0.3, y0, prof, dec, 1.5); box(MAT.corten, -0.3, lg + 0.3, yh, yh + 0.32, prof, dec, 1.5);
        box(MAT.corten, -0.3, c - 0.3, y0, yh, prof, dec, 1.5); box(MAT.corten, lg - c + 0.3, lg + 0.3, y0, yh, prof, dec, 1.5);
      }
      return;
    }
    // mur plein (basalte ou béton) percé d'ouvertures
    const mat = m.t === 'basalte' ? MAT.basalte : MAT.beton, s = m.t === 'basalte' ? 2 : 3;
    for (const [a, b] of pleins) box(mat, a, b, y0, y0 + H, e, 0, s);
    // ouvertures empilées sur la même largeur (baie du RDC, baie du palier) : on remplit les trumeaux entre elles
    const piles = new Map();
    for (const o of ouv) { const k = `${o.a}|${o.l}`; if (!piles.has(k)) piles.set(k, []); piles.get(k).push(o); }
    for (const pile of piles.values()) {
      pile.sort((p, q) => p.b - q.b);
      let bas = y0;
      for (const o of pile) { box(mat, o.a, o.a + o.l, bas, y0 + o.b, e, 0, s); bas = Math.min(y0 + H, y0 + o.b + o.h); }
      box(mat, pile[0].a, pile[0].a + pile[0].l, bas, y0 + H, e, 0, s);
    }
    for (const o of ouv) {
      const ya = y0 + o.b, yb = Math.min(y0 + H, ya + o.h);
      if (o.t === 'fente' || o.t === 'cadre' || o.t === 'bandeau') {
        vitre(o.a, o.a + o.l, ya, yb);
        const t = o.t === 'cadre' ? 0.09 : 0.05, prof = o.t === 'cadre' ? e + 0.24 : e + 0.04;
        const mt = o.t === 'cadre' ? MAT.corten : M.acierNoir;
        box(mt, o.a - t, o.a, ya - t, yb + t, prof); box(mt, o.a + o.l, o.a + o.l + t, ya - t, yb + t, prof);
        box(mt, o.a, o.a + o.l, ya - t, ya, prof); box(mt, o.a, o.a + o.l, yb, yb + t, prof);
        if (o.t === 'fente' && m.n === 'rdc') {   // vue de dehors, la nuit : un trait de lumière chaude
          const g = new THREE.PlaneGeometry(o.l * 0.9, yb - ya);
          if (hor) g.translate(x0 + o.a + o.l / 2, (ya + yb) / 2, z0 - ext * 0.24);
          else g.rotateY(Math.PI / 2).translate(x0 - ext * 0.24, (ya + yb) / 2, z0 + o.a + o.l / 2);
          lueurs.ajouter(MAT_FENTE, g);
        }
      }
      if (o.t === 'porte') {   // porte intérieure en chêne fumé, entrouverte
        const g = new THREE.Group();
        const v = new THREE.Mesh(new THREE.BoxGeometry(o.l - 0.02, o.h - 0.02, 0.05), MAT.cheneNoir);
        v.position.set((o.l - 0.02) / 2, o.h / 2, 0); v.castShadow = true; g.add(v);
        if (hor) g.position.set(x0 + o.a, y0, z0); else { g.position.set(x0, y0, z0 + o.a); g.rotation.y = -Math.PI / 2; }
        g.rotation.y += -0.5;
        G.add(g);
      }
    }
    if (m.foyer) {   // poêle de masse : banquette de pierre, foyer vitré, flammes
      const [fx0, , fx1, fz] = m.p, cx = (fx0 + fx1) / 2;
      L.boite(MAT.basalteAdouci, fx0 - 0.2, 0, fz + 0.22, fx1 + 0.2, 0.42, fz + 0.9, 1.5);
      L.boite(M.noir, cx - 0.7, 0.5, fz + 0.2, cx + 0.7, 1.32, fz + 0.23, 2);
      box(MAT.corten, (cx - fx0) - 0.74, (cx - fx0) + 0.74, 0.46, 0.5, e + 0.06);
      box(MAT.corten, (cx - fx0) - 0.74, (cx - fx0) + 0.74, 1.32, 1.36, e + 0.06);
      for (let k = 0; k < 5; k++) flammes.push(new THREE.Vector3(cx - 0.44 + k * 0.22, 0.52, fz + 0.26));
      sources.push({ id: 'sejour', p: new THREE.Vector3(cx, 0.9, fz + 1.3), c: 0xff8a3a, i: 12, d: 9, feu: true });
    }
  }

  // ---------- escalier : 24 marches de basalte en console dans le voile nord ----------
  const { x0: ex0, n: nM, giron, z0: ez0, z1: ez1, voile } = ESCALIER, haut = NIVEAUX.etage.y, course = nM * giron;
  for (let i = 0; i < nM; i++) {
    const x = ex0 - i * giron, y = (i + 1) * haut / nM;
    L.boite(MAT.basalteAdouci, x - giron - 0.02, y - 0.1, ez0, x, y, ez1, 1);
  }
  L.boite(MAT.beton, 2.5, 0, voile - 0.11, 10.5, 7.8, voile + 0.11, 3);   // voile porteur des marches
  lueurs.ajouter(MAT_LUEUR, new THREE.BoxGeometry(0.04, 7.4, 0.04).translate(2.6, 3.9, -6.4));   // fente de lumière derrière le voile
  sources.push({ id: 'escalier', p: new THREE.Vector3(6.5, 3.5, -6.4), c: 0xffc58a, i: 8, d: 10 });
  const gc = new THREE.Shape(); gc.moveTo(0, 0); gc.lineTo(course, haut); gc.lineTo(course, haut + 1.05); gc.lineTo(0, 1.05); gc.closePath();
  vitres.ajouter(M.verreGarde, new THREE.ShapeGeometry(gc).translate(-ex0, 0.05, 0).scale(-1, 1, 1).translate(0, 0, ez1 + 0.02));

  // ---------- verrière au-dessus du hall ----------
  {
    const [x0, z0, x1, z1] = VERRIERE.r, y = VERRIERE.y;
    vitres.ajouter(M.verre, new THREE.BoxGeometry(x1 - x0, 0.02, z1 - z0).translate((x0 + x1) / 2, y + 0.2, (z0 + z1) / 2));
    for (let z = z0; z <= z1 + 1e-3; z += 1.9) L.boite(M.acierNoir, x0, y - 0.05, z - 0.04, x1, y + 0.2, z + 0.04, 2);
    L.boite(M.acierNoir, -0.04, y - 0.05, z0, 0.04, y + 0.2, z1, 2);
    L.boite(MAT.basalte, x0 - 0.3, y, z0 - 0.3, x0, y + 0.45, z1 + 0.3, 1.2);
    L.boite(MAT.basalte, x1, y, z0 - 0.3, x1 + 0.3, y + 0.45, z1 + 0.3, 1.2);
  }

  // ---------- porte pivotante d'entrée : basalte sur âme d'acier, 1,60 × 2,40, pivot au tiers ----------
  const pivot = new THREE.Group(); pivot.position.set(-0.8 + 1.6 / 3, 0, -12); G.add(pivot);
  const vantail = new THREE.Mesh(uvMonde(new THREE.BoxGeometry(1.6, 2.38, 0.12).translate(1.6 / 2 - 1.6 / 3, 1.2, 0), 1.2), MAT.basalte);
  vantail.castShadow = true; pivot.add(vantail);
  const poignee = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.4, 0.05), MAT.corten);
  poignee.position.set(0.95, 1.2, -0.1); pivot.add(poignee);

  // ---------- auvent : rive en corten et ligne de lumière dessous ----------
  L.boite(MAT.corten, -6.05, 2.58, -16.05, 6.05, 3.02, -15.95, 1.2);
  lueurs.ajouter(MAT_LUEUR, new THREE.BoxGeometry(10, 0.01, 0.06).translate(0, 2.59, -14.2));
  sources.push({ id: 'cour', p: new THREE.Vector3(0, 2.2, -14), c: 0xffc58a, i: 8, d: 10 });

  // ---------- bassin à débordement : vrai miroir ----------
  {
    const [x0, z0, x1, z1] = BASSIN.r;
    L.boite(MAT.basalteAdouci, x0 - 0.5, -0.02, z0 - 0.5, x1 + 0.5, 0.02, z0, 1.2);
    L.boite(MAT.basalteAdouci, x0 - 0.5, -0.02, z0, x0, 0.02, z1, 1.2);
    L.boite(MAT.basalteAdouci, x1, -0.02, z0, x1 + 0.5, 0.02, z1, 1.2);
    L.boite(MAT.basalte, x0 - 0.5, -1.6, z1, x1 + 0.5, -0.1, z1 + 0.6, 1.2);
    L.boite(MAT.basalte, x0 - 0.5, -1.6, z0, x1 + 0.5, -1.5, z1, 2);
    const miroir = new Reflector(new THREE.PlaneGeometry(x1 - x0, z1 - z0), {
      clipBias: 0.003, textureWidth: 640, textureHeight: 320, color: 0x5d6c70,
    });
    miroir.rotation.x = -Math.PI / 2; miroir.position.set((x0 + x1) / 2, BASSIN.y, (z0 + z1) / 2);
    miroir.name = 'miroir'; G.add(miroir);
    const lame = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, 1.4), new THREE.MeshBasicMaterial({ color: 0x4a6b74, transparent: true, opacity: 0.18, depthWrite: false }));
    lame.position.set((x0 + x1) / 2, -0.8, z1 + 0.62); G.add(lame);
    lueurs.ajouter(MAT_BASSIN, new THREE.BoxGeometry(x1 - x0 - 1, 0.02, 0.05).translate((x0 + x1) / 2, -0.25, z0 + 0.05));
  }
  // ---------- bassin du ciel, sur le toit ----------
  {
    const [x0, z0, x1, z1] = BASSIN_CIEL.r, y = BASSIN_CIEL.y;
    L.boite(MAT.basalteAdouci, x0 - 0.3, y, z0 - 0.3, x1 + 0.3, y + 0.14, z0, 1);
    L.boite(MAT.basalteAdouci, x0 - 0.3, y, z1, x1 + 0.3, y + 0.14, z1 + 0.3, 1);
    L.boite(MAT.basalteAdouci, x0 - 0.3, y, z0, x0, y + 0.14, z1, 1);
    L.boite(MAT.basalteAdouci, x1, y, z0, x1 + 0.3, y + 0.14, z1, 1);
    const eau = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0x060809, metalness: 1, roughness: 0.02, envMapIntensity: 2.2 }));
    eau.position.set((x0 + x1) / 2, y + 0.11, (z0 + z1) / 2); G.add(eau);
  }
  // dallage du toit-terrasse, toits végétaux bas, édicule de sortie d'escalier
  for (const r of rectsMoins([-10, -6, 30, 6], [VERRIERE.r, [2.5, -6, 6, -3], BASSIN_CIEL.r])) L.boite(MAT.basalteSol, r[0], 7.8, r[1], r[2], 7.83, r[3], 1.6);
  L.boite(MAT.sedum, TOIT_VEGETAL.r[0], 4.5, TOIT_VEGETAL.r[1], TOIT_VEGETAL.r[2], 4.62, TOIT_VEGETAL.r[3], 4);
  L.boite(MAT.basalte, -24.25, 4.5, -7.25, -10, 4.85, -6.95, 1.2);
  L.boite(MAT.basalte, -24.25, 4.5, 6.95, -10, 4.85, 7.25, 1.2);
  L.boite(MAT.basalte, -24.25, 4.5, -7.25, -23.95, 4.85, 7.25, 1.2);
  L.boite(MAT.sedum, -10, 4.5, -7, 24, 4.6, -6, 4);
  L.boite(MAT.basalte, 2.5, 7.8, -6, 6, 10.4, -3, 1.6);
  L.boite(M.acierNoir, 3.4, 7.85, -3.05, 5.1, 10.0, -2.98, 2);

  // ---------- pergola du belvédère ----------
  for (const [x, z] of [[22.3, -5.7], [29.7, -5.7], [22.3, 5.7], [29.7, 5.7]]) L.boite(M.acierNoir, x - 0.09, 7.8, z - 0.09, x + 0.09, 10.6, z + 0.09, 2);
  L.boite(M.acierNoir, 22.2, 10.5, -5.8, 29.8, 10.66, -5.6, 2);
  L.boite(M.acierNoir, 22.2, 10.5, 5.6, 29.8, 10.66, 5.8, 2);
  for (let x = 22.5; x < 29.6; x += 0.5) L.boite(MAT.corten, x - 0.04, 10.66, -5.8, x + 0.04, 10.9, 5.8, 1);

  // ---------- terrasse et marches vers le bassin ----------
  L.boite(MAT.basalteSol, -24, -0.03, 7, 24, 0.0, 13.5, 1.5);
  for (let k = 0; k < 2; k++) L.boite(MAT.basalteAdouci, -14.5, -0.17 - k * 0.15, 13.5 + k * 0.4, 12.5, -0.03 - k * 0.15, 13.9 + k * 0.4, 1.2);

  L.construire(G);
  vitres.construire(G, { ombre: false });
  lueurs.construire(G, { ombre: false });

  // la porte pivote quand la visite franchit le seuil (main.js règle ouverturePorte.v de 0 à 1)
  const ouverturePorte = { v: 0 };
  animes.push(() => { pivot.rotation.y = -ouverturePorte.v * 1.35; });
  return { groupe: G, sources, flammes, ouverturePorte };
}
