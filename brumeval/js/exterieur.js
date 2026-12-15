// Le domaine vu du dehors : grille, allée, cour, façade complète, toits, tours, jardin à la française, lac.
// Repère : la porte d'entrée est en (0, 0.9, 2.5), la façade regarde +Z, l'allée file vers +Z jusqu'à la grille (z = 140).
import * as THREE from 'three';
import {
  graine, hasard, entre, pbr, M, lumiere, animes, flamme, brume, particules, corniche, PROFIL_CORNICHE, PROFIL_BANDEAU,
  colonne, balustre, urne, copies, mat4, bloc, cube, tronc, uvMonde, mergeGeometries, blasonCanvas, texCanvas, temps, pose,
} from './lib.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------- vitres peintes : rideaux, lampe, croisillons ----------
function vitre(type) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 384;
  const x = c.getContext('2d');
  if (type === 'sombre') {
    const g = x.createLinearGradient(0, 0, 256, 384);
    g.addColorStop(0, '#1c2433'); g.addColorStop(0.45, '#0c1018'); g.addColorStop(0.55, '#2a3446'); g.addColorStop(1, '#080a0f');
    x.fillStyle = g; x.fillRect(0, 0, 256, 384);
  } else {
    const teintes = { rouge: ['#ffcf8a', '#e08a3c', '#5e1a12'], olive: ['#ffd99a', '#d99545', '#36381c'], lampe: ['#fff0c8', '#f0a44c', '#4a2a14'] }[type];
    const g = x.createRadialGradient(128, 230, 10, 128, 210, 260);
    g.addColorStop(0, teintes[0]); g.addColorStop(1, teintes[1]);
    x.fillStyle = g; x.fillRect(0, 0, 256, 384);
    if (type === 'lampe') { // abat-jour et pièce au fond
      x.fillStyle = 'rgba(80,40,10,.55)'; x.fillRect(0, 300, 256, 84);
      x.fillStyle = '#ffe7b0'; x.beginPath(); x.moveTo(96, 220); x.lineTo(160, 220); x.lineTo(146, 186); x.lineTo(110, 186); x.fill();
      x.fillStyle = 'rgba(60,30,10,.8)'; x.fillRect(124, 220, 8, 60);
    }
    // rideaux à plis
    for (const cote of [0, 1]) {
      const w = type === 'lampe' ? 46 : 70;
      for (let i = 0; i < 7; i++) {
        const px = cote ? 256 - w + (i * w) / 7 : (i * w) / 7;
        const gg = x.createLinearGradient(px, 0, px + w / 7, 0);
        gg.addColorStop(0, teintes[2]); gg.addColorStop(0.5, 'rgba(0,0,0,.25)'); gg.addColorStop(1, teintes[2]);
        x.fillStyle = gg; x.fillRect(px, 0, w / 7 + 1, 384);
      }
    }
    x.fillStyle = teintes[2]; x.fillRect(0, 0, 256, 26); // cantonnière
  }
  // croisillons : 2 colonnes x 4 rangs
  x.fillStyle = type === 'sombre' ? '#0a0a0c' : '#241408';
  for (let i = 0; i <= 2; i++) x.fillRect(i * 124, 0, 8, 384);
  for (let j = 0; j <= 4; j++) x.fillRect(0, j * 94, 256, 8);
  return texCanvas(c);
}

// ---------- encadrement de fenêtre (pierre de taille) ----------
function cadreFenetre(w, h, fronton) {
  const g = [];
  const j = 0.2;
  g.push(new THREE.BoxGeometry(j, h + 0.1, 0.26).translate(-w / 2 - j / 2, h / 2, 0.08));
  g.push(new THREE.BoxGeometry(j, h + 0.1, 0.26).translate(w / 2 + j / 2, h / 2, 0.08));
  g.push(new THREE.BoxGeometry(w + j * 2 + 0.16, 0.34, 0.3).translate(0, h + 0.2, 0.1));
  g.push(new THREE.BoxGeometry(0.3, 0.46, 0.36).translate(0, h + 0.18, 0.13)); // clé
  g.push(new THREE.BoxGeometry(w + j * 2 + 0.3, 0.12, 0.42).translate(0, -0.06, 0.16)); // appui
  g.push(new THREE.BoxGeometry(0.22, 0.2, 0.3).translate(-w / 2 + 0.05, -0.2, 0.1));
  g.push(new THREE.BoxGeometry(0.22, 0.2, 0.3).translate(w / 2 - 0.05, -0.2, 0.1));
  g.push(new THREE.BoxGeometry(w + 0.05, 0.05, 0.05).translate(0, h * 0.62, 0.05)); // traverse
  if (fronton) {
    const s = new THREE.Shape();
    const L = w / 2 + j + 0.2;
    s.moveTo(-L, 0); s.lineTo(L, 0); s.lineTo(0, 0.62); s.lineTo(-L, 0);
    g.push(new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 1 }).translate(0, h + 0.38, 0));
  }
  // réduire tous les attributs à position + normal + uv pour fusionner
  const net = g.map(x => { const y = x.index ? x.toNonIndexed() : x; for (const k of Object.keys(y.attributes)) if (!['position', 'normal', 'uv'].includes(k)) y.deleteAttribute(k); return y; });
  return uvMonde(mergeGeometries(net), 1.2);
}

// ---------- arbre nu (fin novembre, comme chez Grimshaw) ----------
function arbre(seed, profondeur = 5, tronc0 = 4.6) {
  const r = graine(seed);
  const geos = [];
  const haut = V(0, 1, 0);
  const q = new THREE.Quaternion();
  function branche(base, dir, len, rad, d) {
    const g = new THREE.CylinderGeometry(rad * 0.62, rad, len, d > 2 ? 6 : 4, 1, false);
    g.translate(0, len / 2, 0);
    q.setFromUnitVectors(haut, dir);
    g.applyQuaternion(q);
    g.translate(base.x, base.y, base.z);
    geos.push(g);
    if (d === 0) return;
    const fin = base.clone().addScaledVector(dir, len);
    const n = d >= 4 ? 2 + (r() < 0.6 ? 1 : 0) : 2 + (r() < 0.5 ? 1 : 0);
    for (let i = 0; i < n; i++) {
      const axe = V(r() - 0.5, 0, r() - 0.5).normalize();
      const angle = 0.35 + r() * 0.55;
      const nd = dir.clone().applyAxisAngle(axe, angle);
      nd.y += 0.18; nd.normalize();
      const depart = i === 0 ? fin : base.clone().addScaledVector(dir, len * (0.55 + r() * 0.4));
      branche(depart, nd, len * (0.68 + r() * 0.16), rad * 0.62, d - 1);
    }
  }
  branche(V(0, -0.3, 0), V((r() - 0.5) * 0.12, 1, (r() - 0.5) * 0.12).normalize(), tronc0, 0.42, profondeur);
  for (const x of geos) for (const k of Object.keys(x.attributes)) if (!['position', 'normal', 'uv'].includes(k)) x.deleteAttribute(k);
  return mergeGeometries(geos.map(g => g.index ? g.toNonIndexed() : g));
}

