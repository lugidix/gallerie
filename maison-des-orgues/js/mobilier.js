// L'aménagement : modèles Poly Haven posés pièce par pièce, et ce qu'aucun modèle ne donne, fait en code
// (lits, rayonnages et leurs 2 000 livres, îlot, bassin du spa, tapis, toiles noires striées, transats).
import * as THREE from 'three';
import { poser, Lot, M, copies, mat4, graine, texCanvas, lumiere } from './lib.js';
import { NIVEAUX } from './plan.js';
import { MAT } from './maison.js';

const h = graine(9);
const r = (a, b) => a + (b - a) * h();
const E = NIVEAUX.etage.y, T = NIVEAUX.toit.y;

// Toile noire striée : noir profond travaillé en bandes horizontales qui accrochent la lumière.
function toileNoire(l, H, graineToile) {
  const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * H / l);
  const x = c.getContext('2d'), g = graine(graineToile);
  x.fillStyle = '#060606'; x.fillRect(0, 0, c.width, c.height);
  let y = 0;
  while (y < c.height) {
    const bh = 18 + g() * 70, sombre = g() < 0.45;
    for (let k = 0; k < bh; k += 1.5) {
      const v = sombre ? 6 + g() * 6 : 14 + g() * 26 * Math.sin((k / bh) * Math.PI);
      x.fillStyle = `rgb(${v},${v},${v + 1})`;
      x.fillRect(0, y + k, c.width, 1.6);
    }
    y += bh + 2 + g() * 6;
  }
  const t = texCanvas(c);
  const m = new THREE.MeshStandardMaterial({ map: t, roughnessMap: t, roughness: 0.6, metalness: 0.1 });
  const toile = new THREE.Mesh(new THREE.BoxGeometry(l, H, 0.05), [M.noir, M.noir, M.noir, M.noir, m, M.noir]);
  toile.castShadow = true;
  return toile;
}

