// Outils partagés de la Maison des Orgues : hasard reproductible, matières, lots de géométrie fusionnés,
// modèles Poly Haven, flammes, brume, particules.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export { mergeGeometries };

export function graine(s) {
  return function () {
    s |= 0; s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const hasard = graine(2024);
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

// Matière Poly Haven (diffuse + normale + ARM). Les UV sont « au mètre » (voir uvMonde).
export function pbr(nom, { color = 0xffffff, normal = 1, rough = 1, metal = 0, side, env = 1 } = {}) {
  const base = `assets/tex/${nom}_`;
  const arm = tex(base + 'arm.jpg', false);
  const m = new THREE.MeshStandardMaterial({
    map: tex(base + 'diff.jpg', true), normalMap: tex(base + 'nor.jpg', false),
    roughnessMap: arm, aoMap: arm, metalnessMap: metal ? arm : null,
    color, roughness: rough, metalness: metal, envMapIntensity: env,
  });
  m.normalScale.set(normal, normal);
  if (side) m.side = side;
  return m;
}

const gltf = new GLTFLoader(gestionnaire);
const modeles = new Map();
// Modèle Poly Haven : chargé une fois, puis cloné à chaque pose.
export function modele(nom) {
  if (!modeles.has(nom)) modeles.set(nom, new Promise((ok) => gltf.load(`assets/mod/${nom}/${nom}.gltf`, (g) => {
    g.scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    ok(g.scene);
  }, undefined, () => ok(null))));
  return modeles.get(nom);
}
// Pose un modèle : position, rotation y, hauteur visée en mètres (sinon taille d'origine).
export function poser(parent, nom, x, y, z, ry = 0, hauteur = null) {
  return modele(nom).then((src) => {
    if (!src) return null;
    const o = src.clone(true);
    if (hauteur) { const b = new THREE.Box3().setFromObject(src); const h = b.max.y - b.min.y; if (h > 0) o.scale.setScalar(hauteur / h); }
    o.position.set(x, y, z); o.rotation.y = ry;
    parent.add(o);
    return o;
  });
}

// ---------- matières simples ----------
export const M = {
  acierNoir: new THREE.MeshStandardMaterial({ color: 0x17181a, metalness: 0.8, roughness: 0.42 }),
  inox: new THREE.MeshStandardMaterial({ color: 0xb8bcc0, metalness: 1, roughness: 0.22 }),
  laitonNoir: new THREE.MeshStandardMaterial({ color: 0x3a3226, metalness: 1, roughness: 0.38 }),
  verre: new THREE.MeshStandardMaterial({ color: 0x8fa3a8, roughness: 0.04, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 0.75 }),
  verreGarde: new THREE.MeshStandardMaterial({ color: 0xa6c0c4, roughness: 0.05, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide }),
  lin: new THREE.MeshStandardMaterial({ color: 0xd8d0c2, roughness: 0.95 }),
  linSombre: new THREE.MeshStandardMaterial({ color: 0x3b3833, roughness: 0.95 }),
  laine: new THREE.MeshStandardMaterial({ color: 0x6e6457, roughness: 1 }),
  cuirFauve: new THREE.MeshStandardMaterial({ color: 0x6b3f24, roughness: 0.55 }),
  eauSombre: new THREE.MeshStandardMaterial({ color: 0x0b1416, metalness: 0.9, roughness: 0.05 }),
  noir: new THREE.MeshStandardMaterial({ color: 0x0b0b0b, roughness: 0.8 }),
  livre: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 }),
};

// Lumière visible (source) : couleur au-delà de 1 pour que le halo la prenne.
export function lumiere(hex, force = 2.2) {
  return new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(force), toneMapped: false });
}

