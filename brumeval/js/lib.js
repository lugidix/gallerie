// Outils partagés : hasard reproductible, matières PBR, flammes, faisceaux, brume, tableaux encadrés, blason.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export { mergeGeometries };

// ---------- hasard reproductible : le même manoir à chaque visite ----------
export function graine(s) {
  return function () {
    s |= 0; s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const hasard = graine(1786);
export const entre = (a, b) => a + (b - a) * hasard();

// ---------- chargement ----------
export const gestionnaire = new THREE.LoadingManager();
const chargeur = new THREE.TextureLoader(gestionnaire);
const cache = new Map();
let aniso = 8;
export function reglerAniso(n) { aniso = n; }

function tex(url, srgb) {
  const cle = url + srgb;
  if (!cache.has(cle)) {
    const t = chargeur.load(url);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = aniso;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    cache.set(cle, t);
  }
  return cache.get(cle);
}
function repete(t, r) {
  const c = t.clone();
  c.repeat.set(r[0], r[1]);
  c.needsUpdate = true;
  return c;
}

// Matière PBR Poly Haven (diffuse + normale + ARM : occlusion / rugosité / métal)
export function pbr(nom, { repeat = [1, 1], color = 0xffffff, normal = 1, rough = 1, side } = {}) {
  const base = `assets/tex/${nom}_`;
  const m = new THREE.MeshStandardMaterial({
    map: repete(tex(base + 'diff.jpg', true), repeat),
    normalMap: repete(tex(base + 'nor.jpg', false), repeat),
    roughnessMap: repete(tex(base + 'arm.jpg', false), repeat),
    aoMap: repete(tex(base + 'arm.jpg', false), repeat),
    color, roughness: rough, metalness: 0,
  });
  m.normalScale.set(normal, normal);
  if (side) m.side = side;
  return m;
}

export function image(nom) { return tex(`assets/img/${nom}.jpg`, true); }

// ---------- matières simples ----------
export const M = {
  or: new THREE.MeshStandardMaterial({ color: 0xc9a24a, metalness: 1, roughness: 0.28 }),
  orMat: new THREE.MeshStandardMaterial({ color: 0xa88638, metalness: 1, roughness: 0.5 }),
  laiton: new THREE.MeshStandardMaterial({ color: 0xb48a3c, metalness: 1, roughness: 0.35 }),
  fer: new THREE.MeshStandardMaterial({ color: 0x1d1d1f, metalness: 0.85, roughness: 0.55 }),
  cuivreVert: new THREE.MeshStandardMaterial({ color: 0x4f7d6c, metalness: 0.55, roughness: 0.6 }),
  laque: new THREE.MeshStandardMaterial({ color: 0x0b0b0c, metalness: 0.2, roughness: 0.12 }),
  ivoire: new THREE.MeshStandardMaterial({ color: 0xe9e0cc, roughness: 0.45 }),
  cire: new THREE.MeshStandardMaterial({ color: 0xf2ead8, roughness: 0.6, emissive: 0x3a2a10, emissiveIntensity: 0.4 }),
  velours: new THREE.MeshStandardMaterial({ color: 0x5a1616, roughness: 0.95 }),
  veloursVert: new THREE.MeshStandardMaterial({ color: 0x1f3a2c, roughness: 0.95 }),
  cuir: new THREE.MeshStandardMaterial({ color: 0x4a2216, roughness: 0.55 }),
  feuille: new THREE.MeshStandardMaterial({ color: 0x24361f, roughness: 0.8, side: THREE.DoubleSide }),
  verre: new THREE.MeshStandardMaterial({ color: 0x9fb6b0, metalness: 0.1, roughness: 0.05, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }),
  cristal: new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.9, roughness: 0.02, emissive: 0x332211, emissiveIntensity: 0.6 }),
  miroir: new THREE.MeshStandardMaterial({ color: 0xcfd6d8, metalness: 1, roughness: 0.04 }),
  noir: new THREE.MeshStandardMaterial({ color: 0x0a0908, roughness: 0.9 }),
};

// Fenêtres éclairées : couleur > 1 pour que le halo (bloom) les prenne
export function lumiere(hex, force = 2.2) {
  const c = new THREE.Color(hex).multiplyScalar(force);
  return new THREE.MeshBasicMaterial({ color: c, toneMapped: false });
}