export function amenager(scene) {
  const G = new THREE.Group(); G.name = 'mobilier'; scene.add(G);
  const L = new Lot();
  const P = (nom, x, y, z, ry, haut) => poser(G, nom, x, y, z, ry, haut);

  // ---------- vestibule : banc monolithe, un vase dans la niche ----------
  L.boite(MAT.basalteAdouci, -2.2, 0, -11.2, -1.7, 0.45, -8.2, 1.2);
  P('ceramic_vase_03', -1.95, 0.45, -8.6, 0, 0.42);

  // ---------- hall : sculpture de lave sur un socle, toile noire de 4 m ----------
  L.boite(MAT.basalte, -0.6, 0, 1.4, 0.6, 0.5, 2.6, 1.2);
  P('moon_rock_03', 0, 0.5, 2, 0.4, 1.1);
  const t1 = toileNoire(2.6, 4.2, 3); t1.rotation.y = Math.PI / 2; t1.position.set(-2.27, 3.3, -4.6); G.add(t1);

  // ---------- séjour : devant le poêle, canapé tourné vers le feu, fauteuils vers la vallée ----------
  P('sofa_03', -10.5, 0, 2.2, Math.PI, 0.85);
  P('modern_coffee_table_01', -10.5, 0, 0.4, 0, 0.42);
  P('modern_arm_chair_01', -13.6, 0, 0.6, Math.PI / 2 + 0.3, 0.8);
  P('modern_arm_chair_01', -7.4, 0, 0.6, -Math.PI / 2 - 0.3, 0.8);
  P('mid_century_lounge_chair', -5.2, 0, 5.4, 0.4, 0.95);
  P('Ottoman_01', -4.4, 0, 6.2, 0, 0.42);
  P('mid_century_lounge_chair', -16.2, 0, 5.4, -0.4, 0.95);
  P('side_table_01', -15.3, 0, 6.2, 0, 0.5);
  P('potted_plant_04', -3.3, 0, -1.3, 0, 2.1);
  P('calathea_orbifolia_01', -17.4, 0, -1.4, 0, 0.9);
  tapis(-10.5, 0, 1.2, 6.2, 4.4, 0x6b6257);

  // ---------- galerie nord : vases sur socles, banc, deux toiles ----------
  for (const [x, nom, s] of [[-15.5, 'ceramic_vase_01', 0.5], [-12.5, 'ceramic_vase_03', 0.62], [-6.5, 'ceramic_vase_01', 0.38]]) {
    L.boite(MAT.basalteAdouci, x - 0.3, 0, -6.6, x + 0.3, 0.9, -6.0, 1.2);
    P(nom, x, 0.9, -6.3, h() * 6, s);
  }
  L.boite(MAT.cheneNoir, -10.8, 0.4, -3.3, -8.2, 0.46, -2.8, 1.5);
  L.boite(M.acierNoir, -10.7, 0, -3.25, -10.6, 0.4, -2.85, 2); L.boite(M.acierNoir, -8.4, 0, -3.25, -8.3, 0.4, -2.85, 2);

  // ---------- bibliothèque : rayonnages pleine hauteur, 2 000 livres, échelle, fauteuil de lecture ----------
  {
    const livres = [], couleurs = [];
    const teintes = [0x2b2622, 0x4a3b2e, 0x6a5a48, 0x8c7c66, 0xb5a78f, 0x3c4040, 0x5b2a1f, 0x1f2a2e, 0xd8cfbd];
    const etagere = (x0, z0, x1, z1, nx) => {  // nx : normale vers la pièce, le long de x (±1) ou de z (0)
      const long = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / long, uz = (z1 - z0) / long;
      for (let k = 0; k <= 7; k++) {
        const y = 0.08 + k * 0.52;
        L.boite(MAT.cheneNoir, Math.min(x0, x1) - (nx ? 0 : 0), y - 0.03, Math.min(z0, z1), Math.max(x0, x1) + (uz ? 0.32 * Math.abs(nx || 1) : 0), y, Math.max(z0, z1) + (ux ? 0.32 : 0), 1.5);
        if (k === 7) break;
        let d = 0.05;
        while (d < long - 0.05) {
          const ep = r(0.025, 0.06), ht = r(0.24, 0.42);
          if (h() < 0.04) { d += r(0.15, 0.4); continue; }
          const px = x0 + ux * (d + ep / 2), pz = z0 + uz * (d + ep / 2);
          livres.push(mat4(px + (uz ? 0.16 : 0), y + ht / 2, pz + (ux ? 0.16 : 0), ux ? 0 : Math.PI / 2, [ep, ht, 0.22]));
          couleurs.push(teintes[Math.floor(h() * teintes.length)]);
          d += ep + 0.003;
        }
      }
    };
    etagere(-23.7, -6.7, -23.7, 6.7, 1);     // mur ouest, sur toute la longueur
    etagere(-23.5, -6.75, -18.4, -6.75, 0);  // mur nord
    const m = copies(new THREE.BoxGeometry(1, 1, 1), M.livre, livres, false);
    couleurs.forEach((cc, i) => m.setColorAt(i, new THREE.Color(cc)));
    G.add(m);
    G.userData.livres = livres.length;
    // échelle de bibliothèque en acier noir, sur rail
    L.boite(M.acierNoir, -23.3, 4.0, -6.0, -23.26, 4.04, 6.0, 2);
    L.boite(M.acierNoir, -23.0, 0, 1.0, -22.96, 4.0, 1.04, 2); L.boite(M.acierNoir, -23.0, 0, 1.46, -22.96, 4.0, 1.5, 2);
    for (let k = 1; k < 12; k++) L.boite(M.acierNoir, -23.0, k * 0.33, 1.0, -22.96, k * 0.33 + 0.03, 1.5, 2);
    P('modern_arm_chair_01', -20.4, 0, 3.6, -2.4, 0.8);
    P('side_table_01', -21.4, 0, 4.6, 0, 0.5);
    P('desk_lamp_arm_01', -21.4, 0.5, 4.6, 2.2, 0.45);
    tapis(-20.8, 0, 3.2, 3.2, 3.6, 0x3d3833);
  }

  // ---------- salle à manger : table pour dix, suspensions ----------
  P('dining_table', 6.5, 0, 3, 0, 0.76);
  for (let k = 0; k < 4; k++) {
    P('dining_chair_02', 4.6 + k * 1.25, 0, 2.05, 0, 0.82);
    P('dining_chair_02', 4.6 + k * 1.25, 0, 3.95, Math.PI, 0.82);
  }
  P('modern_ceiling_lamp_01', 5.3, 2.6, 3, 0, 1.6);
  P('modern_ceiling_lamp_01', 7.7, 2.6, 3, 0, 1.6);
  const toile2 = toileNoire(3.4, 2.2, 7); toile2.position.set(6.5, 2.0, -0.85); G.add(toile2);

  // ---------- cuisine : îlot monolithe de basalte adouci, linéaire de chêne fumé, tabourets ----------
  L.boite(MAT.cheneNoir, 12.4, 0, -0.6, 16.8, 0.86, 0.8, 1.5);
  L.boite(MAT.basalteAdouci, 12.2, 0.86, -0.7, 17.0, 0.92, 0.9, 1.2);
  L.boite(M.inox, 13.1, 0.921, -0.3, 13.7, 0.93, 0.1, 2);  // évier
  for (let k = 0; k < 4; k++) P('bar_chair_round_01', 12.9 + k * 1.15, 0, 1.45, Math.PI, 0.78);
  L.boite(MAT.cheneNoir, 10.8, 0, -6.75, 18.2, 2.6, -6.15, 1.5);        // armoires toute hauteur
  L.boite(MAT.basalteAdouci, 10.8, 0.9, -6.2, 18.2, 0.94, -5.55, 1.2);  // plan de travail
  L.boite(MAT.cheneNoir, 10.8, 0, -6.2, 18.2, 0.9, -5.6, 1.5);
  L.boite(M.acierNoir, 13.2, 0.94, -6.1, 14.8, 0.96, -5.7, 2);          // plaque
  P('potted_plant_02', 17.8, 0, 6.3, 0, 1.2);
  P('ceramic_vase_01', 16.2, 0.92, 0.2, 0, 0.32);

  // ---------- spa : bassin de nage sombre, banc chauffé, poêle de sauna ----------
  {
    const [x0, z0, x1, z1] = [19.4, -2.4, 23.4, 6.2];
    L.boite(MAT.basalteAdouci, x0 - 0.25, 0, z0 - 0.25, x1 + 0.25, 0.42, z0, 1);
    L.boite(MAT.basalteAdouci, x0 - 0.25, 0, z1, x1 + 0.25, 0.42, z1 + 0.25, 1);
    L.boite(MAT.basalteAdouci, x0 - 0.25, 0, z0, x0, 0.42, z1, 1);
    L.boite(MAT.basalteAdouci, x1, 0, z0, x1 + 0.25, 0.42, z1, 1);
    const eau = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x0a1a1c, metalness: 0.9, roughness: 0.04, envMapIntensity: 1.8 }));
    eau.position.set((x0 + x1) / 2, 0.36, (z0 + z1) / 2); G.add(eau);
    G.add(new THREE.Mesh(new THREE.BoxGeometry(x1 - x0 - 0.3, 0.02, 0.04).translate((x0 + x1) / 2, 0.3, z0 + 0.05), lumiere(0x8fd0d8, 1.6)));
    L.boite(MAT.chene, 19.0, 0, -6.6, 23.8, 0.45, -5.6, 1.4);   // banc de chêne
    P('scandinavian_masonry_heater', 21.4, 0, -4.4, 0, 1.6);
    P('potted_plant_04', 23.5, 0, -3.4, 0, 1.8);
  }

  // ---------- étage : salon d'étage ----------
  P('sofa_02', -6.2, E, 3.2, Math.PI, 0.82);
  P('modern_coffee_table_01', -6.2, E, 1.4, 0, 0.4);
  P('Ottoman_01', -8.4, E, 1.2, 0, 0.42);
  P('potted_plant_02', -9.4, E, -5.2, 0, 1.3);
  tapis(-6.2, E, 2, 5, 3.6, 0x8a8174);
  const toile3 = toileNoire(2.0, 2.0, 11); toile3.rotation.y = -Math.PI / 2; toile3.position.set(-2.73, E + 1.6, 2.2); G.add(toile3);

  // ---------- galerie haute : banc et vases face au bandeau ----------
  L.boite(MAT.cheneNoir, 11.5, E + 0.42, -2.4, 15.5, E + 0.47, -1.95, 1.5);
  for (const x of [11.6, 15.4]) L.boite(M.acierNoir, x - 0.05, E, -2.35, x + 0.05, E + 0.42, -2.0, 2);
  P('ceramic_vase_03', 19.5, E, -2.1, 0, 0.7);

  // ---------- suites : lit face à la vallée, chevets, fauteuil ----------
  const suite = (x0, x1, z0, z1, large = false) => {
    const cx = (x0 + x1) / 2, lb = large ? 2.0 : 1.8;
    const zt = z0 + 0.25;                                  // tête de lit contre le mur nord
    L.boite(MAT.cheneNoir, cx - lb / 2 - 0.4, E, zt, cx + lb / 2 + 0.4, E + 1.15, zt + 0.08, 1.5);  // tête de lit
    L.boite(MAT.cheneNoir, cx - lb / 2, E, zt + 0.08, cx + lb / 2, E + 0.28, zt + 2.2, 1.5);        // sommier
    L.boite(M.lin, cx - lb / 2 + 0.03, E + 0.28, zt + 0.1, cx + lb / 2 - 0.03, E + 0.5, zt + 2.17, 2);  // matelas
    L.boite(M.lin, cx - lb / 2 - 0.02, E + 0.42, zt + 0.7, cx + lb / 2 + 0.02, E + 0.56, zt + 2.22, 2);  // couette
    L.boite(M.linSombre, cx - lb / 2 - 0.03, E + 0.45, zt + 1.7, cx + lb / 2 + 0.03, E + 0.585, zt + 2.05, 2);  // plaid
    for (const s of [-1, 1]) {
      L.boite(M.lin, cx + s * lb / 4 - 0.33, E + 0.5, zt + 0.15, cx + s * lb / 4 + 0.33, E + 0.66, zt + 0.55, 2);  // oreillers
      P('side_table_01', cx + s * (lb / 2 + 0.45), E, zt + 0.35, 0, 0.5);
    }
    P('desk_lamp_arm_01', cx - lb / 2 - 0.45, E + 0.5, zt + 0.35, 0.6, 0.42);
    P('modern_arm_chair_01', x1 - 1.2, E, z1 - 1.4, -2.5, 0.8);
    P(large ? 'potted_plant_04' : 'calathea_orbifolia_01', x0 + 0.6, E, z1 - 0.7, 0, large ? 1.8 : 0.85);
    tapis(cx, E, zt + 1.4, lb + 1.6, 3.2, 0x9a907f);
  };
  suite(2.5, 9, -1.5, 6); suite(9, 15.5, -1.5, 6); suite(15.5, 22, -1.5, 6);
  // suite du porte-à-faux : lit tourné vers l'est (la grande baie cadrée), baignoire de pierre
  {
    const cx = 26.5;
    L.boite(MAT.cheneNoir, cx - 1.4, E, -5.7, cx + 1.4, E + 1.15, -5.62, 1.5);
    L.boite(MAT.cheneNoir, cx - 1.0, E, -5.62, cx + 1.0, E + 0.28, -3.4, 1.5);
    L.boite(M.lin, cx - 0.97, E + 0.28, -5.6, cx + 0.97, E + 0.5, -3.43, 2);
    L.boite(M.lin, cx - 1.02, E + 0.42, -5.0, cx + 1.02, E + 0.56, -3.38, 2);
    L.boite(M.linSombre, cx - 1.03, E + 0.45, -3.95, cx + 1.03, E + 0.585, -3.55, 2);
    for (const s of [-1, 1]) L.boite(M.lin, cx + s * 0.5 - 0.33, E + 0.5, -5.55, cx + s * 0.5 + 0.33, E + 0.66, -5.15, 2);
    P('side_table_01', cx - 1.5, E, -5.3, 0, 0.5); P('side_table_01', cx + 1.5, E, -5.3, 0, 0.5);
    // baignoire monolithe de basalte devant la baie est
    L.boite(MAT.basalteAdouci, 27.4, E, 1.6, 29.2, E + 0.58, 4.6, 1);
    const eauB = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.6).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x0b1416, metalness: 1, roughness: 0.05 }));
    eauB.position.set(28.3, E + 0.585, 3.1); G.add(eauB);
    P('mid_century_lounge_chair', 24.2, E, 3.6, 2.2, 0.95);
    P('potted_plant_04', 22.6, E, 5.4, 0, 1.8);
    tapis(cx, E, -3.8, 4.2, 3.4, 0x9a907f);
  }

  // ---------- toit-terrasse et terrasse basse ----------
  P('outdoor_table_chair_set_01', 26, T, 0, 0, 0.95);
  P('potted_plant_02', 22.8, T, 5.2, 0, 1.3); P('potted_plant_02', 29.2, T, -5.2, 0, 1.3);
  for (let k = 0; k < 4; k++) transat(-8 + k * 2.2, 0, 10.6);
  for (let k = 0; k < 2; k++) transat(-1 + k * 2.2, T, -2.2, Math.PI);
  P('outdoor_table_chair_set_01', 14, 0, 10.2, 0.3, 0.95);
  P('potted_plant_04', -22.5, 0, 9.5, 0, 1.9); P('potted_plant_04', 22.5, 0, 9.5, 0, 1.9);

  function tapis(x, y, z, l, p, couleur) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(l, 0.015, p), new THREE.MeshStandardMaterial({ color: couleur, roughness: 1 }));
    m.position.set(x, y + 0.028, z); m.receiveShadow = true; G.add(m);
  }
  function transat(x, y, z, ry = 0) {
    const g = new Lot();
    g.boite(MAT.cheneNoir, -0.35, 0.2, -0.9, 0.35, 0.3, 0.9, 1.5);
    g.boite(M.acierNoir, -0.33, 0, -0.85, -0.29, 0.2, 0.85, 2); g.boite(M.acierNoir, 0.29, 0, -0.85, 0.33, 0.2, 0.85, 2);
    g.boite(M.lin, -0.32, 0.3, -0.85, 0.32, 0.38, 0.55, 2);
    const o = new THREE.Group(); g.construire(o);
    const dos = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.08, 0.7), M.lin); dos.position.set(0, 0.55, -0.7); dos.rotation.x = -0.9; dos.castShadow = true; o.add(dos);
    o.position.set(x, y, z); o.rotation.y = ry; G.add(o);
  }

  L.construire(G);
  return { groupe: G, livres: G.userData.livres };
}
