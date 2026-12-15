// L'heure de la visite, de 18 h à 6 h : ciel physique du crépuscule qui se fond dans le ciel de nuit
// (HDRI Poly Haven, lune basse au sud), soleil puis lune, étoiles, brouillard, et la maison qui s'allume.
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { gestionnaire, temps } from './lib.js';

const lisse = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

// Hauteur du soleil (degrés) selon l'heure, de 18 h (18) à 6 h (30) : un soir de fin septembre en Auvergne.
const COURBE = [[18, 11], [19, 4.5], [19.75, 0], [20.5, -7], [21.5, -16], [22.5, -24], [26, -30], [28.5, -18], [29.3, -9], [30, -3]];
export function hauteurSoleil(h) {
  for (let i = 1; i < COURBE.length; i++) if (h <= COURBE[i][0]) {
    const [h0, e0] = COURBE[i - 1], [h1, e1] = COURBE[i]; return mix(e0, e1, (h - h0) / (h1 - h0));
  }
  return COURBE[COURBE.length - 1][1];
}
export const texteHeure = (h) => { const hh = Math.floor(h) % 24, mm = Math.round((h % 1) * 60 / 5) * 5; return `${String(mm === 60 ? (hh + 1) % 24 : hh).padStart(2, '0')} h ${String(mm % 60).padStart(2, '0')}`; };

// Lune : direction du disque dans le HDRI (u = 0,60, v = 0,42), tournée pour se lever au sud-sud-ouest.
const ROT = -1.3;
const LUNE = (() => {
  const phi = (0.6 - 0.5) * Math.PI * 2, el = (0.5 - 0.42) * Math.PI;
  const d = new THREE.Vector3(Math.cos(phi) * Math.cos(el), Math.sin(el), Math.sin(phi) * Math.cos(el));
  return d.applyAxisAngle(new THREE.Vector3(0, 1, 0), ROT).normalize();
})();