// ---------- objets animés (mis à jour à chaque image) ----------
export const animes = [];      // fonctions (t, dt)
export const panneaux = [];    // plans qui font face à la caméra (flammes)

const bruitGLSL = /* glsl */`
float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float bruit(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*bruit(p);p*=2.03;a*=.5;}return v;}
`;
export { bruitGLSL };
export const temps = { value: 0 };

// Flamme : goutte qui ondule, cœur blanc-jaune vers l'orange
export function flamme(taille = 0.12, force = 2.4) {
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: temps, uSeed: { value: hasard() * 10 }, uForce: { value: force } },
    vertexShader: `varying vec2 vUv; void main(){vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: bruitGLSL + `
      uniform float uTime,uSeed,uForce; varying vec2 vUv;
      void main(){
        vec2 uv=vUv; float t=uTime*2.6+uSeed;
        float n=bruit(vec2(uv.x*3.,uv.y*5.-t*2.))*.6+bruit(vec2(uv.x*7.,uv.y*11.-t*3.3))*.3;
        uv.x+=(n-.45)*.32*uv.y;
        float x=(uv.x-.5)*2., y=uv.y;
        float w=(1.-y)*sqrt(max(y,0.))*1.7;
        float d=abs(x)/max(w,1e-3);
        float a=smoothstep(1.,.15,d)*smoothstep(1.,.55,y+n*.12)*smoothstep(0.,.1,y);
        vec3 c=mix(vec3(1.,.32,.04),vec3(1.,.86,.55),smoothstep(.7,0.,d)*(1.-y*.8));
        gl_FragColor=vec4(c*a*uForce,a);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(taille * 0.55, taille).translate(0, taille * 0.45, 0), mat);
  panneaux.push(m);
  return m;
}

