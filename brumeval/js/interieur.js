// Les intérieurs, en enfilade : hall et escalier d'honneur → bibliothèque → salle de bal → serre → tour → observatoire.
// Repère local (le groupe est décalé de DECALAGE) : le hall s'ouvre en z = 0, l'enfilade file vers -Z, l'étage est à y = 5.5.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  graine, hasard, entre, pbr, M, lumiere, animes, flamme, faisceau, particules, colonne, balustre, urne,
  copies, mat4, bloc, cube, pose, uvMonde, mergeGeometries, tableau, texCanvas, temps, blasonCanvas,
} from './lib.js';

export const DECALAGE = new THREE.Vector3(600, 0, 0);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const ETAGE = 5.5;

// ---------- textures peintes ----------
function canvas(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return texCanvas(c); }

const tapis = (fond, bord, motif) => canvas(1024, 1536, (x, w, h) => {
  x.fillStyle = bord; x.fillRect(0, 0, w, h);
  const bande = (m, c) => { x.fillStyle = c; x.fillRect(m, m, w - m * 2, h - m * 2); };
  bande(40, motif); bande(56, bord); bande(120, motif); bande(132, fond);
  for (let i = 0; i < 46; i++) { // frise de la bordure
    const t = i / 46, px = 88 + t * (w - 176);
    x.fillStyle = motif; x.beginPath(); x.ellipse(px, 88, 10, 18, 0, 0, 6.28); x.fill(); x.beginPath(); x.ellipse(px, h - 88, 10, 18, 0, 0, 6.28); x.fill();
  }
  for (let i = 0; i < 70; i++) { const py = 88 + (i / 70) * (h - 176); x.beginPath(); x.ellipse(88, py, 18, 10, 0, 0, 6.28); x.fill(); x.beginPath(); x.ellipse(w - 88, py, 18, 10, 0, 0, 6.28); x.fill(); }
  // médaillon central
  x.save(); x.translate(w / 2, h / 2);
  for (let r = 300; r > 40; r -= 52) {
    x.fillStyle = r % 104 === 92 ? motif : bord;
    x.beginPath(); for (let k = 0; k <= 32; k++) { const a = (k / 32) * Math.PI * 2; const rr = r * (1 + 0.12 * Math.cos(a * 8)); x.lineTo(Math.cos(a) * rr * 0.75, Math.sin(a) * rr); } x.fill();
  }
  x.restore();
  const r = graine(7);
  x.fillStyle = motif;
  for (let i = 0; i < 260; i++) { const px = 150 + r() * (w - 300), py = 150 + r() * (h - 300); if (Math.hypot((px - w / 2) / 0.75, py - h / 2) < 330) continue; x.beginPath(); x.arc(px, py, 3 + r() * 6, 0, 6.28); x.fill(); }
  x.globalAlpha = 0.12; x.fillStyle = '#000';
  for (let i = 0; i < 9000; i++) x.fillRect(r() * w, r() * h, 2, 2);
});

const carreaux = () => canvas(512, 512, (x, w) => { // carreaux de ciment victoriens
  const c = ['#b8603e', '#efe3c6', '#1d1a17', '#c79a4a'];
  x.fillStyle = c[1]; x.fillRect(0, 0, w, w);
  const s = w / 4;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    x.save(); x.translate(i * s + s / 2, j * s + s / 2);
    x.fillStyle = (i + j) % 2 ? c[0] : c[2]; x.fillRect(-s / 2 + 3, -s / 2 + 3, s - 6, s - 6);
    x.fillStyle = c[1]; x.beginPath(); for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; const r = k % 2 ? s * 0.2 : s * 0.42; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.fill();
    x.fillStyle = c[3]; x.beginPath(); x.arc(0, 0, s * 0.12, 0, 6.28); x.fill();
    x.restore();
  }
});

const dosLivre = () => canvas(64, 128, (x, w, h) => {
  const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#9a9a9a'); g.addColorStop(0.5, '#ffffff'); g.addColorStop(1, '#8a8a8a');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.fillStyle = '#fff4c8';
  for (const y of [10, 16, 108, 114]) x.fillRect(0, y, w, 3);
  x.fillRect(10, 34, w - 20, 22);
  x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(14, 38, w - 28, 14);
  x.fillStyle = 'rgba(0,0,0,.25)'; for (const y of [26, 70, 90]) x.fillRect(0, y, w, 4);
});

const carteCiel = () => canvas(1024, 768, (x, w, h) => {
  x.fillStyle = '#16233a'; x.fillRect(0, 0, w, h);
  x.strokeStyle = 'rgba(214,173,92,.6)'; x.lineWidth = 2;
  for (const r of [120, 220, 320]) { x.beginPath(); x.arc(w / 2, h / 2, r, 0, 6.28); x.stroke(); }
  for (let k = 0; k < 24; k++) { const a = (k / 24) * 6.28; x.beginPath(); x.moveTo(w / 2, h / 2); x.lineTo(w / 2 + Math.cos(a) * 340, h / 2 + Math.sin(a) * 340); x.stroke(); }
  const r = graine(3);
  const etoiles = Array.from({ length: 260 }, () => [w / 2 + (r() - 0.5) * 680, h / 2 + (r() - 0.5) * 680, r()]).filter(([a, b]) => Math.hypot(a - w / 2, b - h / 2) < 330);
  x.fillStyle = '#f3e6c4';
  for (const [a, b, s] of etoiles) { x.beginPath(); x.arc(a, b, 1 + s * 3, 0, 6.28); x.fill(); }
  x.strokeStyle = 'rgba(243,230,196,.7)'; x.lineWidth = 1.5;
  for (let i = 0; i < 40; i++) { const a = etoiles[Math.floor(r() * etoiles.length)], b = etoiles[Math.floor(r() * etoiles.length)]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 90) { x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke(); } }
  x.fillStyle = '#e9dcc0'; x.font = 'italic 28px Georgia'; x.fillText('Planisphærium Brumevallense · MDCCLXXXVI', 220, 730);
});

const clavier = () => canvas(1024, 64, (x, w, h) => {
  x.fillStyle = '#f2ead6'; x.fillRect(0, 0, w, h);
  const n = 52, l = w / n;
  x.strokeStyle = '#8a8070'; for (let i = 0; i <= n; i++) { x.beginPath(); x.moveTo(i * l, 0); x.lineTo(i * l, h); x.stroke(); }
  x.fillStyle = '#111';
  for (let i = 0; i < n - 1; i++) { const k = i % 7; if (k === 2 || k === 6) continue; x.fillRect(i * l + l * 0.65, 0, l * 0.7, h * 0.62); }
});

const fronde = () => canvas(256, 512, (x, w, h) => { // feuille de palmier, folioles en arêtes
  x.strokeStyle = '#3e5a2c'; x.lineWidth = 5; x.beginPath(); x.moveTo(w / 2, h); x.lineTo(w / 2, 8); x.stroke();
  for (let i = 0; i < 46; i++) {
    const y = h - 20 - i * 10.5, L = 115 * Math.sin(((i + 4) / 52) * Math.PI);
    for (const s of [-1, 1]) {
      const g = x.createLinearGradient(w / 2, y, w / 2 + s * L, y - 30); g.addColorStop(0, '#4f7236'); g.addColorStop(1, '#2c4420');
      x.fillStyle = g; x.beginPath(); x.moveTo(w / 2, y); x.quadraticCurveTo(w / 2 + s * L * 0.6, y - 6, w / 2 + s * L, y - 34); x.quadraticCurveTo(w / 2 + s * L * 0.5, y - 2, w / 2, y + 5); x.fill();
    }
  }
});

