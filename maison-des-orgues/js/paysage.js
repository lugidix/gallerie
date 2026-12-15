// Le site : plateau de lave, falaise d'orgues basaltiques, pins sylvestres, cour de pouzzolane,
// allée bordée de bornes, vallée noyée de brume, hameau lointain, silhouettes des puys.
import * as THREE from 'three';
import { pbr, copies, mat4, graine, M, lumiere, temps, brume, poser, Lot } from './lib.js';

const h = graine(77);
const r = (a, b) => a + (b - a) * h();

// bruit de valeur simple (côté JS) pour le relief
function h2(x, z) { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); }
function bruit(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
  const a = h2(ix, iz), b = h2(ix + 1, iz), c = h2(ix, iz + 1), d = h2(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}
const fbm = (x, z) => { let v = 0, a = 0.5; for (let i = 0; i < 5; i++) { v += a * bruit(x, z); x *= 2.03; z *= 2.03; a *= 0.5; } return v; };
const lisse = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Bord de la falaise : droit devant la maison, puis il recule en s'éloignant.
export const bordFalaise = (x) => 19.6 + Math.max(0, Math.abs(x) - 34) ** 1.35 * 0.06 + (fbm(x * 0.05, 3.1) - 0.5) * (Math.abs(x) > 34 ? 2.2 : 0);
// Axe de l'allée d'arrivée, qui monte vers le nord en courbe douce
export const allee = (z) => (z > -32 ? 0 : Math.sin((z + 32) * 0.012) * 14);

// Hauteur du plateau : plat autour de la maison et le long de l'allée, ondulé au-delà.
export function hauteur(x, z) {
  const dMaison = Math.hypot(Math.max(0, Math.abs(x - 3) - 34), Math.max(0, -z - 40, z - 20));
  let k = lisse(6, 70, dMaison);
  if (z < -28) k *= lisse(5, 16, Math.abs(x - allee(z)));
  return (fbm(x * 0.012 + 4, z * 0.012) - 0.45) * 9 * k + lisse(80, 260, dMaison) * 6;
}

export function construirePaysage(scene) {
  const G = new THREE.Group(); G.name = 'paysage'; scene.add(G);
  const herbe = pbr('sparse_grass', { color: 0x6f7560 });
  const gravier = pbr('gravel', { color: 0x9a9a98 });
  const pouzzolane = pbr('gravel', { color: 0xc86a48, rough: 1 });
  const roche = pbr('dark_rock', { color: 0x8a8782, normal: 1.4 });

  // ---------- plateau (UV au mètre : une tuile = 4 m) ----------
  {
    const W = 640, D = 360, sx = 2.5, sz = 1.25;
    const nx = Math.round(W / sx), nz = Math.round(D / sz);
    const g = new THREE.PlaneGeometry(W, D, nx, nz).rotateX(-Math.PI / 2).translate(0, 0, -D / 2 + 24);
    const p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), zc = bordFalaise(x);
      p.setY(i, z > zc ? -14 : hauteur(x, z) - lisse(zc - 2.5, zc, z) * 0.35);
      uv.setXY(i, x / 4, z / 4);
    }
    g.computeVertexNormals();
    const sol = new THREE.Mesh(g, herbe); sol.receiveShadow = true; G.add(sol);
  }
  // ---------- vallée, 12 m plus bas, avec des collines qui remontent au loin ----------
  {
    const g = new THREE.PlaneGeometry(2400, 1500, 160, 100).rotateX(-Math.PI / 2).translate(0, 0, 760);
    const p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      p.setY(i, -12.5 + (fbm(x * 0.004, z * 0.004) - 0.4) * 40 * lisse(60, 500, z) + lisse(500, 1400, z) * 60);
      uv.setXY(i, x / 6, z / 6);
    }
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x1c231d, roughness: 1 }));
    m.receiveShadow = true; G.add(m);
  }

  // ---------- falaise d'orgues : prismes hexagonaux, plus hauts au bord, cassés vers le bas ----------
  {
    const geo = new THREE.CylinderGeometry(1, 1, 1, 6, 1).translate(0, -0.5, 0);
    const mats = [], cassees = [];
    const R = 0.46, dx = R * Math.sqrt(3), dz = R * 1.5;
    for (let row = 0; row < 9; row++) {
      for (let x = -150 + (row % 2) * dx / 2; x < 150; x += dx) {
        const zc = bordFalaise(x), z = zc - 0.2 + row * dz;
        const haut = -row * 1.45 - h() * 0.7 * (row ? 1 : 0.3) - 0.05;
        const bas = -14.5;
        if (haut <= bas + 0.5) continue;
        const rr = R * r(0.92, 1.04);
        mats.push(mat4(x + r(-0.04, 0.04), haut, z, r(0, 1.05), [rr, haut - bas, rr]));
        // tête de colonne cassée en biais, de temps en temps
        if (row > 0 && h() < 0.25) cassees.push(mat4(x, haut + 0.18, z, r(0, 6), [rr * 0.98, 0.4, rr * 0.98], r(-0.25, 0.25), r(-0.25, 0.25)));
      }
    }
    // éboulis au pied : tronçons couchés
    for (let k = 0; k < 260; k++) {
      const x = r(-120, 120), z = bordFalaise(x) + r(14, 22);
      cassees.push(mat4(x, -12.2, z, r(0, 6), [0.4, r(0.6, 2.2), 0.4], Math.PI / 2 + r(-0.3, 0.3), r(-0.2, 0.2)));
    }
    const orgue = pbr('dark_rock', { color: 0xb4afa6, normal: 1.6, rough: 0.72 });
    G.add(copies(geo, orgue, mats, true));
    G.add(copies(geo, orgue, cassees, true));
  }

  // ---------- cour de pouzzolane rouge, pas japonais de basalte, rochers de lave ----------
  const L = new Lot();
  L.boite(pouzzolane, -12, 0.0, -32, 12, 0.03, -16, 3);
  for (let z = -31.4; z < -16.3; z += 1.05) L.boite(roche, -0.75, 0.0, z, 0.75, 0.06, z + 0.62, 1.2);
  // allée d'arrivée en gravier sombre, avec bornes lumineuses en corten tous les 12 m
  {
    const pts = [];
    for (let z = -32; z > -330; z -= 3) pts.push([allee(z), z]);
    const pos = [], uv = [], idx = [];
    pts.forEach(([x, z], i) => {
      const y = hauteur(x, z) + 0.03;
      pos.push(x - 3, y, z, x + 3, y, z); uv.push((x - 3) / 4, z / 4, (x + 3) / 4, z / 4);
      if (i) { const a = (i - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, gravier); m.receiveShadow = true; G.add(m);
    const bornes = [], fentes = [];
    for (let z = -36; z > -320; z -= 12) for (const c of [-1, 1]) {
      const x = allee(z) + c * 3.6, y = hauteur(x, z);
      bornes.push(mat4(x, y + 0.45, z, 0, [0.16, 0.9, 0.16]));
      fentes.push(mat4(x - c * 0.081, y + 0.55, z, 0, [0.004, 0.32, 0.05]));
    }
    const corten = pbr('rusty_metal_02', { color: 0x6e3a22, rough: 0.9 });
    G.add(copies(new THREE.BoxGeometry(1, 1, 1), corten, bornes, true));
    G.add(copies(new THREE.BoxGeometry(1, 1, 1), lumiere(0xffb46a, 3), fentes));
  }
  L.construire(G);
  poser(G, 'moon_rock_01', -8.5, 0, -24, 0.6, 1.3);
  poser(G, 'moon_rock_03', -6.8, 0, -22.4, 2.1, 0.7);
  poser(G, 'moon_rock_01', 9.2, 0, -28.5, 4.0, 0.9);
  poser(G, 'moon_rock_03', 7.4, 0, -19.6, 1.2, 0.55);

  // ---------- arbres ----------
  const vent = { value: 0.25 };
  const feuillage = (couleur) => {
    const m = new THREE.MeshStandardMaterial({ color: couleur, roughness: 0.9, flatShading: true });
    m.onBeforeCompile = (s) => {
      s.uniforms.uTime = temps; s.uniforms.uVent = vent;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime, uVent;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vec4 ip = instanceMatrix[3];
          float ph = ip.x * 0.37 + ip.z * 0.21;
          transformed.x += sin(uTime * 0.9 + ph) * uVent * (0.6 + position.y);
          transformed.z += cos(uTime * 0.7 + ph * 1.3) * uVent * 0.6 * (0.6 + position.y);`);
    };
    return m;
  };
  const tronc = new THREE.CylinderGeometry(0.5, 1, 1, 7, 1).translate(0, 0.5, 0);
  const touffe = new THREE.IcosahedronGeometry(1, 1);
  {
    const pp = touffe.attributes.position;
    for (let i = 0; i < pp.count; i++) { const k = 0.82 + 0.36 * h2(pp.getX(i) * 3.1, pp.getZ(i) * 2.7 + pp.getY(i)); pp.setXYZ(i, pp.getX(i) * k, pp.getY(i) * k * 0.55, pp.getZ(i) * k); }
    touffe.computeVertexNormals();
  }
  const troncs = [], touffes = [];
  // pins sylvestres : fût nu, haut orangé, couronne en plateaux
  const pin = (x, z, s) => {
    const y = hauteur(x, z), H = s * r(13, 19);
    troncs.push(mat4(x, y - 0.3, z, 0, [0.22 * s, H, 0.22 * s], r(-0.04, 0.04), r(-0.04, 0.04)));
    // couronne irrégulière : 6 à 10 petits bouquets étagés dans le tiers haut, écartés du fût comme des branches
    const n = 6 + Math.floor(h() * 5);
    for (let k = 0; k < n; k++) {
      const t = k / (n - 1), yy = y + H * (0.6 + t * 0.38) + r(-0.6, 0.6), a = r(0, Math.PI * 2);
      const ecart = s * (2.2 - t * 1.6) * r(0.4, 1.1), rr = s * (1.5 - t * 0.6) * r(0.75, 1.15);
      touffes.push(mat4(x + Math.cos(a) * ecart, yy, z + Math.sin(a) * ecart, r(0, 6), [rr * r(1, 1.4), rr * 0.8, rr]));
    }
  };
  const loinMaison = (x, z) => !(x > -40 && x < 44 && z > -40 && z < 24) && !(z < -28 && Math.abs(x - allee(z)) < 9);
  let n = 0;
  for (let essai = 0; essai < 9000 && n < 520; essai++) {
    const x = r(-300, 300), z = r(-330, 20);
    if (z > bordFalaise(x) - 3 || !loinMaison(x, z)) continue;
    if (fbm(x * 0.02, z * 0.02) < 0.47) continue;    // bosquets, clairières
    pin(x, z, r(0.75, 1.2)); n++;
  }
  // quelques pins isolés qui cadrent la maison
  for (const [x, z, s] of [[-46, -6, 1.15], [-52, 8, 0.95], [50, -10, 1.1], [56, 4, 0.9], [-30, -48, 1.0], [26, -50, 1.05], [-58, -30, 1.2]]) pin(x, z, s);
  const ecorce = new THREE.MeshStandardMaterial({ color: 0x6e4630, roughness: 0.95 });
  G.add(copies(tronc, ecorce, troncs, true));
  G.add(copies(touffe, feuillage(0x1e2b22), touffes, true));

  // érable du Japon rouge au milieu de la cour : la seule tache de couleur, éclairée par en dessous
  {
    const bois = [], feu = [];
    const x0 = 5.2, z0 = -24.5;
    for (let k = 0; k < 5; k++) {
      const a = k * 1.26 + 0.3;
      bois.push(mat4(x0 + Math.cos(a) * 0.15, 0, z0 + Math.sin(a) * 0.15, 0, [0.07, 3.2, 0.07], Math.sin(a) * 0.35, -Math.cos(a) * 0.35));
    }
    for (let k = 0; k < 16; k++) {
      const a = h() * 6.28, d = r(0.4, 2.4), yy = r(2.3, 4.2);
      feu.push(mat4(x0 + Math.cos(a) * d, yy, z0 + Math.sin(a) * d, r(0, 6), r(0.7, 1.25)));
    }
    G.add(copies(tronc, ecorce, bois, true));
    G.add(copies(touffe, feuillage(0x8e2a18), feu, true));
    const spot = new THREE.SpotLight(0xffb070, 30, 9, 0.7, 0.6, 1.5);
    spot.position.set(x0 + 1.5, 0.2, z0 + 1.5); spot.target.position.set(x0, 3.2, z0);
    G.add(spot, spot.target);
  }

  // ---------- brume dans la vallée, mer de nuages sous la falaise ----------
  const brumes = [brume(700, 420, 0x7f8c99, 0.28, 0.012), brume(600, 380, 0x6d7885, 0.2, 0.018), brume(240, 90, 0x8a97a8, 0.2, 0.02)];
  brumes[0].position.set(0, -10.2, 240); brumes[1].position.set(40, -7.8, 300); brumes[2].position.set(0, -11.2, 70);
  brumes.forEach((b) => { b.userData.f = b.material.uniforms.uF.value; G.add(b); });

  // ---------- hameau lointain : quelques fenêtres chaudes dans la vallée ----------
  {
    const pos = [];
    for (let k = 0; k < 70; k++) {
      const cx = [-260, 180, 420, -520][k % 4], cz = [520, 640, 900, 820][k % 4];
      const x = cx + r(-40, 40), z = cz + r(-30, 30);
      pos.push(x, -12.5 + (fbm(x * 0.004, z * 0.004) - 0.4) * 40 * lisse(60, 500, z) + lisse(500, 1400, z) * 60 + 2, z);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    const pts = new THREE.Points(g, new THREE.PointsMaterial({ color: new THREE.Color(0xffb46a).multiplyScalar(2.5), size: 2.2, sizeAttenuation: false, toneMapped: false, fog: false }));
    pts.name = 'hameau'; G.add(pts);
  }

  // ---------- puys à l'horizon : cônes à cratère, découpés sur le ciel ----------
  const puyMat = new THREE.MeshBasicMaterial({ color: 0x141a22, fog: false });
  {
    const profil = (H, Rb, Rc) => [new THREE.Vector2(Rb, 0), new THREE.Vector2(Rb * 0.6, H * 0.45), new THREE.Vector2(Rc * 1.25, H * 0.94), new THREE.Vector2(Rc, H), new THREE.Vector2(Rc * 0.7, H * 0.9), new THREE.Vector2(0, H * 0.86)];
    const puys = [[-900, 1500, 180, 620], [-520, 1700, 240, 700], [-120, 1650, 300, 820], [260, 1750, 220, 640], [640, 1580, 260, 760], [1050, 1700, 170, 560], [-1300, 1800, 150, 600]];
    for (const [x, z, H, Rb] of puys) {
      const m = new THREE.Mesh(new THREE.LatheGeometry(profil(H, Rb, H * 0.55), 28), puyMat);
      m.position.set(x, -20, z); G.add(m);
    }
  }

  return { groupe: G, brumes, puyMat, vent };
}