// Faisceau de lune : volume qui s'efface vers le bas et sur les bords
export function faisceau(longueur, rayonHaut, rayonBas, couleur = 0x9fb4d8, force = 0.22) {
  const g = new THREE.CylinderGeometry(rayonHaut, rayonBas, longueur, 24, 1, true).translate(0, -longueur / 2, 0);
  const mat = new THREE.ShaderMaterial({
    uniforms: { uC: { value: new THREE.Color(couleur) }, uF: { value: force }, uTime: temps },
    vertexShader: `varying vec2 vUv; varying vec3 vN, vV; void main(){vUv=uv; vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv;}`,
    fragmentShader: bruitGLSL + `uniform vec3 uC; uniform float uF,uTime; varying vec2 vUv; varying vec3 vN,vV;
      void main(){ float bord=pow(abs(dot(vN,vV)),1.6); float n=.65+.35*fbm(vec2(vUv.x*6.,vUv.y*3.+uTime*.05));
      float a=bord*smoothstep(0.,.35,vUv.y)*uF*n; gl_FragColor=vec4(uC*a,a);}`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
  return new THREE.Mesh(g, mat);
}

// Nappe de brume : bruit qui dérive lentement, très transparent
export function brume(l, p, couleur = 0x8a97a8, force = 0.32, vitesse = 0.02) {
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: temps, uC: { value: new THREE.Color(couleur) }, uF: { value: force }, uV: { value: vitesse }, uS: { value: hasard() * 50 } },
    vertexShader: `varying vec2 vUv; varying vec3 vW; void main(){vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: bruitGLSL + `uniform float uTime,uF,uV,uS; uniform vec3 uC; varying vec2 vUv; varying vec3 vW;
      void main(){ vec2 q=vW.xz*.045+vec2(uTime*uV,uTime*uV*.6)+uS; float n=fbm(q+fbm(q*1.7+uTime*.01));
      float bord=smoothstep(0.,.18,vUv.x)*smoothstep(1.,.82,vUv.x)*smoothstep(0.,.18,vUv.y)*smoothstep(1.,.82,vUv.y);
      float a=smoothstep(.35,.85,n)*uF*bord; gl_FragColor=vec4(uC,a);}`,
    transparent: true, depthWrite: false,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(l, p).rotateX(-Math.PI / 2), mat);
  m.renderOrder = 5;
  return m;
}

// Poussière ou lucioles : points qui flottent dans une boîte
export function particules(n, boiteMinMax, couleur = 0xffe2b0, taille = 0.035, vitesse = 0.08) {
  const { min, max } = boiteMinMax;
  const pos = new Float32Array(n * 3), ph = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    pos[i * 3] = entre(min.x, max.x);
    pos[i * 3 + 1] = entre(min.y, max.y);
    pos[i * 3 + 2] = entre(min.z, max.z);
    ph[i] = hasard() * 100;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aPh', new THREE.BufferAttribute(ph, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: temps, uC: { value: new THREE.Color(couleur) }, uT: { value: taille * 600 }, uV: { value: vitesse },
      uMin: { value: min.clone() }, uMax: { value: max.clone() } },
    vertexShader: `attribute float aPh; uniform float uTime,uT,uV; uniform vec3 uMin,uMax; varying float vA;
      void main(){ vec3 p=position; float t=uTime*uV;
        p+=vec3(sin(t*1.3+aPh),sin(t*.9+aPh*1.7)*.6+t*.15,cos(t*1.1+aPh*.7));
        p=uMin+mod(p-uMin,uMax-uMin);
        vec4 mv=modelViewMatrix*vec4(p,1.); gl_PointSize=uT/-mv.z; vA=.45+.55*sin(uTime*1.7+aPh*3.);
        gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform vec3 uC; varying float vA; void main(){ float d=length(gl_PointCoord-.5); float a=smoothstep(.5,0.,d)*vA; gl_FragColor=vec4(uC*a,a);}`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const pts = new THREE.Points(g, mat);
  pts.frustumCulled = false;
  return pts;
}

// ---------- moulures et pièces tournées ----------
// Profil de corniche extrudé sur une longueur (axe X), saillie vers +Z
export function corniche(longueur, profil) {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  profil.forEach(([x, y]) => s.lineTo(x, y));
  s.lineTo(0, profil[profil.length - 1][1]);
  s.lineTo(0, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: longueur, bevelEnabled: false, curveSegments: 6 });
  // rotation -π/2 : la longueur (z) passe sur -x, la saillie (x du profil) sur +z
  g.rotateY(-Math.PI / 2);
  g.translate(longueur / 2, 0, 0);
  return g;
}
export const PROFIL_CORNICHE = [[0.12, 0], [0.12, 0.06], [0.2, 0.1], [0.22, 0.16], [0.34, 0.24], [0.36, 0.32], [0.42, 0.34], [0.42, 0.4]];
export const PROFIL_BANDEAU = [[0.06, 0], [0.1, 0.04], [0.1, 0.1], [0.14, 0.14], [0.14, 0.2]];

// Colonne : base, fût galbé, chapiteau
export function colonne(h, r) {
  const p = [];
  const add = (x, y) => p.push(new THREE.Vector2(x, y));
  add(0, 0); add(r * 1.45, 0); add(r * 1.45, h * 0.035); add(r * 1.3, h * 0.045); add(r * 1.32, h * 0.07); add(r * 1.12, h * 0.085);
  for (let i = 0; i <= 12; i++) { const t = i / 12; add(r * (1.05 - 0.13 * t * t), h * (0.09 + 0.78 * t)); }
  add(r * 1.0, h * 0.88); add(r * 1.08, h * 0.9); add(r * 0.98, h * 0.915); add(r * 1.25, h * 0.94); add(r * 1.42, h * 0.965); add(r * 1.5, h * 0.97); add(r * 1.5, h); add(0, h);
  return new THREE.LatheGeometry(p, 28);
}
// Balustre
export function balustre(h, r) {
  const p = [];
  const add = (x, y) => p.push(new THREE.Vector2(x, y));
  add(0, 0); add(r, 0); add(r, h * 0.08); add(r * 0.7, h * 0.12);
  for (let i = 0; i <= 10; i++) { const t = i / 10; add(r * (0.45 + 0.55 * Math.sin(t * Math.PI) ** 1.3), h * (0.14 + 0.56 * t)); }
  add(r * 0.4, h * 0.74); add(r * 0.75, h * 0.82); add(r * 0.4, h * 0.86); add(r * 0.9, h * 0.9); add(r * 0.9, h); add(0, h);
  return new THREE.LatheGeometry(p, 12);
}
// Vase / urne
export function urne(h, r) {
  const p = [];
  const add = (x, y) => p.push(new THREE.Vector2(x, y));
  add(0, 0); add(r * 0.6, 0); add(r * 0.6, h * 0.08); add(r * 0.3, h * 0.14); add(r * 0.32, h * 0.22);
  for (let i = 0; i <= 10; i++) { const t = i / 10; add(r * (0.45 + 0.55 * Math.sin(t * Math.PI * 0.9 + 0.2)), h * (0.24 + 0.5 * t)); }
  add(r * 0.5, h * 0.78); add(r * 0.75, h * 0.84); add(r * 0.7, h * 0.88); add(r * 0.2, h * 0.92); add(r * 0.12, h); add(0, h);
  return new THREE.LatheGeometry(p, 22);
}

// Plusieurs copies d'une géométrie (InstancedMesh à partir d'une liste de matrices)
export function copies(geo, mat, matrices, ombre = false) {
  const m = new THREE.InstancedMesh(geo, mat, Math.max(1, matrices.length));
  matrices.forEach((x, i) => m.setMatrixAt(i, x));
  m.count = matrices.length;
  m.instanceMatrix.needsUpdate = true;
  m.castShadow = ombre; m.receiveShadow = true;
  return m;
}
const _o = new THREE.Object3D();
export function mat4(x, y, z, ry = 0, s = 1, rx = 0, rz = 0) {
  _o.position.set(x, y, z);
  _o.rotation.set(rx, ry, rz);
  if (Array.isArray(s)) _o.scale.set(s[0], s[1], s[2]); else _o.scale.setScalar(s);
  _o.updateMatrix();
  return _o.matrix.clone();
}

export function boite(l, h, p, mat, x = 0, y = 0, z = 0, parent) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(l, h, p), mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  if (parent) parent.add(m);
  return m;
}

// ---------- tableaux ----------
export const TABLEAUX = {
  maison_lune: 1.491, crepuscule: 1.545, aube: 1.536, dame_bleu: 0.798, lady_alston: 0.736, raeburn: 0.826,
  friedrich: 1.299, kersting: 0.754, menzel: 1.272, manet: 1.307, orrery: 1.425,
};
function rect(l, h) {
  const s = new THREE.Shape();
  s.moveTo(-l / 2, -h / 2); s.lineTo(l / 2, -h / 2); s.lineTo(l / 2, h / 2); s.lineTo(-l / 2, h / 2); s.lineTo(-l / 2, -h / 2);
  return s;
}
function trouRect(l, h) {
  const p = new THREE.Path();
  p.moveTo(-l / 2, -h / 2); p.lineTo(-l / 2, h / 2); p.lineTo(l / 2, h / 2); p.lineTo(l / 2, -h / 2); p.lineTo(-l / 2, -h / 2);
  return p;
}
// Cadre doré biseauté + filet + toile ; h = hauteur de la toile. La face regarde +Z.
export function tableau(nom, h, cadre = 0.14) {
  const l = h * TABLEAUX[nom];
  const g = new THREE.Group();
  const ext = rect(l + cadre * 2, h + cadre * 2);
  ext.holes.push(trouRect(l, h));
  const f = new THREE.Mesh(new THREE.ExtrudeGeometry(ext, { depth: cadre * 0.35, bevelEnabled: true, bevelThickness: cadre * 0.3, bevelSize: cadre * 0.3, bevelSegments: 3 }), M.or);
  f.castShadow = true;
  g.add(f);
  const e = cadre * 0.22;
  const fil = rect(l + e * 2, h + e * 2);
  fil.holes.push(trouRect(l, h));
  g.add(new THREE.Mesh(new THREE.ExtrudeGeometry(fil, { depth: cadre * 0.5, bevelEnabled: false }), M.orMat));
  const toile = new THREE.Mesh(new THREE.PlaneGeometry(l, h), new THREE.MeshStandardMaterial({ map: image(nom), roughness: 0.62 }));
  toile.position.z = 0.03;
  g.add(toile);
  g.userData.largeur = l + cadre * 2;
  return g;
}

// ---------- blason de Brumeval (canvas) : écu, croissant, tour, trois étoiles ----------
export function blasonCanvas(taille = 512, or = '#d6ad5c', fond = null) {
  const c = document.createElement('canvas');
  c.width = c.height = taille;
  const x = c.getContext('2d');
  x.scale(taille / 100, taille / 100);
  if (fond) { x.fillStyle = fond; x.fillRect(0, 0, 100, 100); }
  x.lineWidth = 3; x.strokeStyle = or;
  x.stroke(new Path2D('M20 14 H80 V48 C80 70 66 82 50 90 C34 82 20 70 20 48 Z'));
  x.lineWidth = 1;
  x.stroke(new Path2D('M24 18 H76 V48 C76 67 64 78 50 85 C36 78 24 67 24 48 Z'));
  x.fillStyle = or;
  x.beginPath(); x.arc(50, 34, 10, 0, Math.PI * 2); x.arc(54, 31, 8.5, 0, Math.PI * 2, true); x.fill('evenodd');
  x.fill(new Path2D('M43 78 V56 H41 V51 H44 V53 H47 V51 H50 V53 H53 V51 H56 V53 H59 V51 V56 H57 V78 Z'));
  x.fillStyle = fond || '#141310';
  x.fill(new Path2D('M48.4 78 V71 a1.6 1.6 0 0 1 3.2 0 V78 Z'));
  x.fillStyle = or;
  const etoile = (cx, cy, r) => { x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5; const rr = i % 2 ? r * 0.42 : r; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.fill(); };
  etoile(33, 30, 3.2); etoile(67, 30, 3.2); etoile(50, 20.5, 2.4);
  return c;
}

// Texture de canvas prête pour la 3D
export function texCanvas(c, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  return t;
}

// UV « au mètre » : chaque face reçoit une projection à l'échelle du monde (une tuile = s mètres)
export function uvMonde(geo, s = 2) {
  const p = geo.attributes.position, n = geo.attributes.normal;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    let u, v;
    if (ay >= ax && ay >= az) { u = p.getX(i); v = p.getZ(i); }
    else if (ax >= az) { u = p.getZ(i); v = p.getY(i); }
    else { u = p.getX(i); v = p.getY(i); }
    uv[i * 2] = u / s; uv[i * 2 + 1] = v / s;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geo;
}
// Boîte aux UV au mètre, posée (x,y,z) = centre
export function bloc(l, h, p, mat, x, y, z, s = 2, parent) {
  const g = uvMonde(new THREE.BoxGeometry(l, h, p).translate(x, y, z), s);
  const m = new THREE.Mesh(g, mat);
  m.castShadow = m.receiveShadow = true;
  if (parent) parent.add(m);
  return m;
}
// Toit à brisis : tronc de pyramide rectangulaire (demi-largeurs bas bx,bz → haut tx,tz), UV au mètre le long des pans
export function tronc(bx, bz, tx, tz, h, s = 1.5, fermer = false) {
  const B = [[-bx, -bz], [bx, -bz], [bx, bz], [-bx, bz]], T = [[-tx, -tz], [tx, -tz], [tx, tz], [-tx, tz]];
  const pos = [], uv = [];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    const b0 = B[i], b1 = B[j], t0 = T[i], t1 = T[j];
    const lb = Math.hypot(b1[0] - b0[0], b1[1] - b0[1]);
    const pente = Math.hypot(h, Math.hypot((b0[0] + b1[0]) / 2 - (t0[0] + t1[0]) / 2, (b0[1] + b1[1]) / 2 - (t0[1] + t1[1]) / 2));
    const dt = (lb - Math.hypot(t1[0] - t0[0], t1[1] - t0[1])) / 2;
    const v = [[b0[0], 0, b0[1], 0, 0], [b1[0], 0, b1[1], lb / s, 0], [t1[0], h, t1[1], (lb - dt) / s, pente / s], [t0[0], h, t0[1], dt / s, pente / s]];
    for (const k of [0, 2, 1, 0, 3, 2]) { pos.push(v[k][0], v[k][1], v[k][2]); uv.push(v[k][3], v[k][4]); }
  }
  if (fermer) {
    const v = T.map(t => [t[0], h, t[1]]);
    for (const k of [0, 2, 1, 0, 3, 2]) { pos.push(...v[k]); uv.push(v[k][0] / s, v[k][2] / s); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}
// Boîte centrée sur elle-même (pour les pièces qui pivotent)
export function cube(l, h, p, mat, x = 0, y = 0, z = 0, parent) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(l, h, p), mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  if (parent) parent.add(m);
  return m;
}
export const pose = (m, x, y, z) => { m.position.set(x, y, z); return m; };