export function construireCiel(scene, rendu, { brumes = [], puyMat = null } = {}) {
  const pmrem = new THREE.PMREMGenerator(rendu);

  // ciel physique (Preetham) rendu semi-transparent par-dessus le ciel de nuit
  const sky = new Sky(); sky.scale.setScalar(5000);
  const U = sky.material.uniforms;
  U.turbidity.value = 4; U.rayleigh.value = 2.2; U.mieCoefficient.value = 0.004; U.mieDirectionalG.value = 0.86;
  U.uOpacite = { value: 1 };
  sky.material.fragmentShader = 'uniform float uOpacite;\n' + sky.material.fragmentShader.replace('vec4( retColor, 1.0 )', 'vec4( retColor, uOpacite )');
  sky.material.transparent = true; sky.material.depthWrite = false;
  sky.renderOrder = -1;
  scene.add(sky);
  // éclairage d'ambiance du soir, calculé une fois sur ce ciel au ras de l'horizon
  const soirDir = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(87), -2.0);
  U.sunPosition.value.copy(soirDir);
  const sceneSoir = new THREE.Scene(); const skyTmp = sky.clone(); skyTmp.material = sky.material; sceneSoir.add(skyTmp);
  U.uOpacite.value = 1;
  const envSoir = pmrem.fromScene(sceneSoir, 0, 1, 6000).texture;

  let envNuit = null;
  // Le disque de la lune vaut des milliers de fois le ciel : sans plafond, le halo blanchit tout l'écran
  // dès qu'elle entre dans le cadre. La lumière de lune vient de la DirectionalLight, on peut donc l'écrêter.
  const pret = new Promise((ok) => new RGBELoader(gestionnaire).setDataType(THREE.FloatType).load('assets/hdri/nuit.hdr', (t) => {
    const d = t.image.data;
    for (let i = 0; i < d.length; i += 4) {
      const m = Math.max(d[i], d[i + 1], d[i + 2]);
      if (m > 2.5) { const k = 2.5 / m; d[i] *= k; d[i + 1] *= k; d[i + 2] *= k; }
    }
    t.needsUpdate = true;
    t.mapping = THREE.EquirectangularReflectionMapping;
    envNuit = pmrem.fromEquirectangular(t).texture;
    scene.background = t;
    ok();
  }, undefined, () => ok()));
  scene.backgroundRotation.set(0, ROT, 0);
  scene.environmentRotation.set(0, ROT, 0);

  // étoiles nettes, qui scintillent, par-dessus celles du HDRI
  const etoiles = (() => {
    const n = 2600, pos = new Float32Array(n * 3), ph = new Float32Array(n), t = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const u = Math.random() * Math.PI * 2, v = Math.acos(1 - Math.random() * 0.96);
      pos.set([Math.sin(v) * Math.cos(u) * 4000, Math.cos(v) * 4000, Math.sin(v) * Math.sin(u) * 4000], i * 3);
      ph[i] = Math.random() * 100; t[i] = Math.random() ** 3 * 2.4 + 0.6;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aPh', new THREE.BufferAttribute(ph, 1));
    g.setAttribute('aT', new THREE.BufferAttribute(t, 1));
    const m = new THREE.ShaderMaterial({
      uniforms: { uTime: temps, uNuit: { value: 1 } },
      vertexShader: `attribute float aPh, aT; uniform float uTime; varying float vA;
        void main(){ vA = .55 + .45 * sin(uTime * (1.3 + fract(aPh) * 2.) + aPh); vec4 mv = modelViewMatrix * vec4(position, 1.);
        gl_PointSize = aT; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform float uNuit; varying float vA; void main(){ float d = length(gl_PointCoord - .5);
        float a = smoothstep(.5, 0., d) * vA * uNuit; gl_FragColor = vec4(vec3(.86, .9, 1.) * a, a); }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    });
    const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = -1;
    return p;
  })();
  scene.add(etoiles);

  // une seule lumière qui porte ombre : le soleil le soir, la lune la nuit
  const astre = new THREE.DirectionalLight(0xffffff, 1);
  astre.castShadow = true;
  astre.shadow.mapSize.set(2048, 2048);
  const c = astre.shadow.camera; c.left = -48; c.right = 48; c.top = 40; c.bottom = -40; c.near = 1; c.far = 260;
  astre.shadow.bias = -0.0004; astre.shadow.normalBias = 0.03;
  scene.add(astre, astre.target);
  astre.target.position.set(3, 0, 0);
  const ciel = new THREE.HemisphereLight(0x8090b0, 0x1a1410, 0.2);
  scene.add(ciel);

  const brouillard = new THREE.FogExp2(0x0d1117, 0.0045);
  scene.fog = brouillard;

  const cSoleilHaut = new THREE.Color(0xffd2a0), cSoleilBas = new THREE.Color(0xff7a3e), cLune = new THREE.Color(0x9fb4d8);
  const fSoir = new THREE.Color(0x9c8a8c), fNuit = new THREE.Color(0x0c1016);
  const pSoir = new THREE.Color(0x3a3644), pNuit = new THREE.Color(0x0d1219);
  const hSoir = new THREE.Color(0xc9a890), hNuit = new THREE.Color(0x40506e);
  const soleil = new THREE.Vector3();
  const etat = { heure: 21, nuit: 1, lanterne: 1, exposition: 1 };

  function regler(h) {
    etat.heure = h;
    const e = hauteurSoleil(h);
    const nuit = lisse(1, -11, e);               // 0 : jour finissant, 1 : nuit noire
    const lanterne = lisse(8, -6, e) * 0.75 + 0.25;  // la maison s'allume avant la nuit
    etat.nuit = nuit; etat.lanterne = lanterne;
    // soleil couchant à l'ouest, levant à l'est (le matin, l'azimut tourne)
    const az = h < 24 ? mix(-1.95, -1.7, lisse(18, 21, h)) : mix(1.6, 1.9, lisse(27, 30, h));
    soleil.setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - e), az);
    U.sunPosition.value.copy(soleil);
    U.uOpacite.value = 1 - lisse(-2, -12, e);
    U.rayleigh.value = mix(2.2, 0.6, nuit);
    etoiles.material.uniforms.uNuit.value = lisse(-6, -14, e);
    scene.backgroundIntensity = mix(0.15, 0.55, nuit);
    // lumière directionnelle : soleil si l'astre du jour est encore haut, lune sinon
    const sol = lisse(-1, 3, e);
    const dir = sol > 0.02 ? soleil : LUNE;
    astre.position.copy(dir).multiplyScalar(120).add(astre.target.position);
    if (sol > 0.02) {
      astre.color.copy(cSoleilBas).lerp(cSoleilHaut, lisse(0, 12, e));
      astre.intensity = 2.6 * sol;
    } else {
      astre.color.copy(cLune);
      astre.intensity = 1.35 * lisse(-3, -12, e) + 0.05;
    }
    ciel.color.copy(hSoir).lerp(hNuit, nuit); ciel.intensity = mix(0.5, 0.3, nuit);
    // environnement : le ciel du soir puis celui de la nuit
    scene.environment = (nuit > 0.5 && envNuit) ? envNuit : envSoir;
    scene.environmentIntensity = nuit > 0.5 ? mix(0.5, 0.32, nuit) : mix(0.7, 0.35, nuit);
    brouillard.color.copy(fSoir).lerp(fNuit, nuit);
    if (puyMat) puyMat.color.copy(pSoir).lerp(pNuit, nuit);
    brumes.forEach((b) => { b.material.uniforms.uC.value.setRGB(mix(0.62, 0.45, nuit), mix(0.56, 0.5, nuit), mix(0.58, 0.58, nuit)); b.material.uniforms.uF.value = b.userData.f * mix(0.7, 1, nuit); });
    etat.exposition = mix(0.5, 1.0, nuit);
    rendu.shadowMap.needsUpdate = true;
    return etat;
  }
  return { regler, etat, astre, pret, LUNE };
}