export function construireExterieur(scene, renderer) {
  const G = new THREE.Group();
  G.name = 'exterieur';
  scene.add(G);

  // ---------- matières ----------
  const pierre = pbr('medieval_blocks_02', { color: 0xbdb3a0, normal: 1.2 });
  const pierreTaille = pbr('plastered_stone_wall', { color: 0xd2c8b2, normal: 0.8 });
  const soubassement = pbr('medieval_blocks_02', { color: 0x8f8778, normal: 1.6 });
  const ardoise = pbr('roof_slates_02', { color: 0x8a90a0, normal: 1.3 });
  const gravier = pbr('leaf_scattered_gravel', { color: 0x9a9284, normal: 1 });
  const herbe = pbr('grass_ground', { color: 0x5d6a4c, normal: 1.2 });
  const buis = pbr('grass_ground', { color: 0x30452a, normal: 2.2 });
  const boisPorte = pbr('dark_wood', { color: 0x6b4a32, normal: 1 });
  const ecorce = new THREE.MeshStandardMaterial({ color: 0x2a2622, roughness: 0.95 });
  const plomb = new THREE.MeshStandardMaterial({ color: 0x3a3d42, metalness: 0.6, roughness: 0.5 });
  for (const m of [pierre, pierreTaille, soubassement, ardoise, gravier, herbe, buis, boisPorte]) {
    for (const k of ['map', 'normalMap', 'roughnessMap', 'aoMap']) m[k].repeat.set(1, 1);
  }

  // ---------- sol ----------
  const sol = new THREE.Mesh(uvMonde(new THREE.PlaneGeometry(900, 900, 1, 1).rotateX(-Math.PI / 2), 5), herbe);
  sol.receiveShadow = true;
  G.add(sol);
  const allee = new THREE.Mesh(uvMonde(new THREE.PlaneGeometry(9, 118).rotateX(-Math.PI / 2).translate(0, 0.02, 84), 3), gravier);
  allee.receiveShadow = true;
  G.add(allee);
  const cour = new THREE.Mesh(uvMonde(new THREE.CircleGeometry(16, 64).rotateX(-Math.PI / 2).translate(0, 0.025, 18), 3), gravier);
  cour.receiveShadow = true;
  G.add(cour);
  const parvis = new THREE.Mesh(uvMonde(new THREE.PlaneGeometry(46, 6).rotateX(-Math.PI / 2).translate(0, 0.022, 3.6), 3), gravier);
  G.add(parvis);

  // ---------- corps de logis ----------
  bloc(40, 12.6, 16, pierre, 0, 6.3, -8, 2.4, G);
  bloc(40.4, 0.9, 16.4, soubassement, 0, 0.45, -8, 1.6, G);
  // bandeaux et corniche (façade avant et arrière)
  const gBandeau = corniche(40, PROFIL_BANDEAU), gCorniche = corniche(40.6, PROFIL_CORNICHE);
  for (const [y, g] of [[4.6, gBandeau], [9.0, gBandeau], [12.2, gCorniche]]) {
    const a = new THREE.Mesh(uvMonde(g.clone(), 1.2), pierreTaille); a.position.set(0, y, 0); G.add(a);
    const b = new THREE.Mesh(uvMonde(g.clone(), 1.2), pierreTaille); b.position.set(0, y, -16); b.rotation.y = Math.PI; G.add(b);
  }
  for (const s of [-1, 1]) {
    const c = new THREE.Mesh(uvMonde(corniche(16.6, PROFIL_CORNICHE), 1.2), pierreTaille);
    c.position.set(20 * s, 12.2, -8); c.rotation.y = s * Math.PI / 2; G.add(c);
  }

  // ---------- toit à la Mansart ----------
  const brisis = new THREE.Mesh(tronc(20.4, 8.4, 18.9, 6.9, 4.0, 1.4), ardoise);
  brisis.position.set(0, 12.6, -8); brisis.castShadow = brisis.receiveShadow = true; G.add(brisis);
  const terrasson = new THREE.Mesh(tronc(18.9, 6.9, 16.4, 4.4, 1.6, 1.4, true), ardoise);
  terrasson.position.set(0, 16.6, -8); terrasson.castShadow = true; G.add(terrasson);
  // ligne de bris en plomb et crête de fer forgé
  const brisPlomb = new THREE.Mesh(tronc(19.0, 7.0, 18.9, 6.9, 0.14, 1, false), plomb); brisPlomb.position.set(0, 16.55, -8); G.add(brisPlomb);
  const crete = [];
  for (let x = -16.2; x <= 16.2; x += 0.45) { crete.push(mat4(x, 18.4, -3.6), mat4(x, 18.4, -12.4)); }
  for (let z = -12; z <= -4; z += 0.45) { crete.push(mat4(-16.4, 18.4, z), mat4(16.4, 18.4, z)); }
  const gPique = mergeGeometries([new THREE.CylinderGeometry(0.018, 0.018, 0.5, 5).translate(0, 0, 0), new THREE.ConeGeometry(0.05, 0.16, 5).translate(0, 0.32, 0), new THREE.SphereGeometry(0.04, 6, 4).translate(0, 0.08, 0)].map(g => g.toNonIndexed()));
  G.add(copies(gPique, M.fer, crete));
  G.add(bloc(32.8, 0.06, 0.06, M.fer, 0, 18.3, -3.6), bloc(32.8, 0.06, 0.06, M.fer, 0, 18.3, -12.4));

  // ---------- lucarnes ----------
  const gLucarne = (() => {
    const s = new THREE.Shape(); s.moveTo(-0.95, 0); s.lineTo(0.95, 0); s.lineTo(0, 1.0); s.lineTo(-0.95, 0);
    const pignon = new THREE.ExtrudeGeometry(s, { depth: 2.2, bevelEnabled: false }).translate(0, 2.3, -2.0);
    const corps = new THREE.BoxGeometry(1.7, 2.3, 2.0).translate(0, 1.15, -1.0);
    return uvMonde(mergeGeometries([corps.toNonIndexed(), pignon.toNonIndexed()].map(g => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal'].includes(k)) g.deleteAttribute(k); return g; })), 1.2);
  })();
  const lucarnesM = [];
  for (const x of [-14.6, -11.4, -8.2, 8.2, 11.4, 14.6]) lucarnesM.push(mat4(x, 13.0, 0.2, 0));
  for (const x of [-16.6, -12.6, -8.6, 8.6, 12.6, 16.6]) lucarnesM.push(mat4(x, 13.0, -16.2, Math.PI));
  for (const z of [-5, -11]) { lucarnesM.push(mat4(-20.2, 13.0, z, -Math.PI / 2), mat4(20.2, 13.0, z, Math.PI / 2)); }
  G.add(copies(gLucarne, pierreTaille, lucarnesM, true));
  const toitLucarne = (() => {
    const g1 = new THREE.PlaneGeometry(1.45, 2.4).rotateX(-Math.PI / 2).rotateZ(0.81).translate(-0.475, 2.8, -0.95);
    const g2 = new THREE.PlaneGeometry(1.45, 2.4).rotateX(-Math.PI / 2).rotateZ(-0.81).translate(0.475, 2.8, -0.95);
    return mergeGeometries([g1, g2]);
  })();
  const ardoiseDouble = ardoise.clone(); ardoiseDouble.side = THREE.DoubleSide;
  G.add(copies(toitLucarne, ardoiseDouble, lucarnesM, true));

  // ---------- pavillon central, fronton, portique ----------
  bloc(12, 12.6, 2.6, pierre, 0, 6.3, 1.2, 2.4, G);
  const quoins = [];
  for (let y = 0.9, i = 0; y < 12.2; y += 0.55, i++) {
    for (const s of [-1, 1]) quoins.push(mat4(s * (6 - (i % 2 ? 0.25 : 0.4)), y + 0.26, 2.55, 0, [i % 2 ? 0.5 : 0.8, 0.5, 0.12]));
  }
  for (const xx of [-20, 20]) for (let y = 0.9, i = 0; y < 12.2; y += 0.55, i++) quoins.push(mat4(xx, y + 0.26, -15.9, 0, [i % 2 ? 0.6 : 1.0, 0.5, 0.3]));
  G.add(copies(new THREE.BoxGeometry(1, 1, 1), pierreTaille, quoins));
  const pc = new THREE.Mesh(uvMonde(corniche(12.8, PROFIL_CORNICHE), 1.2), pierreTaille); pc.position.set(0, 12.2, 2.5); G.add(pc);
  // fronton triangulaire + tympan au blason
  const triangle = (L, H) => { const s = new THREE.Shape(); s.moveTo(-L, 0); s.lineTo(L, 0); s.lineTo(0, H); s.lineTo(-L, 0); return s; };
  const cadreFr = triangle(6.6, 3.6); { const h = new THREE.Path(); h.moveTo(-5.4, 0.42); h.lineTo(0, 3.0); h.lineTo(5.4, 0.42); h.lineTo(-5.4, 0.42); cadreFr.holes.push(h); }
  const fr = new THREE.Mesh(uvMonde(new THREE.ExtrudeGeometry(cadreFr, { depth: 0.5, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.1, bevelSegments: 2 }), 1.2), pierreTaille);
  fr.position.set(0, 12.62, 2.35); fr.castShadow = true; G.add(fr);
  const tympan = new THREE.Mesh(uvMonde(new THREE.ExtrudeGeometry(triangle(5.6, 2.9), { depth: 0.3, bevelEnabled: false }), 1.6), pierre);
  tympan.position.set(0, 12.62, 2.3); G.add(tympan);
  const toitFr = new THREE.Mesh(uvMonde(new THREE.ExtrudeGeometry(triangle(6.4, 3.4), { depth: 4.2, bevelEnabled: false }), 1.4), ardoise);
  toitFr.position.set(0, 12.62, -1.9); G.add(toitFr);
  const blasonTex = texCanvas(blasonCanvas(512, '#e2b86a'));
  const blasonMat = new THREE.MeshStandardMaterial({ map: blasonTex, transparent: true, alphaTest: 0.4, metalness: 0.9, roughness: 0.3, color: 0xffffff });
  const blasonFr = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), blasonMat); blasonFr.position.set(0, 14.1, 2.64); G.add(blasonFr);
  // statues d'acrotère (urnes)
  const gUrne = urne(1.1, 0.42);
  G.add(copies(gUrne, pierreTaille, [mat4(-6.6, 12.75, 2.6), mat4(6.6, 12.75, 2.6), mat4(0, 16.25, 2.6, 0, 1.15)], true));

  // portique : perron, marches, colonnes, entablement, balcon
  bloc(12.4, 0.9, 5.0, soubassement, 0, 0.45, 5.0, 1.6, G);
  for (let i = 0; i < 5; i++) bloc(12.8 + i * 0.4, 0.18, 0.4, pierreTaille, 0, 0.9 - (i + 1) * 0.18 + 0.09, 7.7 + i * 0.4, 1.2, G);
  const gCol = colonne(5.2, 0.33);
  const cols = [-4.6, -1.6, 1.6, 4.6].map(x => mat4(x, 0.9, 6.6));
  G.add(copies(gCol, pierreTaille, cols, true));
  G.add(copies(new THREE.BoxGeometry(1.05, 0.26, 1.05), pierreTaille, [-4.6, -1.6, 1.6, 4.6].map(x => mat4(x, 1.03, 6.6))));
  bloc(11.8, 0.9, 4.7, pierreTaille, 0, 6.55, 4.75, 1.2, G);
  const ec = new THREE.Mesh(uvMonde(corniche(12.2, PROFIL_BANDEAU), 1.2), pierreTaille); ec.position.set(0, 6.95, 7.1); G.add(ec);
  const gBal = balustre(0.78, 0.11);
  const bals = [];
  for (let x = -5.5; x <= 5.5; x += 0.3) bals.push(mat4(x, 7.15, 6.9));
  for (let z = 3.0; z <= 6.7; z += 0.3) { bals.push(mat4(-5.65, 7.15, z), mat4(5.65, 7.15, z)); }
  G.add(copies(gBal, pierreTaille, bals, true));
  bloc(11.8, 0.14, 0.32, pierreTaille, 0, 8.0, 6.9, 1.2, G);
  bloc(0.32, 0.14, 4.0, pierreTaille, -5.65, 8.0, 4.9, 1.2, G);
  bloc(0.32, 0.14, 4.0, pierreTaille, 5.65, 8.0, 4.9, 1.2, G);
  bloc(11.8, 0.2, 4.6, pierreTaille, 0, 7.07, 4.75, 1.2, G);

  // ---------- porte d'entrée, imposte, blason doré ----------
  const porte = new THREE.Group(); porte.position.set(0, 0.9, 2.52); G.add(porte);
  bloc(0.32, 3.9, 0.3, pierreTaille, -1.32, 1.95, 0.1, 1.2, porte);
  bloc(0.32, 3.9, 0.3, pierreTaille, 1.32, 1.95, 0.1, 1.2, porte);
  const arc = new THREE.Mesh(new THREE.TorusGeometry(1.26, 0.16, 8, 32, Math.PI), pierreTaille); arc.position.set(0, 3.5, 0.12); porte.add(arc);
  const imposte = new THREE.Mesh(new THREE.CircleGeometry(1.1, 32, 0, Math.PI), lumiere(0xffb35a, 1.7)); imposte.position.set(0, 3.5, 0.02); porte.add(imposte);
  for (let i = 1; i < 6; i++) { const b = bloc(0.035, 1.1, 0.04, M.fer, 0, 0, 0.05, porte); b.geometry.translate(0, 0.55, 0); b.position.set(0, 3.5, 0.06); b.rotation.z = -Math.PI / 2 + (i * Math.PI) / 6; }
  const medaillon = new THREE.Mesh(new THREE.CircleGeometry(0.34, 32), M.or); medaillon.position.set(0, 3.62, 0.09); porte.add(medaillon);
  const blasonPorte = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), new THREE.MeshStandardMaterial({ map: blasonTex, transparent: true, alphaTest: 0.4, metalness: 1, roughness: 0.25, color: 0x2a1d0c }));
  blasonPorte.position.set(0, 3.62, 0.1); porte.add(blasonPorte);
  const lueurInterieure = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 3.5), lumiere(0xffa04a, 1.6)); lueurInterieure.position.set(0, 1.75, 0.01); porte.add(lueurInterieure);
  const battants = [];
  for (const s of [-1, 1]) {
    const pivot = new THREE.Group(); pivot.position.set(1.1 * s, 0, 0); porte.add(pivot);
    const b = bloc(1.1, 3.5, 0.12, boisPorte, -0.55 * s, 1.75, 0.09, 1, pivot);
    for (const [py, ph] of [[0.75, 1.0], [2.35, 1.5]]) bloc(0.78, ph, 0.05, boisPorte, -0.55 * s, py, 0.165, 1, pivot);
    const poignee = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.016, 6, 16), M.laiton); poignee.position.set(-0.95 * s, 1.75, 0.2); pivot.add(poignee);
    battants.push({ pivot, s });
    void b;
  }

  // ---------- fenêtres : encadrements en copies, vitres peintes ----------
  const types = ['rouge', 'olive', 'lampe', 'sombre'];
  const matsVitre = {
    rouge: new THREE.MeshBasicMaterial({ map: vitre('rouge'), toneMapped: false }),
    olive: new THREE.MeshBasicMaterial({ map: vitre('olive'), toneMapped: false }),
    lampe: new THREE.MeshBasicMaterial({ map: vitre('lampe'), toneMapped: false }),
    sombre: new THREE.MeshStandardMaterial({ map: vitre('sombre'), metalness: 0.6, roughness: 0.15 }),
  };
  for (const t of ['rouge', 'olive', 'lampe']) matsVitre[t].color.setScalar(1.7);
  const parTaille = {}; // cle "w|h|f" -> {cadres:[], vitres:{type:[]}}
  const fen = (x, y, z, ry, w, h, fronton = false, type) => {
    const cle = `${w}|${h}|${fronton ? 1 : 0}`;
    parTaille[cle] ||= { w, h, fronton, cadres: [], vitres: { rouge: [], olive: [], lampe: [], sombre: [] } };
    parTaille[cle].cadres.push(mat4(x, y, z, ry));
    const t = type || (hasard() < 0.42 ? 'sombre' : types[Math.floor(hasard() * 3)]);
    const off = V(0, h / 2, 0.035).applyAxisAngle(V(0, 1, 0), ry);
    parTaille[cle].vitres[t].push(mat4(x + off.x, y + off.y, z + off.z, ry, [w, h, 1]));
  };
  const xsFacade = [-14.6, -11.4, -8.2, 8.2, 11.4, 14.6];
  for (const x of xsFacade) {
    fen(x, 1.25, 0, 0, 1.5, 2.9);
    fen(x, 5.25, 0, 0, 1.5, 2.6, true);
    fen(x, 9.6, 0, 0, 1.4, 1.8);
  }
  for (const x of [-17.4, -14.2, -11, -7.8, 7.8, 11, 14.2, 17.4]) {
    fen(x, 1.25, -16, Math.PI, 1.5, 2.9);
    fen(x, 5.25, -16, Math.PI, 1.5, 2.6, true);
    fen(x, 9.6, -16, Math.PI, 1.4, 1.8);
  }
  for (const x of [-3.6, 0, 3.6]) {
    fen(x, 7.6, 2.5, 0, 1.4, 2.6, x === 0, x === 0 ? 'lampe' : undefined);
    fen(x, 9.9, 2.5, 0, 1.3, 1.6);
    fen(x, 1.25, -16, Math.PI, 1.5, 2.9, false, 'lampe');
    fen(x, 5.25, -16, Math.PI, 1.5, 2.6, true);
    fen(x, 9.6, -16, Math.PI, 1.4, 1.8);
  }
  for (const x of [-3.6, 3.6]) fen(x, 1.25, 2.5, 0, 1.2, 2.7, false, 'rouge');
  for (const s of [-1, 1]) for (const z of [-6, -11]) {
    fen(20 * s, 1.25, z, s * Math.PI / 2, 1.5, 2.9);
    fen(20 * s, 5.25, z, s * Math.PI / 2, 1.5, 2.6, true);
    fen(20 * s, 9.6, z, s * Math.PI / 2, 1.4, 1.8);
  }
  for (const m of lucarnesM) {
    const p = V(), q = new THREE.Quaternion(), sc = V(); m.decompose(p, q, sc);
    const ry = new THREE.Euler().setFromQuaternion(q).y;
    const off = V(0, 0.3, 0.02).applyAxisAngle(V(0, 1, 0), ry);
    fen(p.x + off.x, p.y + off.y, p.z + off.z, ry, 0.9, 1.4);
  }

  // ---------- tours d'angle ----------
  const tours = [V(-20.5, 0, -0.5), V(20.5, 0, -0.5)];
  for (const [i, c] of tours.entries()) {
    const corps = new THREE.Mesh(uvMonde(new THREE.CylinderGeometry(4.2, 4.3, 15.6, 48), 2.4), pierre);
    corps.position.set(c.x, 7.8, c.z); corps.castShadow = corps.receiveShadow = true; G.add(corps);
    const pied = new THREE.Mesh(uvMonde(new THREE.CylinderGeometry(4.45, 4.5, 0.9, 48), 1.6), soubassement); pied.position.set(c.x, 0.45, c.z); G.add(pied);
    for (const y of [4.6, 9.0]) { const b = new THREE.Mesh(new THREE.TorusGeometry(4.28, 0.1, 6, 64), pierreTaille); b.rotation.x = Math.PI / 2; b.position.set(c.x, y, c.z); G.add(b); }
    const cor = new THREE.Mesh(new THREE.CylinderGeometry(4.75, 4.3, 0.6, 48), pierreTaille); cor.position.set(c.x, 15.8, c.z); G.add(cor);
    // mâchicoulis : consoles sous la corniche
    const cons = [];
    for (let a = 0; a < 48; a++) { const t = (a / 48) * Math.PI * 2; cons.push(mat4(c.x + Math.sin(t) * 4.35, 15.25, c.z + Math.cos(t) * 4.35, t, [0.22, 0.55, 0.36])); }
    G.add(copies(new THREE.BoxGeometry(1, 1, 1), pierreTaille, cons));
    if (i === 0) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(4.9, 10.5, 48, 6), ardoise);
      cone.material = ardoise.clone();
      for (const k of ['map', 'normalMap', 'roughnessMap', 'aoMap']) { cone.material[k] = cone.material[k].clone(); cone.material[k].repeat.set(14, 5); }
      cone.position.set(c.x, 21.35, c.z); cone.castShadow = true; G.add(cone);
      const epi = new THREE.Mesh(mergeGeometries([new THREE.CylinderGeometry(0.05, 0.08, 2.4, 6).translate(0, 1.2, 0), new THREE.SphereGeometry(0.2, 12, 8).translate(0, 0.6, 0), new THREE.SphereGeometry(0.12, 12, 8).translate(0, 1.4, 0)].map(g => g.toNonIndexed())), M.or);
      epi.position.set(c.x, 26.5, c.z); G.add(epi);
      // girouette : un hibou découpé qui tourne au vent
      const girouette = new THREE.Group(); girouette.position.set(c.x, 28.6, c.z); G.add(girouette);
      const fleche = bloc(1.6, 0.04, 0.04, M.fer, 0, 0, 0, girouette);
      const plume = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.5, 3).rotateZ(Math.PI / 2), M.fer); plume.position.x = 0.9; girouette.add(plume);
      const queue = cube(0.34, 0.34, 0.02, M.fer, -0.8, 0, 0, girouette); queue.rotation.z = Math.PI / 4;
      animes.push((t) => { girouette.rotation.y = Math.sin(t * 0.13) * 0.8 + Math.sin(t * 0.71) * 0.12; });
      void fleche;
    } else {
      // observatoire : coupole de cuivre vert-de-gris avec sa fente et la lunette qui dépasse
      const tambour = new THREE.Mesh(uvMonde(new THREE.CylinderGeometry(4.0, 4.0, 1.4, 48), 1.4), pierreTaille); tambour.position.set(c.x, 16.8, c.z); G.add(tambour);
      const coupole = new THREE.Mesh(new THREE.SphereGeometry(4.05, 48, 24, -Math.PI / 2 + 0.28, Math.PI * 2 - 0.56, 0, Math.PI / 2), M.cuivreVert);
      coupole.material = M.cuivreVert.clone(); coupole.material.side = THREE.DoubleSide;
      coupole.position.set(c.x, 17.5, c.z); coupole.castShadow = true; G.add(coupole);
      const cotes = [];
      for (let a = 0; a < 16; a++) cotes.push(a);
      for (const a of cotes) { const ang = (a / 16) * Math.PI * 2; if (Math.abs(ang - Math.PI / 2) < 0.4) continue; const r = new THREE.Mesh(new THREE.TorusGeometry(4.08, 0.05, 4, 32, Math.PI / 2), M.laiton); r.rotation.y = ang; r.position.set(c.x, 17.5, c.z); G.add(r); }
      const lunette = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 6.5, 24), M.laiton); lunette.position.set(c.x, 20.6, c.z - 2.0); lunette.rotation.x = -0.75; G.add(lunette);
    }
    // fenêtres de tour
    const angles = i === 0 ? [0, -0.8, -1.6, -2.4, Math.PI] : [0, 0.8, 1.6, 2.4, Math.PI];
    for (const a of angles) for (const [y, h] of [[1.25, 2.6], [5.25, 2.4], [9.6, 1.8]]) {
      if (a === Math.PI && y < 5) continue;
      fen(c.x + Math.sin(a) * 4.22, y, c.z + Math.cos(a) * 4.22, a, 1.0, h);
    }
  }

  // ---------- cheminées et fumées ----------
  const chem = [[-14.5, -4.6], [-14.5, -11.4], [14.5, -4.6], [14.5, -11.4], [-5, -8], [5, -8]];
  const pots = [];
  for (const [x, z] of chem) {
    bloc(1.7, 5.4, 1.1, pierre, x, 18.6, z, 1.6, G);
    bloc(2.0, 0.3, 1.4, pierreTaille, x, 21.4, z, 1.2, G);
    for (let k = -1; k <= 1; k++) pots.push(mat4(x + k * 0.5, 21.55, z));
  }
  G.add(copies(new THREE.CylinderGeometry(0.15, 0.2, 0.7, 10).translate(0, 0.35, 0), new THREE.MeshStandardMaterial({ color: 0x7a4a36, roughness: 0.9 }), pots, true));
  const fumees = [];
  for (const [x, z] of [chem[0], chem[3], chem[4]]) {
    const n = 60, pos = new Float32Array(n * 3), ph = new Float32Array(n);
    for (let i = 0; i < n; i++) { pos[i * 3] = x; pos[i * 3 + 1] = 22.2; pos[i * 3 + 2] = z; ph[i] = i / n; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aPh', new THREE.BufferAttribute(ph, 1));
    const mat = new THREE.ShaderMaterial({
      uniforms: { uTime: temps, uC: { value: new THREE.Color(0x8590a0) } },
      vertexShader: `attribute float aPh; uniform float uTime; varying float vA;
        void main(){ float t=fract(aPh+uTime*.035); vec3 p=position+vec3(t*t*9.+sin(aPh*40.+uTime*.6)*.5, t*10., sin(aPh*17.)*t*2.);
          vec4 mv=modelViewMatrix*vec4(p,1.); gl_PointSize=(60.+t*420.)/-mv.z*6.; vA=(1.-t)*smoothstep(0.,.08,t)*.16; gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `uniform vec3 uC; varying float vA; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(uC, smoothstep(.5,.0,d)*vA); }`,
      transparent: true, depthWrite: false,
    });
    const pts = new THREE.Points(g, mat); pts.frustumCulled = false; G.add(pts); fumees.push(mat);
  }

  // ---------- grille d'honneur, piliers, mur d'enceinte ----------
  const grille = new THREE.Group(); grille.position.set(0, 0, 140); G.add(grille);
  for (const s of [-1, 1]) {
    bloc(1.5, 4.4, 1.5, pierre, s * 4.25, 2.2, 0, 1.6, grille);
    bloc(1.8, 0.35, 1.8, pierreTaille, s * 4.25, 4.55, 0, 1.2, grille);
    bloc(1.7, 0.5, 1.7, soubassement, s * 4.25, 0.25, 0, 1.2, grille);
    // lanterne sur pilier
    const lan = new THREE.Group(); lan.position.set(s * 4.25, 4.72, 0); grille.add(lan);
    lan.add(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.22, 0.5, 8).translate(0, 0.25, 0), M.fer));
    lan.add(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.22, 0.75, 6, 1, true).translate(0, 0.88, 0), lumiere(0xffb35a, 1.4)));
    lan.add(new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.4, 6).translate(0, 1.45, 0), M.fer));
    lan.add(new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6).translate(0, 1.7, 0), M.or));
    const f = flamme(0.32, 2.6); f.position.set(0, 0.7, 0); lan.add(f);
    // mur d'enceinte et contreforts
    bloc(66, 2.4, 0.7, pierre, s * (4.9 + 33), 1.2, 0, 2.4, grille);
    bloc(66, 0.22, 0.95, pierreTaille, s * (4.9 + 33), 2.5, 0, 1.2, grille);
    for (let k = 1; k <= 6; k++) bloc(1.0, 2.9, 1.1, pierre, s * (4.9 + k * 10.5), 1.45, 0, 1.6, grille);
  }
  // vantaux de fer forgé : barreaux à piques, traverses, volutes
  const vantail = (s) => {
    const geos = [];
    const L = 3.45;
    for (let i = 0; i <= 22; i++) {
      const x = (i / 22) * L;
      const hb = 3.0 + Math.sin((i / 22) * Math.PI * 0.5) * 0.9;
      geos.push(new THREE.CylinderGeometry(0.022, 0.022, hb, 6).translate(x, hb / 2 + 0.1, 0));
      geos.push(new THREE.ConeGeometry(0.06, 0.24, 6).translate(x, hb + 0.22, 0));
      geos.push(new THREE.SphereGeometry(0.045, 6, 4).translate(x, hb - 0.08, 0));
    }
    for (const y of [0.35, 0.5, 2.55, 2.7]) geos.push(new THREE.BoxGeometry(L, 0.06, 0.07).translate(L / 2, y, 0));
    for (let i = 0; i < 6; i++) { // volutes en C entre les traverses basses
      const cx = 0.3 + i * 0.58;
      const pts = [];
      for (let k = 0; k <= 24; k++) { const a = (k / 24) * Math.PI * 1.7; const r = 0.08 + 0.12 * (k / 24); pts.push(V(cx + Math.cos(a) * r, 1.55 + Math.sin(a) * r * 2.2, 0)); }
      geos.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.016, 5, false));
    }
    const arcs = [];
    for (let k = 0; k <= 30; k++) { const t = k / 30; arcs.push(V(t * L, 2.7 + Math.sin(t * Math.PI * 0.5) * 0.9 - 0.1, 0)); }
    geos.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arcs), 30, 0.03, 6, false));
    geos.push(new THREE.BoxGeometry(0.09, 3.0, 0.09).translate(0, 1.6, 0));
    const g = mergeGeometries(geos.map(x => { const y = x.index ? x.toNonIndexed() : x; for (const k of Object.keys(y.attributes)) if (!['position', 'normal'].includes(k)) y.deleteAttribute(k); return y; }));
    const m = new THREE.Mesh(g, M.fer); m.castShadow = true;
    const piv = new THREE.Group(); piv.position.set(-3.5 * s, 0, 0); piv.add(m);
    m.scale.x = s; // le vantail droit est le miroir du gauche
    grille.add(piv);
    return piv;
  };
  const vantaux = [vantail(1), vantail(-1)];
  // couronnement (overthrow) avec le blason
  const arche = [];
  for (let k = 0; k <= 40; k++) { const t = k / 40; arche.push(V(-3.5 + t * 7, 4.4 + Math.sin(t * Math.PI) * 1.4, 0)); }
  const couronnement = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arche), 40, 0.045, 6, false), M.fer); grille.add(couronnement);
  const arche2 = arche.map(p => V(p.x, 4.4 + (p.y - 4.4) * 0.72, 0));
  grille.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arche2), 40, 0.03, 6, false), M.fer));
  const medGrille = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshStandardMaterial({ map: blasonTex, transparent: true, alphaTest: 0.4, metalness: 1, roughness: 0.3, side: THREE.DoubleSide })); medGrille.position.set(0, 5.15, 0); grille.add(medGrille);

  // ---------- allée : tilleuls nus, haies, réverbères ----------
  const varietes = [arbre(11), arbre(23), arbre(37), arbre(51, 4, 3.6)];
  const placement = [[], [], [], []];
  for (let z = 30; z <= 136; z += 8.6) for (const s of [-1, 1]) placement[Math.floor(hasard() * 3)].push(mat4(s * (8.6 + entre(-0.3, 0.3)), 0, z + entre(-0.4, 0.4), entre(0, 6.28), entre(0.95, 1.15)));
  for (let i = 0; i < 170; i++) { // bois autour du domaine
    const a = hasard() * Math.PI * 2, r = 70 + hasard() * 200;
    const x = Math.cos(a) * r, z = 20 + Math.sin(a) * r;
    if (Math.abs(x) < 26 && z > -40 && z < 150) continue;
    if (z < -90 && Math.abs(x) < 150) continue; // pas d'arbres sur le lac
    if (z < -14 && Math.abs(x) < 46) continue; // ni dans le jardin à la française
    placement[Math.floor(hasard() * 4)].push(mat4(x, 0, z, entre(0, 6.28), entre(1.0, 1.8)));
  }
  varietes.forEach((g, i) => G.add(copies(g, ecorce, placement[i], i < 3)));
  const haie = [];
  for (let z = 28; z <= 136; z += 1.2) for (const s of [-1, 1]) haie.push(mat4(s * 6.6, 0.45, z, entre(-0.05, 0.05), [0.9 + entre(0, 0.08), 0.95 + entre(0, 0.12), 1.25]));
  G.add(copies(new THREE.BoxGeometry(1, 1, 1, 2, 2, 2), buis, haie));
  // réverbères : fût tourné, lanterne vitrée, flamme ; six vraies lumières suivent la caméra
  const posLampes = [];
  for (let z = 130; z >= 36; z -= 15.6) for (const s of [-1, 1]) posLampes.push(V(s * 5.3, 0, z));
  for (const a of [0.6, 2.54, -0.6, -2.54]) posLampes.push(V(Math.sin(a) * 15.5, 0, 18 + Math.cos(a) * 15.5));
  const gFut = (() => { const p = []; const add = (x, y) => p.push(new THREE.Vector2(x, y)); add(0, 0); add(0.22, 0); add(0.22, 0.3); add(0.12, 0.45); add(0.08, 0.6); add(0.06, 3.2); add(0.1, 3.3); add(0.05, 3.4); add(0, 3.4); return new THREE.LatheGeometry(p, 10); })();
  G.add(copies(gFut, M.fer, posLampes.map(p => mat4(p.x, 0, p.z)), true));
  G.add(copies(new THREE.CylinderGeometry(0.26, 0.17, 0.6, 6, 1, true), lumiere(0xffb860, 1.5), posLampes.map(p => mat4(p.x, 3.72, p.z))));
  G.add(copies(new THREE.ConeGeometry(0.34, 0.34, 6), M.fer, posLampes.map(p => mat4(p.x, 4.18, p.z))));
  for (const p of posLampes) { const f = flamme(0.22, 2.2); f.position.set(p.x, 3.58, p.z); G.add(f); }
  const lampesVives = [];
  for (let i = 0; i < 6; i++) { const l = new THREE.PointLight(0xffa850, 0, 16, 1.6); G.add(l); lampesVives.push(l); }

  // ---------- cour : fontaine, urnes, ifs taillés ----------
  const fontaine = new THREE.Group(); fontaine.position.set(0, 0, 18); G.add(fontaine);
  const vasque = (() => { const p = []; const add = (x, y) => p.push(new THREE.Vector2(x, y)); add(4.4, 0); add(4.6, 0.05); add(4.6, 0.75); add(4.25, 0.8); add(4.2, 0.25); add(0, 0.25); return new THREE.LatheGeometry(p, 64); })();
  fontaine.add(new THREE.Mesh(vasque, pierreTaille));
  const eau = new THREE.Mesh(new THREE.CircleGeometry(4.2, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x0c1520, metalness: 1, roughness: 0.06 }));
  eau.position.y = 0.6; fontaine.add(eau);
  const pied = (() => { const p = []; const add = (x, y) => p.push(new THREE.Vector2(x, y)); add(0, 0); add(0.7, 0); add(0.7, 0.3); add(0.35, 0.5); add(0.28, 1.6); add(1.8, 1.75); add(1.9, 1.95); add(0.3, 2.0); add(0.2, 2.8); add(0.9, 2.95); add(0.95, 3.1); add(0.15, 3.15); add(0.1, 3.7); add(0, 3.8); return new THREE.LatheGeometry(p, 40); })();
  fontaine.add(new THREE.Mesh(pied, pierreTaille));
  const jets = (() => {
    const n = 900, pos = new Float32Array(n * 3), ph = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { ph[i * 2] = hasard(); ph[i * 2 + 1] = hasard(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aPh', new THREE.BufferAttribute(ph, 2));
    const m = new THREE.ShaderMaterial({
      uniforms: { uTime: temps },
      vertexShader: `attribute vec2 aPh; uniform float uTime; varying float vA;
        void main(){ float t=fract(aPh.x+uTime*.55); float a=aPh.y*6.2832; vec3 p;
          if(aPh.y<.5){ p=vec3(0.,3.8+t*1.6-t*t*2.2,0.); p.xz+=vec2(cos(a*13.),sin(a*13.))*t*.25; }
          else { float r=.95+t*.9; p=vec3(cos(a)*r, 3.05-t*t*2.4, sin(a)*r); }
          vec4 mv=modelViewMatrix*vec4(p,1.); gl_PointSize=36./-mv.z; vA=(1.-t)*.55; gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `varying float vA; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(vec3(.75,.85,1.)*smoothstep(.5,0.,d)*vA, smoothstep(.5,0.,d)*vA);}`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    const p = new THREE.Points(g, m); p.frustumCulled = false; return p;
  })();
  fontaine.add(jets);
  const socles = [];
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2 + Math.PI / 8; if (Math.cos(a) < -0.6) continue; socles.push([Math.sin(a) * 17.4, 18 + Math.cos(a) * 17.4]); }
  G.add(copies(new THREE.BoxGeometry(0.9, 1.3, 0.9).translate(0, 0.65, 0), pierreTaille, socles.map(([x, z]) => mat4(x, 0, z)), true));
  G.add(copies(gUrne, pierreTaille, socles.map(([x, z]) => mat4(x, 1.3, z, 0, 0.9)), true));
  const ifs = [[-7.6, 6.2], [7.6, 6.2], [-11, 4], [11, 4], [-22, 6], [22, 6]];
  G.add(copies(new THREE.ConeGeometry(0.9, 3.4, 18).translate(0, 1.7, 0), buis, ifs.map(([x, z]) => mat4(x, 0, z, 0, entre(0.9, 1.1))), true));
  G.add(copies(new THREE.SphereGeometry(0.75, 16, 12).translate(0, 0.62, 0), buis, ifs.map(([x, z]) => mat4(x, 0, z, 0, 0.9))));
  // lierre sur l'aile gauche
  const lierre = [];
  for (let i = 0; i < 2600; i++) {
    const y = Math.pow(hasard(), 1.4) * 9.5, x = -16.4 + hasard() * (7 - y * 0.45);
    const dansFenetre = [-14.6, -11.4].some(wx => Math.abs(x - wx) < 0.98) && ((y > 1.1 && y < 4.4) || (y > 5.1 && y < 8.7) || (y > 9.4 && y < 11.6));
    if (dansFenetre) continue;
    lierre.push(mat4(x, y, 0.06 + hasard() * 0.08, 0, entre(0.12, 0.22), -0.2 + hasard() * 0.4, hasard() * 6.28));
  }
  const gFeuille = new THREE.CircleGeometry(0.5, 5);
  G.add(copies(gFeuille, new THREE.MeshStandardMaterial({ color: 0x1d2c1a, roughness: 0.6, side: THREE.DoubleSide }), lierre));
  // lanternes murales de la porte + lanterne suspendue du portique
  const lumPorte = [];
  for (const s of [-1, 1]) {
    const g = new THREE.Group(); g.position.set(2.05 * s, 3.4, 2.75); G.add(g);
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.12, 0.5, 6, 1, true), lumiere(0xffb860, 0.9)));
    g.add(new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.26, 6).translate(0, 0.38, 0), M.fer));
    const f = flamme(0.2, 2.3); f.position.set(0, -0.12, 0); g.add(f);
    const l = new THREE.PointLight(0xffa850, 3.5, 9, 1.8); l.position.set(2.05 * s, 3.3, 3.3); G.add(l); lumPorte.push(l);
  }
  const suspension = new THREE.Group(); suspension.position.set(0, 5.4, 4.9); G.add(suspension);
  suspension.add(new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.9).translate(0, 0.45, 0), M.fer));
  // lanterne de verre à huit montants de fer, flamme au centre
  suspension.add(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.7, 8, 1, true).translate(0, -0.3, 0), lumiere(0xffc070, 0.55)));
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; suspension.add(pose(new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.74, 0.025), M.fer), Math.cos(a) * 0.255, -0.3, Math.sin(a) * 0.255)); }
  suspension.add(new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.3, 8).translate(0, 0.2, 0), M.fer));
  suspension.add(new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.2, 0.06, 8).translate(0, -0.68, 0), M.fer));
  const flammeSusp = flamme(0.16, 2.2); flammeSusp.position.set(0, -0.42, 0); suspension.add(flammeSusp);
  const lumPortique = new THREE.PointLight(0xffb060, 5, 14, 1.6); lumPortique.position.set(0, 4.6, 5); G.add(lumPortique);

  // ---------- chauves-souris autour de la tour ----------
  const chauvesSouris = [];
  const gAile = new THREE.BufferGeometry().setFromPoints([V(0, 0, 0), V(0.42, 0.06, -0.1), V(0.3, -0.02, 0.12), V(0, 0, 0), V(0.3, -0.02, 0.12), V(0.08, 0, 0.16)]);
  gAile.computeVertexNormals();
  for (let i = 0; i < 9; i++) {
    const b = new THREE.Group();
    const ailes = [1, -1].map(s => { const a = new THREE.Mesh(gAile, new THREE.MeshBasicMaterial({ color: 0x050506, side: THREE.DoubleSide })); a.scale.x = s; b.add(a); return a; });
    b.add(new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 4), new THREE.MeshBasicMaterial({ color: 0x050506 })));
    G.add(b); chauvesSouris.push({ b, ailes, ph: hasard() * 10, r: 6 + hasard() * 9, h: 20 + hasard() * 9, v: 0.35 + hasard() * 0.4 });
  }

  // ---------- feuilles qui tombent dans l'allée ----------
  const nFeuilles = 140;
  const feuilles = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.11, 0.08), new THREE.MeshStandardMaterial({ color: 0x8a5a24, roughness: 0.8, side: THREE.DoubleSide }), nFeuilles);
  feuilles.frustumCulled = false;
  const etatFeuilles = Array.from({ length: nFeuilles }, () => ({ x: entre(-10, 10), y: entre(0, 9), z: entre(-20, 20), ph: hasard() * 10 }));
  G.add(feuilles);

  // ---------- brume au sol ----------
  const brumes = [];
  for (const [y, f, c] of [[0.35, 0.42, 0x7f8da0], [0.9, 0.3, 0x8696aa], [1.8, 0.18, 0x93a1b4]]) {
    const b = brume(420, 420, c, f, 0.012 + y * 0.004); b.position.set(0, y, 60); b.userData.f = f; G.add(b); brumes.push(b);
  }

  // ---------- jardin à la française (côté arrière, pour l'aube) ----------
  bloc(50, 0.9, 7, soubassement, 0, 0.45, -19.5, 1.6, G);
  const balTerr = [];
  for (let x = -24.6; x <= 24.6; x += 0.3) if (Math.abs(x) > 3.2) balTerr.push(mat4(x, 0.9, -22.8));
  G.add(copies(balustre(0.8, 0.11), pierreTaille, balTerr, true));
  bloc(21.4, 0.14, 0.32, pierreTaille, -13.9, 1.77, -22.8, 1.2, G);
  bloc(21.4, 0.14, 0.32, pierreTaille, 13.9, 1.77, -22.8, 1.2, G);
  for (let i = 0; i < 5; i++) bloc(6.4, 0.18, 0.4, pierreTaille, 0, 0.9 - (i + 1) * 0.18 + 0.09, -23.2 - i * 0.4, 1.2, G);
  const allees = new THREE.Mesh(uvMonde(mergeGeometries([
    new THREE.PlaneGeometry(6, 70).rotateX(-Math.PI / 2).translate(0, 0.02, -60),
    new THREE.PlaneGeometry(64, 5).rotateX(-Math.PI / 2).translate(0, 0.021, -58),
    new THREE.PlaneGeometry(64, 3).rotateX(-Math.PI / 2).translate(0, 0.021, -28),
    new THREE.PlaneGeometry(64, 3).rotateX(-Math.PI / 2).translate(0, 0.021, -90),
  ]), 3), gravier);
  allees.receiveShadow = true; G.add(allees);
  // broderies de buis : bordures, cercles, volutes
  const broderie = [];
  const segment = (a, b) => { const d = b.clone().sub(a); const n = Math.max(1, Math.round(d.length() / 0.5)); const ry = Math.atan2(d.x, d.z); for (let i = 0; i < n; i++) { const p = a.clone().addScaledVector(d, (i + 0.5) / n); broderie.push(mat4(p.x, 0.28, p.z, ry, [0.5, 0.56, 0.55])); } };
  const trace = (pts) => { for (let i = 0; i < pts.length - 1; i++) segment(pts[i], pts[i + 1]); };
  for (const sx of [-1, 1]) for (const [z0, z1] of [[-31, -55], [-61, -87]]) {
    const x0 = sx * 4, x1 = sx * 30;
    trace([V(x0, 0, z0), V(x1, 0, z0), V(x1, 0, z1), V(x0, 0, z1), V(x0, 0, z0)]);
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    for (const r of [7.5, 4.2]) { const pts = []; for (let k = 0; k <= 48; k++) { const a = (k / 48) * Math.PI * 2; pts.push(V(cx + Math.cos(a) * r * 1.35, 0, cz + Math.sin(a) * r)); } trace(pts); }
    for (const q of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { // volutes d'angle
      const pts = []; for (let k = 0; k <= 30; k++) { const a = (k / 30) * Math.PI * 1.6; const r = 3.4 - k * 0.09; pts.push(V(cx + q[0] * 9 + Math.cos(a) * r * q[0], 0, cz + q[1] * 6 + Math.sin(a) * r * q[1])); } trace(pts);
    }
  }
  G.add(copies(new THREE.BoxGeometry(1, 1, 1, 2, 2, 2), buis, broderie, false));
  const ifsJardin = [];
  for (const sx of [-1, 1]) for (const z of [-31, -43, -55, -61, -74, -87]) ifsJardin.push(mat4(sx * 4.2, 0, z), mat4(sx * 30, 0, z));
  G.add(copies(new THREE.ConeGeometry(0.7, 3.2, 16).translate(0, 1.6, 0), buis, ifsJardin, true));
  const bassin = new THREE.Group(); bassin.position.set(0, 0, -58); G.add(bassin);
  bassin.add(new THREE.Mesh(new THREE.TorusGeometry(6.2, 0.3, 8, 64).rotateX(Math.PI / 2).translate(0, 0.35, 0), pierreTaille));
  const eauBassin = new THREE.Mesh(new THREE.CircleGeometry(6.1, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x0e1a26, metalness: 1, roughness: 0.04 }));
  eauBassin.position.y = 0.3; bassin.add(eauBassin);
  // statues sur socles au bout des allées
  G.add(copies(new THREE.BoxGeometry(1, 1.6, 1).translate(0, 0.8, 0), pierreTaille, [mat4(-3.6, 0, -93), mat4(3.6, 0, -93), mat4(-33, 0, -58), mat4(33, 0, -58)], true));
  G.add(copies(gUrne, pierreTaille, [mat4(-3.6, 1.6, -93), mat4(3.6, 1.6, -93), mat4(-33, 1.6, -58), mat4(33, 1.6, -58)], true));

  // ---------- lac ----------
  const lacNormal = pbr('marble_01', {}).normalMap;
  lacNormal.repeat.set(60, 60);
  const lac = new THREE.Mesh(new THREE.PlaneGeometry(420, 200).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x0b141d, metalness: 1, roughness: 0.07, normalMap: lacNormal }));
  lac.material.normalScale.set(0.25, 0.25);
  lac.position.set(0, 0.04, -200); G.add(lac);
  animes.push((t) => { lacNormal.offset.set(t * 0.004, t * 0.006); });
  const brumeLac = brume(380, 160, 0xc9b8a8, 0.0, 0.01); brumeLac.position.set(0, 0.8, -190); G.add(brumeLac);

  // ---------- lumière de lune ----------
  const lune = new THREE.DirectionalLight(0xa8bcf2, 1.25);
  lune.position.set(-60, 90, 80);
  lune.target.position.set(0, 0, 10);
  lune.castShadow = true;
  lune.shadow.mapSize.set(2048, 2048);
  Object.assign(lune.shadow.camera, { left: -60, right: 60, top: 70, bottom: -70, near: 10, far: 300 });
  lune.shadow.bias = -0.0004; lune.shadow.normalBias = 0.04;
  G.add(lune, lune.target);
  const ciel = new THREE.HemisphereLight(0x3a4a6a, 0x14120e, 0.35); G.add(ciel);

  // ---------- état : nuit ou aube ----------
  const matsAllumes = [matsVitre.rouge, matsVitre.olive, matsVitre.lampe];
  function aube(k) { // 0 = nuit, 1 = lever du jour
    for (const m of matsAllumes) m.color.setScalar(1.7 - k * 1.1);
    lune.color.set(k ? 0xffc9a0 : 0xa8bcf2);
    lune.intensity = k ? 2.6 : 1.25;
    lune.position.set(k ? -40 : -60, k ? 22 : 90, k ? -260 : 80);
    lune.target.position.set(0, 0, k ? -40 : 10);
    lune.shadow.camera.top = k ? 120 : 70; lune.shadow.camera.bottom = k ? -120 : -70; lune.shadow.camera.updateProjectionMatrix();
    ciel.color.set(k ? 0xb8c4d8 : 0x3a4a6a); ciel.groundColor.set(k ? 0x5a4a38 : 0x14120e); ciel.intensity = k ? 0.9 : 0.35;
    for (const b of brumes) { b.material.uniforms.uC.value.set(k ? 0xe6d2c0 : 0x8696aa); b.material.uniforms.uF.value = b.userData.f * (k ? 0.3 : 1); }
    brumeLac.material.uniforms.uF.value = k ? 0.28 : 0;
    for (const f of fumees) f.uniforms.uC.value.set(k ? 0xd8d0c8 : 0x8590a0);
    for (const l of lumPorte) l.intensity = k ? 0 : 3.5;
    lumPortique.intensity = k ? 0 : 5;
    for (const l of lampesVives) l.visible = !k;
    for (const b of chauvesSouris) b.b.visible = !k;
  }

  // ---------- animation ----------
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = V(1, 1, 1), _p = V();
  function maj(t, dt, camera, p) {
    // la grille s'ouvre au début du parcours
    const o = THREE.MathUtils.smoothstep(p, 0.012, 0.05) * 1.72;
    vantaux[0].rotation.y = o; vantaux[1].rotation.y = -o;
    // la porte s'ouvre à l'approche
    const d = THREE.MathUtils.smoothstep(p, 0.226, 0.252) * 1.35;
    for (const b of battants) b.pivot.rotation.y = b.s * d;
    lueurInterieure.material.color.setScalar(1.2 + d * 1.6).multiply(new THREE.Color(0xffa04a));
    // les lumières vives vont aux réverbères les plus proches
    const tri = posLampes.map((q) => [q.distanceToSquared(camera.position), q]).sort((a, b) => a[0] - b[0]);
    lampesVives.forEach((l, i) => { const q = tri[i][1]; l.position.set(q.x, 3.6, q.z); l.intensity = 7 + Math.sin(t * 9 + i) * 0.6 + Math.sin(t * 23 + i * 3) * 0.4; });
    for (const l of lumPorte) if (l.intensity) l.intensity = 3.5 + Math.sin(t * 11 + l.position.x) * 0.35;
    // chauves-souris
    for (const c of chauvesSouris) {
      const a = t * c.v + c.ph;
      c.b.position.set(-20.5 + Math.cos(a) * c.r, c.h + Math.sin(a * 2.3) * 1.5, -0.5 + Math.sin(a) * c.r * 0.8);
      c.b.rotation.y = -a + Math.PI;
      const f = Math.sin(t * 22 + c.ph * 5);
      c.ailes[0].rotation.z = f * 0.7; c.ailes[1].rotation.z = -f * 0.7;
    }
    // feuilles : elles tombent autour de la caméra
    etatFeuilles.forEach((f, i) => {
      f.y -= dt * (0.45 + Math.sin(f.ph) * 0.15);
      if (f.y < 0.02) { f.y = 9; f.x = entre(-10, 10); f.z = entre(-22, 22); }
      _p.set(f.x + Math.sin(t * 0.8 + f.ph) * 0.6, f.y, camera.position.z + f.z - 6);
      _e.set(t * 2 + f.ph, t * 1.3 + f.ph, t * 1.7);
      _q.setFromEuler(_e);
      _m.compose(_p, _q, _s);
      feuilles.setMatrixAt(i, _m);
    });
    feuilles.instanceMatrix.needsUpdate = true;
  }

  // vitres : une copie par taille et par type
  for (const e of Object.values(parTaille)) {
    G.add(copies(cadreFenetre(e.w, e.h, e.fronton), pierreTaille, e.cadres, true));
    for (const t of types) if (e.vitres[t].length) G.add(copies(new THREE.PlaneGeometry(1, 1), matsVitre[t], e.vitres[t]));
  }

  return { groupe: G, maj, aube, lune };
}