// ---------- sol en damier de marbre (le marbre Poly Haven assombri une case sur deux) ----------
function damier(mat, pas = 1.2) {
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPosM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPosM=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPosM;').replace('#include <map_fragment>', `#include <map_fragment>
      vec2 cq = vPosM.xz / ${pas.toFixed(2)};
      float chk = mod(floor(cq.x)+floor(cq.y), 2.);
      vec2 f = abs(fract(cq)-.5);
      float losange = step(f.x+f.y, .16);
      diffuseColor.rgb *= mix(1., .16, chk);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.42,.12,.08), losange*(1.-chk));
      diffuseColor.rgb *= 1. - .35*smoothstep(.47,.5,max(f.x,f.y));`);
  };
  return mat;
}

// ---------- kit de pièce : murs avec ouvertures, lambris, pilastres, corniche, plafond à caissons ----------
function salle(G, o) {
  const { x0, x1, z0, z1, y0, H, mats } = o;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, lx = x1 - x0, lz = z1 - z0;
  const sol = new THREE.Mesh(uvMonde(new THREE.PlaneGeometry(lx, lz).rotateX(-Math.PI / 2).translate(cx, y0, cz), o.echelleSol || 2), mats.sol);
  sol.receiveShadow = true; G.add(sol);
  const plafond = new THREE.Mesh(uvMonde(new THREE.PlaneGeometry(lx, lz).rotateX(Math.PI / 2).translate(cx, y0 + H, cz), 2), mats.plafond);
  G.add(plafond);
  if (o.caissons) {
    const poutres = [];
    for (let x = x0 + o.caissons; x < x1 - 0.1; x += o.caissons) poutres.push(mat4(x, y0 + H - 0.2, cz, 0, [0.32, 0.4, lz]));
    for (let z = z0 + o.caissons; z < z1 - 0.1; z += o.caissons) poutres.push(mat4(cx, y0 + H - 0.2, z, 0, [lx, 0.4, 0.32]));
    G.add(copies(new THREE.BoxGeometry(1, 1, 1), mats.caisson || mats.moulure, poutres));
  }
  const murs = {
    n: { pos: V(cx, y0, z0), ry: 0, L: lx, conv: (w) => w - cx },
    s: { pos: V(cx, y0, z1), ry: Math.PI, L: lx, conv: (w) => -(w - cx) },
    w: { pos: V(x0, y0, cz), ry: Math.PI / 2, L: lz, conv: (w) => -(w - cz) },
    e: { pos: V(x1, y0, cz), ry: -Math.PI / 2, L: lz, conv: (w) => w - cz },
  };
  const panneaux = [], pilastres = [], chapiteaux = [];
  for (const [cle, m] of Object.entries(murs)) {
    const g = new THREE.Group(); g.position.copy(m.pos); g.rotation.y = m.ry; G.add(g);
    const ouv = (o.ouvertures?.[cle] || []).map(q => ({ c: m.conv(q.c), l: q.l, y: q.y || 0, h: q.h })).sort((a, b) => a.c - b.c);
    const pleins = [];
    let debut = -m.L / 2;
    const t = 0.3;
    for (const q of ouv) {
      const a = q.c - q.l / 2, b = q.c + q.l / 2;
      if (a > debut) pleins.push([debut, a]);
      if (q.y > 0) bloc(q.l, q.y, t, mats.mur, q.c, q.y / 2, -t / 2, 2, g);
      bloc(q.l, H - q.y - q.h, t, mats.mur, q.c, q.y + q.h + (H - q.y - q.h) / 2, -t / 2, 2, g);
      // chambranle doré ou de pierre autour de l'ouverture
      if (!q.nu) {
        bloc(0.16, q.h + 0.16, 0.12, mats.moulure, a - 0.08, q.y + q.h / 2, 0.06, 1, g);
        bloc(0.16, q.h + 0.16, 0.12, mats.moulure, b + 0.08, q.y + q.h / 2, 0.06, 1, g);
        bloc(q.l + 0.48, 0.22, 0.16, mats.moulure, q.c, q.y + q.h + 0.11, 0.08, 1, g);
      }
      debut = b;
    }
    if (debut < m.L / 2) pleins.push([debut, m.L / 2]);
    for (const [a, b] of pleins) {
      const l = b - a, c = (a + b) / 2;
      bloc(l, H, t, mats.mur, c, H / 2, -t / 2, 2, g);
      if (o.lambris !== false) {
        bloc(l, 1.15, 0.05, mats.lambris, c, 0.575, 0.025, 1.2, g);
        bloc(l, 0.08, 0.1, mats.moulure, c, 1.18, 0.05, 1, g);
        bloc(l, 0.2, 0.08, mats.lambris, c, 0.1, 0.04, 1, g);
        for (let k = a + 0.55; k < b - 0.4; k += 1.0) {
          const pg = new THREE.Vector3(k, 0.6, 0.06).applyAxisAngle(V(0, 1, 0), m.ry).add(m.pos);
          panneaux.push(mat4(pg.x, pg.y, pg.z, m.ry, [0.78, 0.72, 0.03]));
        }
      }
      if (o.pilastres) for (let k = a + o.pilastres / 2; k < b - 0.3; k += o.pilastres) {
        const pg = new THREE.Vector3(k, 1.25 + (H - 1.95) / 2, 0.07).applyAxisAngle(V(0, 1, 0), m.ry).add(m.pos);
        pilastres.push(mat4(pg.x, pg.y, pg.z, m.ry, [0.48, H - 1.95, 0.14]));
        const pc = new THREE.Vector3(k, H - 0.55, 0.11).applyAxisAngle(V(0, 1, 0), m.ry).add(m.pos);
        chapiteaux.push(mat4(pc.x, pc.y, pc.z, m.ry, [0.7, 0.3, 0.22]));
      }
    }
    // corniche à trois ressauts
    bloc(m.L, 0.18, 0.18, mats.moulure, 0, H - 0.09, 0.09, 1, g);
    bloc(m.L, 0.14, 0.32, mats.moulure, 0, H - 0.25, 0.16, 1, g);
    bloc(m.L, 0.1, 0.12, mats.moulure, 0, H - 0.38, 0.06, 1, g);
  }
  if (panneaux.length) G.add(copies(new THREE.BoxGeometry(1, 1, 1), mats.lambris, panneaux));
  if (pilastres.length) { G.add(copies(new THREE.BoxGeometry(1, 1, 1), mats.pilastre || mats.mur, pilastres)); G.add(copies(new THREE.BoxGeometry(1, 1, 1), mats.chapiteau || mats.moulure, chapiteaux)); }
}

// ---------- lustre à bougies, pampilles en guirlandes ----------
function lustre(rayon = 1.3, bras = 8, etages = 2) {
  const g = new THREE.Group();
  const flammes = [];
  const fut = (() => { const p = []; const add = (x, y) => p.push(new THREE.Vector2(x, y)); add(0, -1.1); add(0.12, -1.05); add(0.2, -0.9); add(0.1, -0.7); add(0.16, -0.45); add(0.08, -0.2); add(0.22, 0); add(0.1, 0.2); add(0.14, 0.55); add(0.06, 0.8); add(0.1, 1.0); add(0.04, 1.1); add(0, 1.1); return new THREE.LatheGeometry(p, 20); })();
  g.add(new THREE.Mesh(fut, M.or));
  for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.014, 6, 12), M.or); m.position.y = 1.2 + i * 0.11; m.rotation.y = i * Math.PI / 2; g.add(m); }
  const pampilles = [];
  for (let e = 0; e < etages; e++) {
    const r = rayon * (1 - e * 0.42), y = -0.25 + e * 0.55, n = bras - e * 2;
    const bouts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const pts = [V(0, y - 0.1, 0), V(Math.cos(a) * r * 0.35, y - 0.32, Math.sin(a) * r * 0.35), V(Math.cos(a) * r * 0.8, y - 0.18, Math.sin(a) * r * 0.8), V(Math.cos(a) * r, y + 0.05, Math.sin(a) * r)];
      g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.02, 6), M.or));
      const bout = V(Math.cos(a) * r, y + 0.05, Math.sin(a) * r);
      bouts.push(bout);
      const bob = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.03, 0.05, 12), M.or); bob.position.copy(bout); g.add(bob);
      const bougie = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.2, 8), M.cire); bougie.position.copy(bout).add(V(0, 0.12, 0)); g.add(bougie);
      const f = flamme(0.075, 3.0); f.position.copy(bout).add(V(0, 0.22, 0)); g.add(f);
      flammes.push(f);
      for (let k = 1; k <= 3; k++) pampilles.push(mat4(bout.x, bout.y - 0.05 - k * 0.055, bout.z, 0, [0.022, 0.034, 0.022]));
    }
    for (let i = 0; i < n; i++) { // guirlande en chaînette entre deux bras
      const a = bouts[i], b = bouts[(i + 1) % n];
      for (let k = 1; k < 9; k++) { const t = k / 9; const p = a.clone().lerp(b, t); p.y -= Math.sin(t * Math.PI) * 0.26 + 0.04; pampilles.push(mat4(p.x, p.y, p.z, t * 3, 0.018)); }
    }
  }
  for (let k = 0; k < 14; k++) pampilles.push(mat4(0, -1.15 - k * 0.04, 0, k, [0.03 - k * 0.0015, 0.03, 0.03 - k * 0.0015]));
  g.add(copies(new THREE.OctahedronGeometry(1, 0), M.cristal, pampilles));
  g.userData.flammes = flammes;
  return g;
}

// ---------- étagères pleines de livres ----------
function rayonnages(G, livres, a, b, y0, y1, ry, matBois) {
  // longueur le long de la direction (a → b), façade vers l'intérieur selon ry
  const dir = b.clone().sub(a), L = dir.length(); dir.normalize();
  const nrm = V(0, 0, 1).applyAxisAngle(V(0, 1, 0), ry);
  const centre = a.clone().add(b).multiplyScalar(0.5);
  const fond = bloc(L, y1 - y0, 0.06, matBois, 0, 0, 0, G); fond.position.set(centre.x, (y0 + y1) / 2, centre.z).addScaledVector(nrm, 0.03); fond.rotation.y = ry;
  const tablettes = [], montants = [];
  const nT = Math.floor((y1 - y0) / 0.43);
  for (let i = 0; i <= nT; i++) { const p = centre.clone().addScaledVector(nrm, 0.2); tablettes.push(mat4(p.x, y0 + i * 0.43 + 0.02, p.z, ry, [L, 0.04, 0.36])); }
  const nB = Math.max(1, Math.round(L / 1.0));
  for (let k = 0; k <= nB; k++) { const p = a.clone().addScaledVector(dir, (k / nB) * L).addScaledVector(nrm, 0.2); montants.push(mat4(p.x, (y0 + y1) / 2, p.z, ry, [0.06, y1 - y0, 0.38])); }
  G.add(copies(new THREE.BoxGeometry(1, 1, 1), matBois, tablettes));
  G.add(copies(new THREE.BoxGeometry(1, 1, 1), matBois, montants));
  const cuirs = [0x5a1a14, 0x23331f, 0x1e2638, 0x6b4a26, 0x2a1a12, 0x7a3a1c, 0x3a2a40, 0x14120f, 0x5e5a3a];
  const r = graine(Math.floor(a.x * 13 + a.z * 7 + y0 * 3));
  for (let i = 0; i < nT; i++) {
    const yb = y0 + i * 0.43 + 0.04;
    for (let k = 0; k < nB; k++) {
      let s = (k / nB) * L + 0.05;
      const fin = ((k + 1) / nB) * L - 0.05;
      const teinte = cuirs[Math.floor(r() * cuirs.length)];
      while (s < fin) {
        const ep = 0.025 + r() * 0.05, h = 0.22 + r() * 0.15, pr = 0.2 + r() * 0.06;
        if (r() < 0.04) { s += 0.08; continue; }
        const penche = r() < 0.05 ? (r() - 0.5) * 0.5 : 0;
        const p = a.clone().addScaledVector(dir, s + ep / 2).addScaledVector(nrm, 0.04 + pr / 2);
        livres.push({ m: mat4(p.x, yb + h / 2, p.z, ry, [ep, h, pr], 0, penche), c: r() < 0.7 ? teinte : cuirs[Math.floor(r() * cuirs.length)] });
        s += ep + 0.002;
      }
    }
  }
}

export function construireInterieur(scene) {
  const G = new THREE.Group();
  G.name = 'interieur';
  G.position.copy(DECALAGE);
  scene.add(G);
  const sources = []; // points lumineux qui se partagent les vraies lumières

  // ---------- matières ----------
  const marbre = damier(pbr('marble_01', { color: 0xf2ece0, rough: 0.6 }));
  const marbreBlanc = pbr('marble_01', { color: 0xe8e2d6, rough: 0.5 });
  const parquet = pbr('herringbone_parquet', { color: 0xc49a6c, rough: 0.55 });
  const boisSombre = pbr('dark_wood', { color: 0x7a5236, normal: 0.8 });
  const boisNoyer = pbr('dark_wood', { color: 0x4e3020, normal: 0.8 });
  const murVert = pbr('plastered_stone_wall', { color: 0x3a5446, normal: 0.4 });
  const murSang = pbr('plastered_stone_wall', { color: 0x6b2a22, normal: 0.4 });
  const murSoie = pbr('plastered_stone_wall', { color: 0xc9bf98, normal: 0.3 });
  const murPierre = pbr('medieval_blocks_02', { color: 0x9c9384, normal: 1.3 });
  const platre = pbr('plastered_stone_wall', { color: 0xe6dcc6, normal: 0.3 });
  const moulure = new THREE.MeshStandardMaterial({ color: 0xe3d8c0, roughness: 0.6 });
  const tapisRouge = new THREE.MeshStandardMaterial({ map: tapis('#5c1712', '#1c1410', '#b88a3e'), roughness: 0.95 });
  const tapisBleu = new THREE.MeshStandardMaterial({ map: tapis('#1d2a44', '#4a1612', '#c9a24a'), roughness: 0.95 });
  const moquette = new THREE.MeshStandardMaterial({ color: 0x6a1a16, roughness: 0.95 });

  // ======================= HALL (x -9..9, z -16..0) =======================
  salle(G, {
    x0: -9, x1: 9, z0: -16, z1: 0, y0: 0, H: 11, caissons: 2.25, pilastres: 4.0,
    mats: { sol: marbre, plafond: platre, mur: murVert, lambris: boisSombre, moulure, chapiteau: M.or, pilastre: murVert },
    ouvertures: { s: [{ c: 0, l: 2.4, h: 3.8 }], n: [{ c: 0, l: 2.4, h: 3.8, y: ETAGE }] },
    echelleSol: 2.4,
  });
  // tapis d'entrée
  const t1 = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 3.0).rotateX(-Math.PI / 2), tapisRouge); t1.position.set(0, 0.012, -2.2); t1.receiveShadow = true; G.add(t1);
  // escalier d'honneur : 32 marches de marbre, chemin de tapis, balustres, rampes
  const nMarches = 32, montee = ETAGE / nMarches, giron = 10 / nMarches;
  const marches = [], tapisM = [], balus = [];
  for (let i = 0; i < nMarches; i++) {
    const z = -4.5 - i * giron - giron / 2, y = (i + 1) * montee;
    marches.push(mat4(0, y - montee / 2 - 0.1 + 0.05, z, 0, [4.4, montee + 0.1, giron + 0.04]));
    tapisM.push(mat4(0, y + 0.006, z, 0, [2.6, 0.012, giron + 0.03]));
    for (const s of [-1, 1]) for (const d of [-0.25, 0.25]) balus.push(mat4(s * 2.1, y, z + d * giron, 0, 1));
  }
  G.add(copies(new THREE.BoxGeometry(1, 1, 1), marbreBlanc, marches, true));
  G.add(copies(new THREE.BoxGeometry(1, 1, 1), moquette, tapisM));
  const gBalustre = balustre(0.95, 0.07);
  G.add(copies(gBalustre, marbreBlanc, balus, true));
  const pente = Math.atan2(ETAGE, 10);
  for (const s of [-1, 1]) {
    const lim = cube(0.3, 0.14, Math.hypot(10, ETAGE) + 0.2, M.or, s * 2.1, ETAGE / 2 + 1.0, -9.5, G); lim.rotation.x = pente;
    const limon = cube(0.24, 0.5, Math.hypot(10, ETAGE), marbreBlanc, s * 2.24, ETAGE / 2 - 0.2, -9.5, G); limon.rotation.x = pente;
    // pilastre de départ avec candélabre allumé
    bloc(0.5, 1.3, 0.5, marbreBlanc, s * 2.1, 0.65, -4.3, G);
    const can = new THREE.Group(); can.position.set(s * 2.1, 1.3, -4.3); G.add(can);
    can.add(new THREE.Mesh(urne(0.6, 0.16), M.or));
    for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2; const b = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.18, 8), M.cire); b.position.set(Math.cos(a) * 0.16, 0.72, Math.sin(a) * 0.16); can.add(b); const f = flamme(0.07, 3); f.position.set(Math.cos(a) * 0.16, 0.82, Math.sin(a) * 0.16); can.add(f); }
    sources.push({ p: V(s * 2.1, 2.2, -4.3), c: 0xffa860, i: 4, d: 8 });
  }
  // palier et galerie
  bloc(18, 0.3, 1.6, marbreBlanc, 0, ETAGE - 0.15, -15.2, 2, G);
  const balPalier = [];
  for (let x = -8.8; x <= 8.8; x += 0.26) if (Math.abs(x) > 2.3) balPalier.push(mat4(x, ETAGE, -14.45));
  G.add(copies(gBalustre, marbreBlanc, balPalier, true));
  bloc(6.6, 0.12, 0.26, M.or, -5.55, ETAGE + 1.0, -14.45, G);
  bloc(6.6, 0.12, 0.26, M.or, 5.55, ETAGE + 1.0, -14.45, G);
  // tableaux du hall
  const accroche = (nom, h, x, y, z, ry) => { const t = tableau(nom, h, 0.12 + h * 0.03); t.position.set(x, y, z); t.rotation.y = ry; G.add(t); return t; };
  accroche('dame_bleu', 2.0, -8.85, 5.4, -4.0, Math.PI / 2);
  accroche('lady_alston', 2.0, -8.85, 5.4, -12.0, Math.PI / 2);
  accroche('raeburn', 2.0, 8.85, 5.4, -4.0, -Math.PI / 2);
  accroche('crepuscule', 1.2, 8.85, 5.6, -12.0, -Math.PI / 2);
  accroche('maison_lune', 1.55, -4.1, 2.6, -15.85, 0);
  accroche('aube', 1.5, 4.1, 2.6, -15.85, 0);
  // horloge de parquet au balancier qui bat
  const horloge = new THREE.Group(); horloge.position.set(-8.55, 0, -8); horloge.rotation.y = Math.PI / 2; G.add(horloge);
  bloc(0.62, 1.0, 0.42, boisNoyer, 0, 0.5, 0, horloge); bloc(0.48, 1.0, 0.34, boisNoyer, 0, 1.5, 0, horloge); bloc(0.66, 0.7, 0.44, boisNoyer, 0, 2.35, 0, horloge);
  const cadran = new THREE.Mesh(new THREE.CircleGeometry(0.22, 32), M.ivoire); cadran.position.set(0, 2.35, 0.225); horloge.add(cadran);
  const aig1 = cube(0.012, 0.16, 0.01, M.noir, 0, 2.35, 0.23, horloge), aig2 = cube(0.01, 0.2, 0.01, M.noir, 0, 2.35, 0.235, horloge);
  aig1.geometry.translate(0, 0.07, 0); aig2.geometry.translate(0, 0.09, 0);
  bloc(0.7, 0.12, 0.46, M.or, 0, 2.76, 0, horloge);
  const vitreH = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.8), M.verre); vitreH.position.set(0, 1.5, 0.175); horloge.add(vitreH);
  const balancier = new THREE.Group(); balancier.position.set(0, 1.92, 0.1); horloge.add(balancier);
  balancier.add(bloc(0.015, 0.62, 0.01, M.laiton, 0, -0.31, 0));
  const disque = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.02, 24).rotateX(Math.PI / 2), M.or); disque.position.y = -0.64; balancier.add(disque);
  animes.push((t) => { balancier.rotation.z = Math.sin(t * Math.PI) * 0.18; aig2.rotation.z = -t * 0.1; aig1.rotation.z = -t * 0.0083; });
  // console et miroir, bustes sur gaines
  bloc(0.55, 0.08, 1.8, marbreBlanc, 8.65, 1.0, -8, G);
  for (const d of [-0.7, 0.7]) bloc(0.08, 0.96, 0.08, M.or, 8.6, 0.48, -8 + d, G);
  const miroirHall = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.0), M.miroir); miroirHall.position.set(8.8, 2.3, -8); miroirHall.rotation.y = -Math.PI / 2; G.add(miroirHall);
  bloc(0.08, 2.2, 1.6, M.or, 8.86, 2.3, -8, G);
  for (const [x, z] of [[-6.5, -13.5], [6.5, -13.5]]) {
    bloc(0.6, 1.4, 0.6, marbreBlanc, x, 0.7, z, G);
    const tete = new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 18), marbreBlanc); tete.scale.set(0.85, 1.1, 0.95); tete.position.set(x, 1.95, z); G.add(tete);
    const buste = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.32, 0.5, 20), marbreBlanc); buste.position.set(x, 1.62, z); G.add(buste);
  }
  // grand lustre
  const lh = lustre(1.6, 10, 3); lh.position.set(0, 8.3, -3.4); G.add(lh);
  const chaineH = bloc(0.03, 1.5, 0.03, M.or, 0, 10.25, -3.4, G); void chaineH;
  sources.push({ p: V(0, 8.2, -3.4), c: 0xffb070, i: 26, d: 26, lustre: true });
  sources.push({ p: V(0, 9.2, -12), c: 0xffa860, i: 8, d: 16 });

  // ======================= BIBLIOTHÈQUE (x -8..8, z -34..-16.3, y 5.5..14.5) =======================
  const Y = ETAGE;
  salle(G, {
    x0: -8, x1: 8, z0: -34, z1: -16.3, y0: Y, H: 9, caissons: 2.0, lambris: false,
    mats: { sol: parquet, plafond: boisNoyer, mur: murSang, lambris: boisSombre, moulure: boisSombre, caisson: boisSombre },
    ouvertures: { s: [{ c: 0, l: 2.4, h: 3.8 }], n: [{ c: 0, l: 2.4, h: 3.8 }], e: [{ c: -21.5, l: 1.8, h: 5.4, y: 1.4, nu: true }, { c: -29, l: 1.8, h: 5.4, y: 1.4, nu: true }] },
    echelleSol: 2.2,
  });
  const livres = [];
  const coteBas = [Y, Y + 3.9], coteHaut = [Y + 4.2, Y + 8.4];
  for (const [y0, y1] of [coteBas, coteHaut]) {
    rayonnages(G, livres, V(-7.98, 0, -16.5), V(-7.98, 0, -23.3), y0, y1, Math.PI / 2, boisSombre);
    rayonnages(G, livres, V(-7.98, 0, -26.7), V(-7.98, 0, -33.8), y0, y1, Math.PI / 2, boisSombre);
    rayonnages(G, livres, V(7.98, 0, -16.5), V(7.98, 0, -20.4), y0, y1, -Math.PI / 2, boisSombre);
    rayonnages(G, livres, V(7.98, 0, -22.6), V(7.98, 0, -27.9), y0, y1, -Math.PI / 2, boisSombre);
    rayonnages(G, livres, V(7.98, 0, -30.1), V(7.98, 0, -33.8), y0, y1, -Math.PI / 2, boisSombre);
    rayonnages(G, livres, V(-7.8, 0, -33.98), V(-1.4, 0, -33.98), y0, y1, 0, boisSombre);
    rayonnages(G, livres, V(1.4, 0, -33.98), V(7.8, 0, -33.98), y0, y1, 0, boisSombre);
  }
  const mLivres = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ map: dosLivre(), roughness: 0.55 }), livres.length);
  livres.forEach((l, i) => { mLivres.setMatrixAt(i, l.m); mLivres.setColorAt(i, new THREE.Color(l.c)); });
  mLivres.receiveShadow = true;
  G.add(mLivres);
  // mezzanine et garde-corps de fer
  const mz = Y + 4.05;
  bloc(1.0, 0.18, 17.5, boisSombre, -7.3, mz, -25.15, G);
  bloc(1.0, 0.18, 17.5, boisSombre, 7.3, mz, -25.15, G);
  bloc(14.6, 0.18, 1.0, boisSombre, 0, mz, -33.3, G);
  const gc = [];
  for (let z = -16.6; z >= -32.8; z -= 0.22) { gc.push(mat4(-6.8, mz + 0.55, z), mat4(6.8, mz + 0.55, z)); }
  for (let x = -6.8; x <= 6.8; x += 0.22) gc.push(mat4(x, mz + 0.55, -32.8));
  G.add(copies(new THREE.CylinderGeometry(0.012, 0.012, 0.95, 5), M.fer, gc));
  for (const [l, x, z, p] of [[0.06, -6.8, -24.7, 16.2], [0.06, 6.8, -24.7, 16.2]]) bloc(l, 0.06, p, M.laiton, x, mz + 1.04, z, G);
  bloc(13.6, 0.06, 0.06, M.laiton, 0, mz + 1.04, -32.8, G);
  for (const [x, z] of [[-6.8, -20], [-6.8, -29], [6.8, -20], [6.8, -29]]) { const c = new THREE.Mesh(colonne(mz - Y, 0.11), boisSombre); c.position.set(x, Y, z); G.add(c); }
  // escalier à vis de la mezzanine
  const vis = [];
  for (let i = 0; i < 20; i++) { const a = i * 0.42; vis.push(mat4(5.6 + Math.cos(a) * 0.55, Y + 0.2 + i * 0.2, -31.6 + Math.sin(a) * 0.55, -a, [1.1, 0.05, 0.32])); }
  G.add(copies(new THREE.BoxGeometry(1, 1, 1), boisSombre, vis, true));
  G.add(bloc(0.1, 4.2, 0.1, M.laiton, 5.6, Y + 2.1, -31.6));
  // cheminée de marbre, feu, trumeau avec le Kersting
  bloc(0.7, 9, 3.4, murSang, -7.65, Y + 4.5, -25, 2, G);
  bloc(0.5, 1.5, 0.4, marbreBlanc, -7.15, Y + 0.75, -26.15, G);
  bloc(0.5, 1.5, 0.4, marbreBlanc, -7.15, Y + 0.75, -23.85, G);
  bloc(0.62, 0.22, 3.1, marbreBlanc, -7.1, Y + 1.6, -25, G);
  bloc(0.7, 0.1, 3.3, marbreBlanc, -7.05, Y + 1.75, -25, G);
  bloc(0.3, 1.3, 1.9, M.noir, -7.35, Y + 0.65, -25, G);
  for (const [dz, rz] of [[-0.3, 0.2], [0.3, -0.25], [0, 0]]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 1.1, 8), new THREE.MeshStandardMaterial({ color: 0x2a1a10, roughness: 1, emissive: 0x401000, emissiveIntensity: 0.6 })); b.rotation.set(Math.PI / 2, 0.15, rz); b.position.set(-7.1, Y + 0.16 + (dz === 0 ? 0.16 : 0), -25 + dz); G.add(b); }
  const braises = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.4).rotateX(-Math.PI / 2), lumiere(0xff5a10, 1.4)); braises.position.set(-7.1, Y + 0.05, -25); G.add(braises);
  for (let k = 0; k < 7; k++) { const f = flamme(0.45 + hasard() * 0.3, 2.2); f.position.set(-7.1, Y + 0.12, -25.55 + k * 0.18); G.add(f); }
  sources.push({ p: V(-6.6, Y + 0.9, -25), c: 0xff7a2a, i: 16, d: 13, feu: true });
  accroche('kersting', 1.9, -7.28, Y + 3.6, -25, Math.PI / 2);
  for (const d of [-1.2, 1.2]) { // flambeaux sur le manteau
    const fl = new THREE.Mesh(urne(0.4, 0.09), M.or); fl.position.set(-7.05, Y + 1.8, -25 + d); G.add(fl);
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.22, 8), M.cire); b.position.set(-7.05, Y + 2.3, -25 + d); G.add(b);
    const f = flamme(0.08, 3); f.position.set(-7.05, Y + 2.42, -25 + d); G.add(f);
  }
  // fenêtres au clair de lune, rideaux, faisceaux
  for (const z of [-21.5, -29]) {
    const v = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 5.4), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x5d76a8).multiplyScalar(0.9) })); v.position.set(8.12, Y + 4.1, z); v.rotation.y = -Math.PI / 2; G.add(v);
    const crois = [];
    for (let k = 1; k < 6; k++) crois.push(mat4(8.08, Y + 1.4 + k * 0.9, z, 0, [0.04, 0.05, 1.8]));
    crois.push(mat4(8.08, Y + 4.1, z, 0, [0.04, 5.4, 0.05]));
    G.add(copies(new THREE.BoxGeometry(1, 1, 1), M.fer, crois));
    for (const s of [-1, 1]) for (let k = 0; k < 5; k++) { const pli = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 7.2, 8), M.velours); pli.position.set(7.85, Y + 3.9, z + s * (1.15 + k * 0.12)); G.add(pli); }
    const fx = faisceau(9, 0.9, 1.8, 0x8fa8d8, 0.16); fx.position.set(8.0, Y + 6.6, z); fx.rotation.z = -0.62; G.add(fx);
  }
  // table de lecture, lampes vertes, globe, fauteuils, échelle
  bloc(4.2, 0.1, 1.5, boisNoyer, 1.2, Y + 0.82, -25, G);
  for (const [dx, dz] of [[-1.9, -0.6], [1.9, -0.6], [-1.9, 0.6], [1.9, 0.6]]) { const p = new THREE.Mesh(balustre(0.78, 0.07), boisNoyer); p.position.set(1.2 + dx, Y, -25 + dz); G.add(p); }
  const tapisBib = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 9).rotateX(-Math.PI / 2), tapisBleu); tapisBib.position.set(0.6, Y + 0.012, -25); G.add(tapisBib);
  for (const dx of [-0.6, 3.0]) {
    const l = new THREE.Group(); l.position.set(dx, Y + 0.87, -25.2); G.add(l);
    l.add(bloc(0.24, 0.03, 0.16, M.laiton, 0, 0.015, 0));
    l.add(bloc(0.02, 0.36, 0.02, M.laiton, 0, 0.2, 0));
    const abat = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.2, 0.14, 24, 1, true, 0, Math.PI), new THREE.MeshStandardMaterial({ color: 0x0f5a32, emissive: 0x0a4a22, emissiveIntensity: 1.6, side: THREE.DoubleSide, roughness: 0.2 }));
    abat.rotation.set(Math.PI / 2, 0, 0); abat.position.set(0, 0.4, 0.04); abat.scale.set(1.8, 1, 0.9); l.add(abat);
    const ampoule = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 8), lumiere(0xffe0a0, 3)); ampoule.position.set(0, 0.36, 0.04); l.add(ampoule);
    sources.push({ p: V(dx, Y + 1.15, -25.1), c: 0xffd08a, i: 3.5, d: 6 });
  }
  const livreOuvert = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.03, 0.34), M.ivoire); livreOuvert.position.set(1.4, Y + 0.885, -24.9); livreOuvert.rotation.y = 0.2; G.add(livreOuvert);
  const globe = new THREE.Group(); globe.position.set(5.6, Y, -21.6); G.add(globe);
  globe.add(new THREE.Mesh(balustre(0.7, 0.1), boisNoyer));
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.34, 32, 24), new THREE.MeshStandardMaterial({ map: canvas(512, 256, (x, w, h) => { x.fillStyle = '#c9b48a'; x.fillRect(0, 0, w, h); x.fillStyle = '#7a6440'; const r = graine(9); for (let i = 0; i < 26; i++) { x.beginPath(); const cx = r() * w, cy = h * 0.2 + r() * h * 0.6; for (let k = 0; k < 9; k++) { const a = (k / 9) * 6.28; const rr = 14 + r() * 40; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.7); } x.fill(); } x.strokeStyle = 'rgba(60,40,20,.5)'; for (let i = 0; i <= 12; i++) { x.beginPath(); x.moveTo(i * w / 12, 0); x.lineTo(i * w / 12, h); x.stroke(); } for (let j = 1; j < 6; j++) { x.beginPath(); x.moveTo(0, j * h / 6); x.lineTo(w, j * h / 6); x.stroke(); } }), roughness: 0.5 }));
  sphere.position.y = 1.08; sphere.rotation.z = 0.41; globe.add(sphere);
  const meridien = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.014, 6, 48), M.laiton); meridien.position.y = 1.08; meridien.rotation.y = Math.PI / 2; meridien.rotation.x = 0.41; globe.add(meridien);
  animes.push((t) => { sphere.rotation.y = t * 0.08; });
  const fauteuil = (x, z, ry) => {
    const f = new THREE.Group(); f.position.set(x, Y, z); f.rotation.y = ry; G.add(f);
    const m = M.cuir;
    f.add(pose(new THREE.Mesh(new RoundedBoxGeometry(1.0, 0.42, 0.9, 3, 0.08), m), 0, 0.3, 0));
    f.add(pose(new THREE.Mesh(new RoundedBoxGeometry(1.0, 0.62, 0.2, 3, 0.08), m), 0, 0.75, -0.38));
    for (const s of [-1, 1]) f.add(pose(new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.62, 0.9, 3, 0.08), m), s * 0.46, 0.5, 0));
    // capitons
    const cap = [];
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) cap.push(mat4(-0.3 + i * 0.2, 0.6 + j * 0.2, -0.27, 0, 0.018));
    f.add(copies(new THREE.SphereGeometry(1, 6, 4), M.laiton, cap));
  };
  fauteuil(-5.2, -23.4, -Math.PI / 2 - 0.5); fauteuil(-5.2, -26.6, -Math.PI / 2 + 0.5);
  const echelle = new THREE.Group(); echelle.position.set(7.2, Y, -25); echelle.rotation.z = 0.24; G.add(echelle);
  for (const d of [-0.28, 0.28]) echelle.add(bloc(0.05, 4.2, 0.06, boisNoyer, 0, 2.1, d));
  for (let k = 0; k < 13; k++) echelle.add(bloc(0.04, 0.04, 0.56, M.laiton, 0, 0.25 + k * 0.3, 0));
  const poussiereBib = particules(400, new THREE.Box3(V(-7, Y + 0.5, -33), V(7.8, Y + 8, -17)), 0xffe6c0, 0.02, 0.06); G.add(poussiereBib);
  sources.push({ p: V(0, Y + 7.5, -25), c: 0xffb070, i: 5, d: 14 });

  // ======================= SALLE DE BAL (x -11..11, z -60..-34.6, y 5.5..15.5) =======================
  salle(G, {
    x0: -11, x1: 11, z0: -60, z1: -34.6, y0: Y, H: 10, caissons: 3.15, pilastres: 2.75,
    mats: { sol: parquet, plafond: platre, mur: murSoie, lambris: murSoie, moulure, chapiteau: M.or, pilastre: platre, caisson: M.orMat },
    ouvertures: {
      s: [{ c: 0, l: 2.4, h: 3.8 }], n: [{ c: 0, l: 3.0, h: 4.4 }],
      e: [-39.5, -44.9, -50.3, -55.7].map(c => ({ c, l: 2.2, h: 6.4, y: 0.6, nu: true })),
      w: [-39.5, -44.9, -50.3, -55.7].map(c => ({ c, l: 2.4, h: 6.4, y: 0.6, nu: true })),
    },
    echelleSol: 2.6,
  });
  parquet.roughness = 0.35;
  for (const z of [-39.5, -44.9, -50.3, -55.7]) {
    const v = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 6.4), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x6a84b8) })); v.position.set(11.12, Y + 3.8, z); v.rotation.y = -Math.PI / 2; G.add(v);
    const arcV = new THREE.Mesh(new THREE.CircleGeometry(1.1, 24, 0, Math.PI), new THREE.MeshBasicMaterial({ color: 0x7a93c4 })); arcV.position.set(11.0, Y + 7.0, z); arcV.rotation.y = -Math.PI / 2; G.add(arcV);
    const cr = [];
    for (let k = 1; k < 7; k++) cr.push(mat4(11.06, Y + 0.6 + k * 0.91, z, 0, [0.04, 0.05, 2.2]));
    cr.push(mat4(11.06, Y + 3.8, z, 0, [0.04, 6.4, 0.05]));
    G.add(copies(new THREE.BoxGeometry(1, 1, 1), M.or, cr));
    for (const s of [-1, 1]) for (let k = 0; k < 6; k++) { const pli = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 8.6, 8), M.velours); pli.position.set(10.8, Y + 4.6, z + s * (1.2 + k * 0.11)); G.add(pli); }
    bloc(0.3, 0.5, 3.4, M.or, 10.85, Y + 8.85, z, G);
    const fx = faisceau(12, 1.1, 2.6, 0x9ab2e0, 0.13); fx.position.set(11, Y + 7.2, z); fx.rotation.z = -0.75; G.add(fx);
    // miroirs en face
    bloc(0.3, 6.4, 2.4, murSoie, -11.15, Y + 3.8, z, 2, G);
    const mi = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 6.0), M.miroir); mi.position.set(-10.9, Y + 3.9, z); mi.rotation.y = Math.PI / 2; G.add(mi);
    bloc(0.1, 6.4, 0.2, M.or, -10.86, Y + 3.9, z - 1.1, G); bloc(0.1, 6.4, 0.2, M.or, -10.86, Y + 3.9, z + 1.1, G);
    bloc(0.12, 0.6, 2.6, M.or, -10.86, Y + 7.2, z, G);
    const bl = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.8), new THREE.MeshStandardMaterial({ map: texCanvas(blasonCanvas(256, '#e2b86a')), transparent: true, alphaTest: 0.4, metalness: 1, roughness: 0.3 }));
    bl.position.set(-10.78, Y + 7.25, z); bl.rotation.y = Math.PI / 2; G.add(bl);
  }
  accroche('menzel', 3.2, -6.0, Y + 5.6, -59.85, 0);
  accroche('friedrich', 2.6, 6.0, Y + 5.6, -59.85, 0);
  // portes vitrées vers la serre
  const pv = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 4.4), new THREE.MeshBasicMaterial({ color: 0x3a5a5a, transparent: true, opacity: 0.25 })); pv.position.set(0, Y + 2.2, -60.1); G.add(pv);
  // trois lustres
  for (const z of [-41, -47.3, -53.6]) { const l = lustre(1.45, 10, 3); l.position.set(0, Y + 7.3, z); G.add(l); sources.push({ p: V(0, Y + 7.2, z), c: 0xffb878, i: 18, d: 20, lustre: true }); }
  // piano à queue
  const piano = new THREE.Group(); piano.position.set(-6.8, Y, -38.4); piano.rotation.y = 0.6; G.add(piano);
  const forme = new THREE.Shape(); forme.moveTo(-0.75, 0); forme.lineTo(0.75, 0); forme.lineTo(0.75, -0.9); forme.bezierCurveTo(0.75, -1.5, 0.2, -1.4, 0.05, -2.0); forme.bezierCurveTo(-0.1, -2.4, -0.75, -2.3, -0.75, -1.9); forme.lineTo(-0.75, 0);
  const caisse = new THREE.Mesh(new THREE.ExtrudeGeometry(forme, { depth: 0.36, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02 }), M.laque); caisse.rotation.x = Math.PI / 2; caisse.position.y = 1.0; piano.add(caisse);
  const couvercle = new THREE.Mesh(new THREE.ExtrudeGeometry(forme, { depth: 0.025, bevelEnabled: false }), M.laque); couvercle.position.set(0.75, 1.0, 0); couvercle.rotation.set(Math.PI / 2, -0.75, 0); couvercle.geometry.translate(-0.75, 0, 0); piano.add(couvercle);
  const tige = cube(0.02, 0.95, 0.02, M.laiton, 0.3, 1.38, -1.2, piano); tige.rotation.z = 0.5;
  for (const [x, z] of [[-0.6, -0.15], [0.6, -0.15], [-0.4, -1.9]]) piano.add(pose(new THREE.Mesh(colonne(0.66, 0.06), M.laque), x, 0, z));
  const touches = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.04, 0.18), new THREE.MeshStandardMaterial({ map: clavier(), roughness: 0.3 })); touches.position.set(0, 0.78, 0.09); piano.add(touches);
  piano.add(bloc(1.5, 0.12, 0.3, M.laque, 0, 0.7, 0.1));
  piano.add(bloc(0.9, 0.08, 0.36, M.velours, 0, 0.5, 0.85));
  for (const s of [-1, 1]) piano.add(bloc(0.05, 0.48, 0.05, M.laque, s * 0.4, 0.24, 0.85));
  // chaises dorées le long du mur des miroirs
  const chaises = [];
  for (let z = -37; z >= -58; z -= 1.35) chaises.push(z);
  const gChaise = mergeGeometries([new THREE.BoxGeometry(0.46, 0.06, 0.44).translate(0, 0.46, 0), new THREE.BoxGeometry(0.42, 0.5, 0.04).translate(0, 0.76, -0.2), ...[[-0.2, -0.18], [0.2, -0.18], [-0.2, 0.18], [0.2, 0.18]].map(([x, z]) => new THREE.CylinderGeometry(0.02, 0.015, 0.46, 6).translate(x, 0.23, z))].map(g => g.toNonIndexed()));
  G.add(copies(gChaise, M.or, chaises.map(z => mat4(-10.2, Y, z, Math.PI / 2)), true));
  G.add(copies(new THREE.BoxGeometry(0.42, 0.05, 0.4), M.velours, chaises.map(z => mat4(-10.2, Y + 0.5, z, Math.PI / 2))));
  // plafond peint : ciel ovale au centre
  const ciel = new THREE.Mesh(new THREE.CircleGeometry(4, 48).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ map: canvas(512, 512, (x, w, h) => { const g = x.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2); g.addColorStop(0, '#f6e6c2'); g.addColorStop(0.5, '#c9b28e'); g.addColorStop(1, '#5a6f8f'); x.fillStyle = g; x.fillRect(0, 0, w, h); const r = graine(4); x.fillStyle = 'rgba(255,248,232,.5)'; for (let i = 0; i < 90; i++) { x.beginPath(); x.arc(r() * w, r() * h, 10 + r() * 40, 0, 6.28); x.fill(); } }) }));
  ciel.scale.set(1.4, 1, 1); ciel.position.set(0, Y + 9.97, -47.3); G.add(ciel);
  const cadreCiel = new THREE.Mesh(new THREE.TorusGeometry(4, 0.12, 8, 64), M.or); cadreCiel.rotation.x = Math.PI / 2; cadreCiel.scale.set(1.4, 1, 1); cadreCiel.position.set(0, Y + 9.9, -47.3); G.add(cadreCiel);
  // valse des lueurs : huit couples qui tournent
  const couples = [];
  const gOrbe = new THREE.SphereGeometry(0.07, 12, 8);
  for (let i = 0; i < 8; i++) {
    const c = new THREE.Group(); G.add(c);
    const a = new THREE.Mesh(gOrbe, lumiere(0xffd9a0, 2.6)), b = new THREE.Mesh(gOrbe, lumiere(0xc8d8ff, 2.2));
    a.position.x = 0.32; b.position.x = -0.32; c.add(a, b);
    couples.push({ c, ph: (i / 8) * Math.PI * 2 });
  }
  animes.push((t) => {
    for (const k of couples) {
      const a = k.ph + t * 0.16;
      k.c.position.set(Math.cos(a) * 5.2, Y + 1.3 + Math.sin(t * 1.2 + k.ph) * 0.12, -47.3 + Math.sin(a) * 7.0);
      k.c.rotation.y = -t * 2.4 + k.ph;
    }
  });
  G.add(particules(500, new THREE.Box3(V(-10, Y + 0.3, -59), V(10.5, Y + 9, -35)), 0xffe2b8, 0.022, 0.05));

  // ======================= SERRE (x -9..9, z -80..-60.3) =======================
  const tuiles = new THREE.MeshStandardMaterial({ map: carreaux(), roughness: 0.6 });
  tuiles.map.wrapS = tuiles.map.wrapT = THREE.RepeatWrapping;
  const solSerre = new THREE.Mesh(uvMonde(new THREE.PlaneGeometry(18, 19.7).rotateX(-Math.PI / 2).translate(0, Y, -70.15), 1.6), tuiles); solSerre.receiveShadow = true; G.add(solSerre);
  bloc(18.6, 0.9, 0.3, murPierre, 0, Y + 0.45, -80.15, 1.6, G);
  for (const s of [-1, 1]) bloc(0.3, 0.9, 19.7, murPierre, s * 9.15, Y + 0.45, -70.15, 1.6, G);
  // armature de fonte : montants, voûte en anse de panier, pannes
  const fonte = [];
  for (let z = -60.6; z >= -80; z -= 1.95) {
    for (const s of [-1, 1]) fonte.push(mat4(s * 9.0, Y + 2.7, z, 0, [0.1, 3.6, 0.1]));
    const arc = new THREE.Mesh(new THREE.TorusGeometry(9, 0.07, 6, 48, Math.PI), M.fer); arc.scale.set(1, 0.5, 1); arc.position.set(0, Y + 4.5, z); G.add(arc);
  }
  for (let k = 1; k < 12; k++) { const a = (k / 12) * Math.PI; fonte.push(mat4(Math.cos(a) * 9, Y + 4.5 + Math.sin(a) * 4.5, -70.3, 0, [0.06, 0.06, 19.4])); }
  for (const s of [-1, 1]) for (const y of [Y + 0.95, Y + 2.7, Y + 4.5]) fonte.push(mat4(s * 9.0, y, -70.3, 0, [0.08, 0.08, 19.4]));
  G.add(copies(new THREE.BoxGeometry(1, 1, 1), M.fer, fonte));
  const voute = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 19.5, 48, 1, true, Math.PI / 2, Math.PI).rotateX(Math.PI / 2), M.verre);
  voute.scale.set(1, 0.5, 1); voute.position.set(0, Y + 4.5, -70.3); G.add(voute);
  for (const s of [-1, 1]) { const v = new THREE.Mesh(new THREE.PlaneGeometry(19.5, 3.6), M.verre); v.position.set(s * 9.02, Y + 2.7, -70.3); v.rotation.y = Math.PI / 2; G.add(v); }
  // palmiers : stipe courbé, palmes peintes
  const palme = new THREE.MeshStandardMaterial({ map: fronde(), alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.7 });
  const stipe = new THREE.MeshStandardMaterial({ color: 0x5a4a36, roughness: 1 });
  const palmier = (x, z, h, seed) => {
    const r = graine(seed);
    const pts = [V(x, Y, z), V(x + (r() - 0.5) * 0.8, Y + h * 0.4, z + (r() - 0.5) * 0.8), V(x + (r() - 0.5) * 1.6, Y + h, z + (r() - 0.5) * 1.6)];
    const c = new THREE.CatmullRomCurve3(pts);
    G.add(new THREE.Mesh(new THREE.TubeGeometry(c, 20, 0.16, 8), stipe));
    const anneaux = [];
    for (let k = 1; k < 18; k++) { const p = c.getPoint(k / 18); anneaux.push(mat4(p.x, p.y, p.z, r() * 6, [1, 0.5, 1])); }
    G.add(copies(new THREE.TorusGeometry(0.17, 0.035, 5, 12).rotateX(Math.PI / 2), stipe, anneaux));
    const sommet = pts[2];
    for (let k = 0; k < 12; k++) {
      const f = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2.6, 1, 6), palme);
      const pos = f.geometry.attributes.position; for (let i = 0; i < pos.count; i++) { const y = pos.getY(i) + 1.3; pos.setZ(i, -y * y * 0.12); } f.geometry.computeVertexNormals();
      f.geometry.translate(0, 1.3, 0);
      f.position.copy(sommet); f.rotation.set(-0.9 - r() * 0.5, (k / 12) * Math.PI * 2, 0, 'YXZ'); G.add(f);
      animes.push((t) => { f.rotation.x = -0.9 - Math.sin(t * 0.7 + k) * 0.04 - (k % 3) * 0.15; });
    }
    const pot = new THREE.Mesh(urne(1.0, 0.65), new THREE.MeshStandardMaterial({ color: 0x9a5a3a, roughness: 0.85 })); pot.position.set(x, Y, z); G.add(pot);
  };
  palmier(-6.5, -64, 6.2, 1); palmier(6.6, -66, 7.0, 2); palmier(-6.2, -76.5, 6.6, 3); palmier(6.2, -77, 5.4, 4);
  // fougères et orangers
  const fougeres = [];
  for (let i = 0; i < 22; i++) { const s = i % 2 ? 1 : -1; const z = -61.5 - hasard() * 17.5; for (let k = 0; k < 9; k++) fougeres.push(mat4(s * (7.8 - hasard() * 1.4), Y + 0.1, z, (k / 9) * 6.28 + hasard(), [0.4, 0.45, 0.5], -0.9 - hasard() * 0.4)); }
  G.add(copies(new THREE.PlaneGeometry(1, 2).translate(0, 1, 0), palme, fougeres));
  for (const [x, z] of [[-3.2, -63], [3.2, -63], [-3.2, -77.5], [3.2, -77.5]]) {
    const caisseO = bloc(0.9, 0.8, 0.9, new THREE.MeshStandardMaterial({ color: 0x2c3e34, roughness: 0.7 }), x, Y + 0.4, z, G); void caisseO;
    G.add(bloc(0.08, 1.2, 0.08, stipe, x, Y + 1.4, z));
    const houppe = new THREE.Mesh(new THREE.IcosahedronGeometry(0.85, 3), new THREE.MeshStandardMaterial({ color: 0x2a4a22, roughness: 0.8, flatShading: true }));
    const pp = houppe.geometry.attributes.position; for (let i = 0; i < pp.count; i++) { const v = V(pp.getX(i), pp.getY(i), pp.getZ(i)); v.multiplyScalar(1 + (hasard() - 0.5) * 0.25); pp.setXYZ(i, v.x, v.y, v.z); } houppe.geometry.computeVertexNormals();
    houppe.position.set(x, Y + 2.4, z); G.add(houppe);
    const oranges = [];
    for (let k = 0; k < 18; k++) { const d = V(hasard() - 0.5, hasard() - 0.4, hasard() - 0.5).normalize().multiplyScalar(0.86); oranges.push(mat4(x + d.x, Y + 2.4 + d.y, z + d.z, 0, 0.07)); }
    G.add(copies(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshStandardMaterial({ color: 0xe07a1a, roughness: 0.5, emissive: 0x301000 }), oranges));
  }
  // banc de fonte et le Manet sur son chevalet
  const banc = new THREE.Group(); banc.position.set(-1.6, Y, -71); banc.rotation.y = 0.4; G.add(banc);
  for (let k = 0; k < 6; k++) banc.add(bloc(1.8, 0.03, 0.06, M.fer, 0, 0.46, -0.2 + k * 0.08));
  for (let k = 0; k < 5; k++) banc.add(bloc(1.8, 0.05, 0.02, M.fer, 0, 0.6 + k * 0.1, -0.3));
  for (const s of [-1, 1]) { const pts = []; for (let k = 0; k <= 12; k++) { const a = k / 12; pts.push(V(s * 0.85, 0.95 * a, -0.25 + Math.sin(a * 3) * 0.18)); } banc.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, 0.03, 6), M.fer)); }
  const chevalet = new THREE.Group(); chevalet.position.set(3.6, Y, -71.8); chevalet.rotation.y = -0.5; G.add(chevalet);
  for (const s of [-1, 1]) { const p = cube(0.06, 2.4, 0.06, boisNoyer, s * 0.42, 1.2, 0, chevalet); p.rotation.z = -s * 0.1; }
  const arr = cube(0.06, 2.3, 0.06, boisNoyer, 0, 1.1, -0.4, chevalet); arr.rotation.x = -0.3;
  chevalet.add(bloc(1.3, 0.06, 0.12, boisNoyer, 0, 0.72, 0.05));
  const manet = tableau('manet', 0.95, 0.08); manet.position.set(0, 1.25, 0.08); manet.rotation.x = -0.08; chevalet.add(manet);
  // la lune par le vitrage, brume et lucioles de serre
  const lunePlan = new THREE.DirectionalLight(0x9db6ee, 0.9); lunePlan.position.set(-8, 40, -60); lunePlan.target.position.set(0, Y, -72); G.add(lunePlan, lunePlan.target);
  G.add(particules(260, new THREE.Box3(V(-8, Y + 0.3, -79), V(8, Y + 6, -61)), 0xd8ff9a, 0.03, 0.05));
  sources.push({ p: V(0, Y + 3.2, -70), c: 0xb8c8ff, i: 6, d: 16 });
  sources.push({ p: V(3.3, Y + 2.6, -71.2), c: 0xffc890, i: 3, d: 5 });

  // ======================= TOUR : escalier à vis (centre 0, -86 ; y 5.5 → 18) =======================
  const TZ = -86, HAUT = 18;
  bloc(2.6, 3.8, 0.3, murPierre, -2.6, Y + 1.9, -80.6, 1.6, G); bloc(2.6, 3.8, 0.3, murPierre, 2.6, Y + 1.9, -80.6, 1.6, G);
  bloc(2.4, 0.3, 1.8, murPierre, 0, Y + 3.95, -81.0, 1.6, G);
  for (const s of [-1, 1]) bloc(0.3, 3.8, 1.8, murPierre, s * 1.35, Y + 1.9, -81.0, 1.6, G);
  bloc(2.4, 0.05, 2.0, murPierre, 0, Y + 0.02, -81.0, 1.6, G);
  const murTour = pbr('medieval_blocks_02', { color: 0x8a8274, normal: 1.4, side: THREE.BackSide });
  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(4.3, 4.3, HAUT - Y + 0.5, 48, 1, true, 0.2, Math.PI * 2 - 0.4), murTour);
  for (const k of ['map', 'normalMap', 'roughnessMap', 'aoMap']) murTour[k].repeat.set(20, 10);
  cyl.position.set(0, (HAUT + Y) / 2, TZ); G.add(cyl);
  const hautPorte = new THREE.Mesh(new THREE.CylinderGeometry(4.3, 4.3, HAUT - Y - 3.6, 6, 1, true, -0.21, 0.42), murTour); // mur au-dessus de la porte
  hautPorte.position.set(0, (HAUT + Y + 3.85) / 2, TZ); G.add(hautPorte);
  const solTour = new THREE.Mesh(new THREE.CircleGeometry(4.3, 48).rotateX(-Math.PI / 2), murPierre); solTour.position.set(0, Y + 0.01, TZ); G.add(solTour);
  const noyau = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, HAUT - Y + 3, 24), murPierre); noyau.position.set(0, (HAUT + Y + 3) / 2, TZ); G.add(noyau);
  const nM = 60, pas = (HAUT - Y) / nM, angle0 = Math.PI / 2; // départ côté +Z, face à l'entrée
  const marchesT = [];
  for (let i = 0; i < nM; i++) {
    const a = angle0 + i * (Math.PI * 2 / 20);
    marchesT.push(mat4(Math.cos(a) * 2.3, Y + (i + 1) * pas - 0.1, TZ + Math.sin(a) * 2.3, -a, [3.7, 0.2, 0.78]));
  }
  G.add(copies(new THREE.BoxGeometry(1, 1, 1), pbr('medieval_blocks_02', { color: 0xa59c8c }), marchesT, true));
  const rampe = [];
  for (let k = 0; k <= 240; k++) { const i = (k / 240) * nM; const a = angle0 + i * (Math.PI * 2 / 20); rampe.push(V(Math.cos(a) * 4.05, Y + i * pas + 1.0, TZ + Math.sin(a) * 4.05)); }
  G.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rampe), 480, 0.035, 6), M.laiton));
  for (let k = 0; k < 7; k++) { // archères et appliques à flamme
    const a = angle0 + 0.9 + k * 2.2, y = Y + 1.6 + k * 1.75;
    const fe = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 1.3), new THREE.MeshBasicMaterial({ color: 0x7c94c8 })); fe.position.set(Math.cos(a) * 4.25, y + 0.6, TZ + Math.sin(a) * 4.25); fe.rotation.y = -a - Math.PI / 2; G.add(fe);
    const b = a + 1.1;
    const app = new THREE.Group(); app.position.set(Math.cos(b) * 4.05, y + 0.8, TZ + Math.sin(b) * 4.05); app.rotation.y = -b - Math.PI / 2; G.add(app);
    app.add(bloc(0.08, 0.3, 0.06, M.fer, 0, 0, 0)); app.add(bloc(0.04, 0.04, 0.3, M.fer, 0, 0.1, 0.15));
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.04, 0.08, 10), M.fer); cup.position.set(0, 0.14, 0.3); app.add(cup);
    const f = flamme(0.28, 2.4); f.position.set(0, 0.16, 0.3); app.add(f);
    sources.push({ p: V(Math.cos(b) * 3.7, y + 1.1, TZ + Math.sin(b) * 3.7), c: 0xff9a40, i: 5, d: 7, feu: true });
  }

  // ======================= OBSERVATOIRE (y 18) =======================
  const R0 = 6;
  const aFin = angle0 + (nM - 1) * (Math.PI * 2 / 20);
  for (const [r0, r1, t0, tl] of [[4.25, R0, 0, Math.PI * 2], [0.45, 4.25, -(aFin - 1.7), Math.PI * 2 - 1.95]]) {
    for (const sens of [1, -1]) { const g = new THREE.RingGeometry(r0, r1, 64, 1, t0, tl).rotateX(-Math.PI / 2 * sens); const m = new THREE.Mesh(uvMonde(g, 2.2), sens > 0 ? parquet : murPierre); m.position.set(0, HAUT - (sens > 0 ? 0 : 0.02), TZ); G.add(m); }
  }
  const murObs = pbr('plastered_stone_wall', { color: 0xbfae8a, side: THREE.BackSide });
  for (const k of ['map', 'normalMap', 'roughnessMap', 'aoMap']) murObs[k].repeat.set(10, 2);
  const c2 = new THREE.Mesh(new THREE.CylinderGeometry(R0, R0, 3.6, 64, 1, true), murObs); c2.position.set(0, HAUT + 1.8, TZ); G.add(c2);
  const boisDome = pbr('dark_wood', { color: 0x8a6440, side: THREE.BackSide });
  for (const k of ['map', 'normalMap', 'roughnessMap', 'aoMap']) boisDome[k].repeat.set(14, 4);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(R0, 64, 24, -Math.PI / 2 + 0.3, Math.PI * 2 - 0.6, 0, Math.PI / 2), boisDome); dome.position.set(0, HAUT + 3.6, TZ); G.add(dome);
  for (let k = 0; k < 20; k++) { const a = (k / 20) * Math.PI * 2; if (Math.abs(a - Math.PI / 2) < 0.4) continue; const r = new THREE.Mesh(new THREE.TorusGeometry(R0 - 0.05, 0.07, 5, 32, Math.PI / 2), M.laiton); r.rotation.y = a; r.position.set(0, HAUT + 3.6, TZ); G.add(r); }
  const couronneD = new THREE.Mesh(new THREE.TorusGeometry(R0 - 0.08, 0.12, 6, 96), M.laiton); couronneD.rotation.x = Math.PI / 2; couronneD.position.set(0, HAUT + 3.6, TZ); G.add(couronneD);
  // la lunette pointée par la fente
  const lunette = new THREE.Group(); lunette.position.set(0, HAUT + 1.9, TZ - 1.4); G.add(lunette);
  const pied = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.4, 1.9, 16), M.fer); pied.position.y = -0.95; lunette.add(pied);
  const tube = new THREE.Group(); tube.rotation.x = -0.82; lunette.add(tube);
  const t0 = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.2, 4.6, 32), M.laiton); t0.position.y = 1.2; tube.add(t0);
  for (const y of [-0.9, 0.2, 1.6, 3.3]) { const b = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.03, 6, 24), M.or); b.rotation.x = Math.PI / 2; b.position.y = y; tube.add(b); }
  const oculaire = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.4, 16), M.fer); oculaire.position.y = -1.25; tube.add(oculaire);
  const chercheur = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 1.2, 12), M.laiton); chercheur.position.set(0.32, 0.6, 0); tube.add(chercheur);
  // l'orrery qui tourne
  const orrery = new THREE.Group(); orrery.position.set(2.6, HAUT, TZ + 1.4); G.add(orrery);
  orrery.add(new THREE.Mesh(colonne(0.9, 0.12), boisNoyer));
  const plateau = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.06, 48), boisNoyer); plateau.position.y = 0.92; orrery.add(plateau);
  const soleil = new THREE.Mesh(new THREE.SphereGeometry(0.14, 24, 16), lumiere(0xffc060, 3)); soleil.position.y = 1.32; orrery.add(soleil);
  orrery.add(pose(new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.4), M.laiton), 0, 1.12, 0));
  for (const [rr, inc] of [[0.85, 0.3], [0.85, -0.5]]) { const an = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.01, 6, 64), M.laiton); an.position.y = 1.32; an.rotation.set(Math.PI / 2 + inc, 0, 0); orrery.add(an); }
  const planetes = [];
  const dPlan = [[0.22, 0.03, 0xb0a080, 4.1], [0.32, 0.045, 0xe0c080, 1.6], [0.43, 0.05, 0x5a8ac8, 1.0], [0.53, 0.04, 0xc0583a, 0.53], [0.68, 0.09, 0xd8b890, 0.084], [0.82, 0.075, 0xe8d8a8, 0.034]];
  for (const [r, s, c, v] of dPlan) {
    const bras = new THREE.Group(); bras.position.y = 1.32; orrery.add(bras);
    const tige = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, r).rotateZ(Math.PI / 2).translate(r / 2, 0, 0), M.laiton); bras.add(tige);
    const pl = new THREE.Mesh(new THREE.SphereGeometry(s, 20, 14), new THREE.MeshStandardMaterial({ color: c, roughness: 0.5 })); pl.position.x = r; bras.add(pl);
    if (s === 0.075) { const anneau = new THREE.Mesh(new THREE.RingGeometry(0.1, 0.16, 32), new THREE.MeshStandardMaterial({ color: 0xd8c8a0, side: THREE.DoubleSide })); anneau.rotation.x = 1.2; pl.add(anneau); }
    planetes.push({ bras, v: v * 0.5, ph: hasard() * 6.28 });
  }
  animes.push((t) => { for (const p of planetes) p.bras.rotation.y = p.ph + t * p.v; });
  sources.push({ p: V(2.6, HAUT + 1.6, TZ + 1.4), c: 0xffc070, i: 5, d: 7 });
  // bureau de l'astronome
  const bureau = new THREE.Group(); bureau.position.set(-3.6, HAUT, TZ + 1.6); bureau.rotation.y = 1.1; G.add(bureau);
  bureau.add(bloc(2.0, 0.08, 1.0, boisNoyer, 0, 0.82, 0));
  for (const [x, z] of [[-0.9, -0.42], [0.9, -0.42], [-0.9, 0.42], [0.9, 0.42]]) bureau.add(bloc(0.07, 0.8, 0.07, boisNoyer, x, 0.4, z));
  const carte = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.82).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: carteCiel(), roughness: 0.8 })); carte.position.set(-0.2, 0.865, 0); carte.rotation.y = 0.1; bureau.add(carte);
  for (const d of [0.6, 0.78]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.22, 8), M.cire); b.position.set(d, 0.97, -0.25); bureau.add(b); const f = flamme(0.08, 3); f.position.set(d, 1.09, -0.25); bureau.add(f); }
  sources.push({ p: V(-3.6, HAUT + 1.3, TZ + 1.6), c: 0xffa860, i: 4, d: 6 });
  const astrolabe = new THREE.Group(); astrolabe.position.set(0.55, 1.05, 0.15); bureau.add(astrolabe);
  for (const [rx, ry] of [[0, 0], [Math.PI / 2, 0], [Math.PI / 2, Math.PI / 2], [0.4, 0.7]]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.008, 6, 40), M.laiton); r.rotation.set(rx, ry, 0); astrolabe.add(r); }
  animes.push((t) => { astrolabe.rotation.y = t * 0.2; });
  const tWright = tableau('orrery', 1.3, 0.12);
  G.add(tWright);
  tWright.position.set(Math.cos(Math.PI * 0.18) * (R0 - 0.08), HAUT + 1.9, TZ + Math.sin(Math.PI * 0.18) * (R0 - 0.08));
  tWright.rotation.set(0, -Math.PI / 2 - Math.PI * 0.18, 0);

  // ---------- ciel de nuit autour de tout l'intérieur (vu par les fenêtres et la fente) ----------
  const cielNuit = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    vertexShader: `varying vec3 vD; void main(){ vD=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 vD; void main(){ float h=vD.y; vec3 c=mix(vec3(.10,.13,.2),vec3(.01,.015,.035),smoothstep(-.05,.6,h)); gl_FragColor=vec4(c,1.);}`,
  }));
  cielNuit.position.set(0, 0, -45); G.add(cielNuit);
  const nE = 2400, pE = new Float32Array(nE * 3), sE = new Float32Array(nE);
  for (let i = 0; i < nE; i++) { const v = V(hasard() - 0.5, hasard() * 0.9 + 0.05, hasard() - 0.5).normalize().multiplyScalar(380); pE.set([v.x, v.y, v.z - 45], i * 3); sE[i] = hasard(); }
  const gE = new THREE.BufferGeometry(); gE.setAttribute('position', new THREE.BufferAttribute(pE, 3)); gE.setAttribute('aS', new THREE.BufferAttribute(sE, 1));
  const etoiles = new THREE.Points(gE, new THREE.ShaderMaterial({
    uniforms: { uTime: temps }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float aS; uniform float uTime; varying float vA; void main(){ vA=(.4+.6*aS)*(.7+.3*sin(uTime*(1.+aS*3.)+aS*50.)); vec4 mv=modelViewMatrix*vec4(position,1.); gl_PointSize=1.+aS*aS*3.; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `varying float vA; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(vec3(1.,.96,.88)*vA*smoothstep(.5,0.,d),1.); }`,
  }));
  etoiles.frustumCulled = false; G.add(etoiles);
  const luneDisque = new THREE.Mesh(new THREE.CircleGeometry(9, 48), lumiere(0xf6ecd2, 2.0)); luneDisque.position.set(260, 150, -160); luneDisque.lookAt(0, 0, -45); G.add(luneDisque);

  // ---------- lumières : un petit lot de vraies lumières qui vont aux sources les plus proches ----------
  G.add(new THREE.AmbientLight(0xffe2c0, 0.16));
  G.add(new THREE.HemisphereLight(0x8090b0, 0x302018, 0.18));
  const lot = Array.from({ length: 7 }, () => { const l = new THREE.PointLight(0xffffff, 0, 10, 1.7); G.add(l); return l; });
  const _c = V();
  function maj(t, dt, camera) {
    _c.copy(camera.position).sub(DECALAGE);
    const tri = sources.map((s) => [s.p.distanceToSquared(_c) / (s.lustre ? 4 : 1), s]).sort((a, b) => a[0] - b[0]);
    lot.forEach((l, i) => {
      const s = tri[i][1];
      l.position.copy(s.p); l.color.set(s.c); l.distance = s.d;
      const v = s.feu ? 0.18 : 0.06;
      l.intensity = s.i * (1 - v + v * (Math.sin(t * 13 + i * 2.1) * 0.5 + Math.sin(t * 29 + i) * 0.5));
    });
  }

  return { groupe: G, maj, TZ, HAUT, ETAGE, angle0, nMarchesTour: nM, livres: livres.length };
}