// ---------- lots : géométries empilées par matière, puis fusionnées en un seul maillage ----------
export class Lot {
  constructor() { this.par = new Map(); }
  ajouter(mat, geo) { if (!this.par.has(mat)) this.par.set(mat, []); this.par.get(mat).push(geo); return this; }
  boite(mat, x0, y0, z0, x1, y1, z1, s = 2) {
    const l = Math.abs(x1 - x0), h = Math.abs(y1 - y0), p = Math.abs(z1 - z0);
    if (l < 1e-4 || h < 1e-4 || p < 1e-4) return this;
    return this.ajouter(mat, uvMonde(new THREE.BoxGeometry(l, h, p).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), s));
  }
  construire(parent, { ombre = true } = {}) {
    for (const [mat, geos] of this.par) {
      const g = mergeGeometries(geos.map((x) => (x.index ? x.toNonIndexed() : x)), false);
      const m = new THREE.Mesh(g, mat); m.castShadow = ombre; m.receiveShadow = true; parent.add(m);
    }
    this.par.clear();
  }
}

// UV « au mètre » : une tuile = s mètres, quelle que soit la face.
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
  _o.position.set(x, y, z); _o.rotation.set(rx, ry, rz);
  if (Array.isArray(s)) _o.scale.set(s[0], s[1], s[2]); else _o.scale.setScalar(s);
  _o.updateMatrix();
  return _o.matrix.clone();
}
export const pose = (m, x, y, z) => { m.position.set(x, y, z); return m; };

// ---------- vivant ----------
export const animes = [];
export const panneaux = [];
export const temps = { value: 0 };
export const bruitGLSL = /* glsl */`
float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float bruit(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*bruit(p);p*=2.03;a*=.5;}return v;}
`;

export function flamme(taille = 0.12, force = 2.4) {
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: temps, uSeed: { value: hasard() * 10 }, uForce: { value: force } },
    vertexShader: `varying vec2 vUv; void main(){vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: bruitGLSL + `uniform float uTime,uSeed,uForce; varying vec2 vUv;
      void main(){ vec2 uv=vUv; float t=uTime*2.6+uSeed;
        float n=bruit(vec2(uv.x*3.,uv.y*5.-t*2.))*.6+bruit(vec2(uv.x*7.,uv.y*11.-t*3.3))*.3;
        uv.x+=(n-.45)*.32*uv.y; float x=(uv.x-.5)*2., y=uv.y;
        float w=(1.-y)*sqrt(max(y,0.))*1.7; float d=abs(x)/max(w,1e-3);
        float a=smoothstep(1.,.15,d)*smoothstep(1.,.55,y+n*.12)*smoothstep(0.,.1,y);
        vec3 c=mix(vec3(1.,.32,.04),vec3(1.,.86,.55),smoothstep(.7,0.,d)*(1.-y*.8));
        gl_FragColor=vec4(c*a*uForce,a); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(taille * 0.55, taille).translate(0, taille * 0.45, 0), mat);
  panneaux.push(m);
  return m;
}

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

export function particules(n, boite, couleur = 0xffe2b0, taille = 0.035, vitesse = 0.08) {
  const { min, max } = boite;
  const pos = new Float32Array(n * 3), ph = new Float32Array(n);
  for (let i = 0; i < n; i++) { pos[i * 3] = entre(min.x, max.x); pos[i * 3 + 1] = entre(min.y, max.y); pos[i * 3 + 2] = entre(min.z, max.z); ph[i] = hasard() * 100; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aPh', new THREE.BufferAttribute(ph, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: temps, uC: { value: new THREE.Color(couleur) }, uT: { value: taille * 600 }, uV: { value: vitesse }, uMin: { value: min.clone() }, uMax: { value: max.clone() } },
    vertexShader: `attribute float aPh; uniform float uTime,uT,uV; uniform vec3 uMin,uMax; varying float vA;
      void main(){ vec3 p=position; float t=uTime*uV;
        p+=vec3(sin(t*1.3+aPh),sin(t*.9+aPh*1.7)*.6+t*.15,cos(t*1.1+aPh*.7)); p=uMin+mod(p-uMin,uMax-uMin);
        vec4 mv=modelViewMatrix*vec4(p,1.); gl_PointSize=uT/-mv.z; vA=.45+.55*sin(uTime*1.7+aPh*3.); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform vec3 uC; varying float vA; void main(){ float d=length(gl_PointCoord-.5); float a=smoothstep(.5,0.,d)*vA; gl_FragColor=vec4(uC*a,a);}`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const pts = new THREE.Points(g, mat); pts.frustumCulled = false;
  return pts;
}

export function texCanvas(c, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
