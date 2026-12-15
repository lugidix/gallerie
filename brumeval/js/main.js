// Brumeval : rendu, parcours caméra piloté par le défilement, raccords, interface.
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Sky } from 'three/addons/objects/Sky.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { gestionnaire, animes, panneaux, temps, reglerAniso, TABLEAUX } from './lib.js';
import { construireExterieur } from './exterieur.js';
import { construireInterieur, DECALAGE } from './interieur.js';
import { creerSon } from './son.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const borne = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const doux = (a, b, x) => { const t = borne((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const moinsDeMouvement = matchMedia('(prefers-reduced-motion: reduce)').matches;
const telephone = matchMedia('(pointer: coarse)').matches && Math.min(innerWidth, innerHeight) < 700;

// ---------- rendu ----------
const toile = $('#scene');
const rendu = new THREE.WebGLRenderer({ canvas: toile, antialias: false, powerPreference: 'high-performance' });
const dprMax = telephone ? 1 : Math.min(devicePixelRatio, 1.5);
let dpr = dprMax;
rendu.setPixelRatio(dpr);
rendu.setSize(innerWidth, innerHeight);
rendu.toneMapping = THREE.ACESFilmicToneMapping;
rendu.toneMappingExposure = 0.95;
rendu.shadowMap.enabled = true;
rendu.shadowMap.type = THREE.PCFSoftShadowMap;
reglerAniso(Math.min(8, rendu.capabilities.getMaxAnisotropy()));

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(innerWidth < innerHeight ? 62 : 50, innerWidth / innerHeight, 0.08, 1600);
const pmrem = new THREE.PMREMGenerator(rendu);

const ext = construireExterieur(scene, rendu);
const int = construireInterieur(scene);
$$('[data-compte="livres"]').forEach((e) => { e.textContent = int.livres.toLocaleString('fr-FR').replace(/\u202f/g, '\u00a0'); });

// ciels : lune (HDRI Poly Haven), intérieur (pièce neutre pour les reflets dorés), aube (ciel physique)
const envPiece = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
let cielNuit = null, envNuit = null;
new RGBELoader(gestionnaire).load('assets/hdri/moonrise.hdr', (t) => {
  t.mapping = THREE.EquirectangularReflectionMapping;
  cielNuit = t;
  envNuit = pmrem.fromEquirectangular(t).texture;
  etat = '';
});
const ciel = new Sky();
ciel.scale.setScalar(4000);
const u = ciel.material.uniforms;
u.turbidity.value = 3.2; u.rayleigh.value = 2.4; u.mieCoefficient.value = 0.0035; u.mieDirectionalG.value = 0.82;
const soleilDir = V(-40, 22, -260).normalize();
u.sunPosition.value.copy(soleilDir);
const sceneCiel = new THREE.Scene(); sceneCiel.add(ciel);
const envAube = pmrem.fromScene(sceneCiel).texture;
ciel.visible = false;
scene.add(ciel);
const brouillardNuit = new THREE.FogExp2(0x1d2430, 0.0085);
const brouillardAube = new THREE.FogExp2(0xcfb9a2, 0.0028);

// ---------- halo des lumières ----------
const compo = new EffectComposer(rendu);
compo.addPass(new RenderPass(scene, camera));
const halo = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.6, 0.55, 0.82);
compo.addPass(halo);
compo.addPass(new OutputPass());
compo.setPixelRatio(dpr);

// ---------- parcours : images clés [p, position, point regardé] ----------
const I = (x, y, z) => V(x, y, z).add(DECALAGE);
const { TZ, HAUT, ETAGE, angle0, nMarchesTour: nM } = int;
const spirale = [];
for (let j = 0; j <= 24; j++) {
  const i = (j / 24) * nM, a = angle0 + i * (Math.PI * 2 / 20), b = a + 2.3;
  const pas = (HAUT - ETAGE) / nM;
  spirale.push([0.735 + (j / 24) * 0.085, I(Math.cos(a) * 2.7, ETAGE + i * pas + 1.75, TZ + Math.sin(a) * 2.7), I(Math.cos(b) * 3.6, ETAGE + i * pas + 3.0, TZ + Math.sin(b) * 3.6)]);
}
const TRAJETS = [
  { de: 0, a: 0.27, monde: 'nuit', cles: [
    [0.000, V(0, 1.8, 162), V(0, 2.9, 140)],
    [0.022, V(0, 1.9, 150), V(0, 2.7, 128)],
    [0.046, V(0, 2.0, 137), V(0, 3.2, 100)],
    [0.075, V(1.0, 2.3, 104), V(0, 5, 40)],
    [0.100, V(-1.2, 3.0, 72), V(0, 7, 10)],
    [0.125, V(12, 8, 47), V(0, 9, 2)],
    [0.150, V(34, 15, 31), V(0, 10, -4)],
    [0.170, V(8, 24, 60), V(0, 10, 0)],
    [0.192, V(-32, 10, 33), V(-4, 10, 0)],
    [0.212, V(-9, 3.0, 17), V(0, 3.6, 4)],
    [0.230, V(0, 2.8, 12), V(0, 3.6, 2.5)],
    [0.250, V(0, 4.3, 5.6), V(0, 4.5, 2.6)],
    [0.270, V(0, 4.52, 3.05), V(0, 4.52, 2.4)],
  ] },
  { de: 0.27, a: 0.872, monde: 'dedans', cles: [
    [0.270, I(0, 1.7, 2.2), I(0, 2.8, -8)],
    [0.300, I(0, 1.75, -0.4), I(0, 3.4, -9)],
    [0.322, I(4.4, 1.8, -2.4), I(-8.8, 5.0, -4.0)],
    [0.342, I(-3.0, 2.2, -6.2), I(0, 8.3, -3.4)],
    [0.362, I(0, 1.75, -3.4), I(0, 5.2, -16)],
    [0.390, I(0, 4.45, -9.5), I(0, 7.0, -16.5)],
    [0.414, I(0, 7.25, -15.0), I(0, 7.4, -20)],
    [0.432, I(0, 7.2, -17.8), I(-3, 7.6, -25)],
    [0.456, I(3.2, 7.4, -21.5), I(-7.5, 7.8, -25)],
    [0.480, I(2.0, 11.2, -31), I(-4, 8, -20)],
    [0.503, I(5.0, 7.3, -27.5), I(-1, 6.5, -24.5)],
    [0.525, I(0, 7.2, -32.8), I(0, 7.4, -42)],
    [0.546, I(0, 7.3, -36.6), I(0, 9.5, -50)],
    [0.570, I(6.5, 7.6, -42), I(-11, 8.5, -46)],
    [0.595, I(-5.0, 8.4, -52), I(11, 9.5, -46)],
    [0.617, I(-4.4, 7.2, -41.8), I(-6.8, 6.4, -38.6)],
    [0.640, I(0, 7.2, -58.4), I(0, 7.4, -66)],
    [0.660, I(0, 7.0, -62.2), I(0, 8.5, -72)],
    [0.685, I(-3.6, 6.9, -68.6), I(3.6, 6.75, -71.8)],
    [0.705, I(2.5, 7.8, -75), I(-6, 9.5, -64)],
    [0.722, I(0, 7.15, -79.4), I(0, 7.4, -86)],
    ...spirale,
    [0.832, I(-1.2, 19.7, TZ + 3.0), I(2.6, 19.3, TZ + 1.4)],
    [0.845, I(-2.4, 19.6, TZ + 0.8), I(0, 23.2, TZ - 5.0)],
    [0.856, I(0, 19.0, TZ + 0.4), I(0, 19.1, TZ - 0.5)],
    [0.866, I(0, 18.75, TZ - 0.05), I(0, 19.43, TZ - 0.78)],
    [0.872, I(0, 18.9, TZ - 0.2), I(0, 19.6, TZ - 1.0)],
  ] },
  { de: 0.872, a: 1, monde: 'aube', cles: [
    [0.872, V(20.5, 30, -2), V(10, 14, -40)],
    [0.900, V(14, 24, -24), V(0, 2, -58)],
    [0.925, V(0, 15, -27), V(0, 0, -62)],
    [0.950, V(-16, 13, -46), V(2, 0, -74)],
    [0.975, V(-36, 14, -104), V(0, 5, -45)],
    [1.000, V(-60, 30, -150), V(0, 8, -22)],
  ] },
];
for (const t of TRAJETS) {
  t.P = new THREE.CatmullRomCurve3(t.cles.map((k) => k[1]), false, 'centripetal');
  t.L = new THREE.CatmullRomCurve3(t.cles.map((k) => k[2]), false, 'centripetal');
}
const _pos = V(), _vise = V();
function placer(p) {
  const t = TRAJETS.find((x) => p < x.a) || TRAJETS[TRAJETS.length - 1];
  const k = t.cles;
  let i = 0;
  while (i < k.length - 2 && p > k[i + 1][0]) i++;
  const f = borne((p - k[i][0]) / (k[i + 1][0] - k[i][0]));
  const uu = (i + f) / (k.length - 1);
  t.P.getPoint(uu, _pos); t.L.getPoint(uu, _vise);
  return t.monde;
}

// ---------- état du monde : nuit dehors, dedans, aube ----------
let etat = '';
function monde(m) {
  if (m === etat && (m !== 'nuit' || cielNuit)) return;
  etat = m;
  ext.groupe.visible = m !== 'dedans';
  int.groupe.visible = m === 'dedans';
  ciel.visible = m === 'aube';
  ext.aube(m === 'aube' ? 1 : 0);
  if (m === 'nuit') {
    scene.background = cielNuit; scene.backgroundIntensity = 0.42; scene.backgroundBlurriness = 0.0;
    scene.environment = envNuit; scene.environmentIntensity = 0.5; scene.fog = brouillardNuit;
    rendu.toneMappingExposure = 1.0; halo.strength = 0.65;
  } else if (m === 'dedans') {
    scene.background = new THREE.Color(0x05070c); scene.environment = envPiece; scene.environmentIntensity = 0.32; scene.fog = null;
    rendu.toneMappingExposure = 1.05; halo.strength = 0.55;
  } else {
    scene.background = null; scene.environment = envAube; scene.environmentIntensity = 0.85; scene.fog = brouillardAube;
    rendu.toneMappingExposure = 0.62; halo.strength = 0.35;
  }
  rendu.shadowMap.needsUpdate = true;
}

// ---------- défilement ----------
const visite = $('#visite');
let p = 0, pLisse = 0, finVisite = 1;
function mesurer() { finVisite = Math.max(1, visite.offsetHeight - innerHeight); }
function lireDefilement() { p = borne(scrollY / finVisite); }
addEventListener('scroll', lireDefilement, { passive: true });
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.fov = innerWidth < innerHeight ? 62 : 50; camera.updateProjectionMatrix();
  rendu.setSize(innerWidth, innerHeight); compo.setSize(innerWidth, innerHeight); mesurer(); lireDefilement();
});
mesurer();
const allerA = (q, doux = true) => scrollTo({ top: q * finVisite, behavior: doux && !moinsDeMouvement ? 'smooth' : 'auto' });

// arrêts : chaque texte a sa plage de p, fondu de 0,012 à l'entrée et à la sortie
const arrets = $$('.arret').map((el) => ({ el, de: +el.dataset.de, a: +el.dataset.a }));
const boutons = $$('.parcours button');
const centres = boutons.map((b) => +b.dataset.aller);
boutons.forEach((b) => b.addEventListener('click', () => allerA(+b.dataset.aller)));
const plein = $('.parcours-plein'), badge = $('.badge'), rail = $('.parcours-rail'), parcours = $('.parcours');
const heure = $('#heure');
const rBlason = $('#raccord-blason'), rLunette = $('#raccord-lunette'), svgBlason = $('#raccord-blason svg');

function majInterface(q) {
  for (const a of arrets) {
    const o = borne(Math.min((q - a.de) / 0.012, (a.a - q) / 0.012));
    a.el.style.opacity = o;
    a.el.style.transform = `translateY(${(1 - o) * 16}px)`;
    a.el.classList.toggle('vu', o > 0.02);
  }
  // position du badge : d'un point à l'autre, les points sont à espaces égaux
  let i = 0;
  while (i < centres.length - 2 && q > centres[i + 1]) i++;
  const f = borne((q - centres[i]) / (centres[i + 1] - centres[i]));
  const x = (i + f) / (centres.length - 1);
  plein.style.width = `${x * 100}%`;
  badge.style.left = `calc(${rail.offsetLeft}px + ${x * rail.offsetWidth}px)`;
  boutons.forEach((b, k) => { b.classList.toggle('passe', q >= centres[k] - 0.004); b.classList.toggle('ici', Math.abs(q - centres[k]) < 0.02); });
  const m = (1421 + q * 437) % 1440;
  heure.textContent = `${String(Math.floor(m / 60)).padStart(2, '0')} h ${String(Math.floor(m % 60)).padStart(2, '0')}`;
  // raccord par le blason (porte → hall)
  const ob = Math.min(doux(0.244, 0.26, q), 1 - doux(0.282, 0.298, q));
  rBlason.style.opacity = ob;
  svgBlason.style.transform = `scale(${0.5 + doux(0.244, 0.298, q) * 1.2})`;
  // raccord par la lunette (observatoire → aube) : un iris qui se ferme puis s'ouvre
  const fermeture = doux(0.852, 0.866, q), ouverture = doux(0.876, 0.896, q);
  const r = q < 0.871 ? 70 * (1 - fermeture) : 85 * ouverture;
  rLunette.style.opacity = q > 0.848 && q < 0.898 ? 1 : 0;
  rLunette.style.setProperty('--r', `${r}%`);
}

// ---------- pointeur : léger regard de côté ----------
let px = 0, py = 0, pxL = 0, pyL = 0;
addEventListener('pointermove', (e) => { px = (e.clientX / innerWidth) * 2 - 1; py = (e.clientY / innerHeight) * 2 - 1; }, { passive: true });

// ---------- visite automatique ----------
const btnAuto = $('#btn-auto');
let auto = false;
function basculerAuto(v) { auto = v; btnAuto.setAttribute('aria-pressed', v); btnAuto.setAttribute('aria-label', v ? 'Mettre la visite en pause' : 'Lancer la visite automatique'); }
btnAuto.addEventListener('click', () => basculerAuto(!auto));
for (const ev of ['wheel', 'touchstart', 'keydown']) addEventListener(ev, (e) => { if (auto && !(ev === 'keydown' && e.target === btnAuto)) basculerAuto(false); }, { passive: true });

// ---------- son ----------
const son = creerSon();
const btnSon = $('#btn-son');
function basculerSon(v) { son.activer(v); btnSon.setAttribute('aria-pressed', v); btnSon.setAttribute('aria-label', v ? 'Couper le son' : 'Activer le son'); }
btnSon.addEventListener('click', () => basculerSon(btnSon.getAttribute('aria-pressed') !== 'true'));

// ---------- intro ----------
const intro = $('#intro'), jauge = $('#jauge'), pct = $('#charge-pct');
gestionnaire.onProgress = (_u, n, total) => { const v = Math.round((n / total) * 100); jauge.style.width = v + '%'; pct.textContent = v; };
let pret = false;
gestionnaire.onLoad = () => {
  if (pret) return; pret = true;
  jauge.style.width = '100%'; pct.textContent = '100';
  $('#charge-texte').textContent = 'Les bougies sont allumées.';
  $('.intro-choix').hidden = false;
  $('[data-entrer="son"]').focus();
};
$$('[data-entrer]').forEach((b) => b.addEventListener('click', () => {
  intro.classList.add('parti');
  if (b.dataset.entrer === 'son') basculerSon(true);
  document.body.style.overflow = '';
}));
document.body.style.overflow = 'hidden';
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
scrollTo(0, 0);

// ---------- boucle ----------
const horloge = new THREE.Clock();
const _q = new THREE.Quaternion(), _wq = new THREE.Quaternion(), _wp = V(), _e = new THREE.Euler();
let durees = [], dernierAjust = 0;
function image() {
  requestAnimationFrame(image);
  const dt = Math.min(horloge.getDelta(), 0.05);
  const t = horloge.elapsedTime;
  temps.value = t;

  if (auto) { scrollBy(0, finVisite * dt / 170); if (p >= 0.999) basculerAuto(false); }
  // la caméra rattrape le défilement ; en mouvement réduit, elle saute d'arrêt en arrêt
  if (moinsDeMouvement) {
    const proche = centres.reduce((a, c) => (Math.abs(c - p) < Math.abs(a - p) ? c : a), 0);
    pLisse = p > 0.99 ? 1 : proche;
  } else pLisse += (p - pLisse) * (1 - Math.pow(0.0008, dt));
  if (Math.abs(p - pLisse) < 0.00002) pLisse = p;

  const dehors = scrollY > finVisite + innerHeight * 0.95;
  parcours.classList.toggle('cache', scrollY > finVisite + innerHeight * 0.3);
  majInterface(pLisse);
  son.maj(pLisse);
  if (dehors) return; // la visite est recouverte par les sections : on ne dessine plus

  monde(placer(pLisse));
  pxL += (px - pxL) * 0.04; pyL += (py - pyL) * 0.04;
  camera.position.copy(_pos);
  if (!moinsDeMouvement) camera.position.y += Math.sin(t * 0.7) * 0.015;
  camera.lookAt(_vise);
  if (!moinsDeMouvement) { camera.rotateY(-pxL * 0.045); camera.rotateX(-pyL * 0.03); }

  for (const f of animes) f(t, dt, camera);
  ext.maj(t, dt, camera, pLisse);
  if (int.groupe.visible) int.maj(t, dt, camera);
  // flammes : toujours debout, tournées vers la caméra
  for (const m of panneaux) {
    if (!m.parent) continue;
    m.getWorldPosition(_wp);
    if (_wp.distanceToSquared(camera.position) > 3600) continue;
    _e.set(0, Math.atan2(camera.position.x - _wp.x, camera.position.z - _wp.z), 0);
    _q.setFromEuler(_e);
    m.parent.getWorldQuaternion(_wq);
    m.quaternion.copy(_wq.invert().multiply(_q));
  }
  compo.render(dt);

  // qualité qui s'adapte : on baisse la définition si l'image ralentit
  durees.push(dt);
  if (t - dernierAjust > 2.5 && durees.length > 60) {
    const moy = durees.reduce((a, b) => a + b, 0) / durees.length;
    const ancien = dpr;
    if (moy > 0.028 && dpr > 0.75) dpr = Math.max(0.75, dpr - 0.25);
    else if (moy < 0.015 && dpr < dprMax) dpr = Math.min(dprMax, dpr + 0.25);
    if (dpr !== ancien) { rendu.setPixelRatio(dpr); compo.setPixelRatio(dpr); }
    durees = []; dernierAjust = t;
  }
}
monde('nuit');
requestAnimationFrame(image);

// ================= sections =================
// galerie des onze tableaux, avec leurs crédits
const OEUVRES = {
  maison_lune: ['Vieille maison anglaise au clair de lune', 'Hall, sous le palier'],
  aube: ['Knostrop Hall, petit matin', 'Hall, sous le palier'],
  crepuscule: ['Knostrop Old Hall au crépuscule', 'Hall, mur est'],
  dame_bleu: ['Portrait d\'une dame en bleu', 'Hall, mur ouest'],
  lady_alston: ['Lady Alston', 'Hall, mur ouest'],
  raeburn: ['Le révérend Robert Walker patinant', 'Hall, mur est'],
  kersting: ['Homme lisant à la lampe', 'Bibliothèque, au-dessus de la cheminée'],
  menzel: ['Le souper du bal', 'Salle de bal, mur du fond'],
  friedrich: ['Homme et femme contemplant la lune', 'Salle de bal, mur du fond'],
  manet: ['Dans la serre', 'Serre, sur le chevalet'],
  orrery: ['Le philosophe et l\'orrery', 'Observatoire'],
};
// les crédits viennent de Wikimedia : on échappe tout ce qui entre dans le HTML
const echap = (t) => String(t ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
fetch('assets/img/credits.json').then((r) => (r.ok ? r.json() : {})).catch(() => ({})).then((c) => {
  const mur = $('#mur');
  const loupe = $('#loupe');
  for (const [cle, [titre, lieu]] of Object.entries(OEUVRES)) {
    const info = c[cle] || {};
    const li = document.createElement('li');
    li.innerHTML = `<button type="button"><div class="cadre"><img loading="lazy" decoding="async" width="1280" height="${Math.round(1280 / TABLEAUX[cle])}" src="assets/img/${cle}.jpg" alt="${echap(titre)}, ${echap(info.auteur)}"></div><p class="legende"><b>${echap(titre)}</b><span>${echap(info.auteur)} · ${echap(lieu)}</span></p></button>`;
    li.querySelector('button').addEventListener('click', () => {
      $('#loupe-img').width = 1280; $('#loupe-img').height = Math.round(1280 / TABLEAUX[cle]); $('#loupe-img').src = `assets/img/${cle}.jpg`; $('#loupe-img').alt = titre;
      $('#loupe-titre').textContent = titre;
      $('#loupe-legende').textContent = `${info.auteur || ''} · ${info.licence || ''} · accroché : ${lieu.toLowerCase()}`;
      loupe.showModal();
    });
    mur.append(li);
  }
  $('#credits-tableaux').innerHTML = Object.keys(OEUVRES).map((k) => c[k] ? `<a href="${echap(c[k].source)}" rel="noopener" target="_blank">${echap(c[k].auteur)}, ${echap(OEUVRES[k][0])}</a>` : '').filter(Boolean).join(' ; ');
  loupe.addEventListener('click', (e) => { if (e.target === loupe || e.target.closest('[data-fermer]')) loupe.close(); });
});

// réservation : total en direct, erreurs à la charte, confirmation sans envoi
const form = $('#reserver');
const total = () => {
  const prix = +form.querySelector('[name=visite]:checked').value;
  const n = +form.nb.value || 1;
  const lanterne = form.lanterne.checked ? 4 : 0;
  $('#total').textContent = `${(prix + lanterne) * n} €`;
};
form.addEventListener('input', total); form.addEventListener('change', total);
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const champs = [[form.date, '#err-date', (v) => v.trim()], [form.nom, '#err-nom', (v) => v.trim()], [form.courriel, '#err-courriel', (v) => /^\S+@\S+\.\S+$/.test(v)]];
  let ok = true;
  for (const [el, err, test] of champs) {
    const bon = !!test(el.value);
    el.setAttribute('aria-invalid', String(!bon)); $(err).hidden = bon;
    if (!bon && ok) { el.focus(); ok = false; }
  }
  if (!ok) return;
  const c = $('#confirmation');
  c.hidden = false;
  c.textContent = `C'est noté : nuit du ${form.date.value}, entrée à ${form.creneau.selectedOptions[0].textContent}, ${form.nb.value} visiteur${+form.nb.value > 1 ? 's' : ''}, ${$('#total').textContent}. Le domaine est imaginaire : rien n'a été envoyé.`;
});
total();

// plan du domaine : vue du dessus, numéros cliquables
(() => {
  const X = (x) => 500 + x * 2.6, Y = (z) => 300 + z * 2.6;
  const reperes = [[0, 140], [0, 95], [14, 18], [0, 0.5], [0, -5], [-8, -9], [8, -9], [-14, -12], [20.5, -0.5], [0, -58]];
  const noms = ['Grille', 'Allée', 'Façade', 'Hall', 'Escalier', 'Bibliothèque', 'Salle de bal', 'Serre', 'Observatoire', 'Jardin'];
  const arbres = [];
  for (let z = 30; z <= 136; z += 8.6) arbres.push(`<circle cx="${X(-8.6)}" cy="${Y(z)}" r="5"/><circle cx="${X(8.6)}" cy="${Y(z)}" r="5"/>`);
  const buis = [];
  for (const sx of [-1, 1]) for (const [z0, z1] of [[-31, -55], [-61, -87]]) {
    const x0 = X(sx > 0 ? 4 : -30), w = 26 * 2.6, y0 = Y(z1), h = (z0 - z1) * 2.6;
    buis.push(`<rect x="${x0}" y="${y0}" width="${w}" height="${h}" rx="4"/><ellipse cx="${x0 + w / 2}" cy="${y0 + h / 2}" rx="${7.5 * 2.6 * 1.35}" ry="${7.5 * 2.6}"/>`);
  }
  $('#carte').innerHTML = `<svg viewBox="0 0 1000 690" role="img" aria-label="Plan du domaine de Brumeval, de la grille au lac">
    <defs><pattern id="hachure" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V6" stroke="#5b5f4f" stroke-width="1"/></pattern></defs>
    <rect x="0" y="0" width="1000" height="${Y(-95)}" fill="#2a3442"/>
    <path d="M0 ${Y(-95)} Q500 ${Y(-102)} 1000 ${Y(-95)}" stroke="#b9ae98" stroke-width=".8" fill="none"/>
    <text class="nom" x="500" y="${Y(-118)}" text-anchor="middle">le lac</text>
    <g fill="none" stroke="#b9ae98" stroke-width=".9">${buis.join('')}<circle cx="${X(0)}" cy="${Y(-58)}" r="${6.2 * 2.6}"/></g>
    <rect x="${X(-3)}" y="${Y(-93)}" width="${6 * 2.6}" height="${70 * 2.6}" fill="#3a382e"/>
    <rect x="${X(-25)}" y="${Y(-23)}" width="${50 * 2.6}" height="${7 * 2.6}" fill="#3a382e"/>
    <rect x="${X(-20)}" y="${Y(-16)}" width="${40 * 2.6}" height="${16 * 2.6}" fill="url(#hachure)" stroke="#ede3cf" stroke-width="1.2"/>
    <rect x="${X(-6)}" y="${Y(0)}" width="${12 * 2.6}" height="${7 * 2.6}" fill="#1d1b16" stroke="#ede3cf"/>
    <circle cx="${X(-20.5)}" cy="${Y(-0.5)}" r="${4.3 * 2.6}" fill="#1d1b16" stroke="#ede3cf" stroke-width="1.2"/>
    <circle cx="${X(20.5)}" cy="${Y(-0.5)}" r="${4.3 * 2.6}" fill="#1d1b16" stroke="#e9a94b" stroke-width="1.2"/>
    <circle cx="${X(0)}" cy="${Y(18)}" r="${16 * 2.6}" fill="#3a382e"/>
    <circle cx="${X(0)}" cy="${Y(18)}" r="${4.5 * 2.6}" fill="#2a3442" stroke="#b9ae98"/>
    <rect x="${X(-4.5)}" y="${Y(26)}" width="${9 * 2.6}" height="${114 * 2.6}" fill="#3a382e"/>
    <g fill="#5b5f4f">${arbres.join('')}</g>
    <path d="M0 ${Y(140)} H${X(-4)} M${X(4)} ${Y(140)} H1000" stroke="#b9ae98" stroke-width="3"/>
    <text class="nom" x="${X(30)}" y="${Y(-6)}">le manoir</text>
    <text class="nom" x="${X(14)}" y="${Y(80)}">allée des tilleuls</text>
    <text class="nom" x="${X(34)}" y="${Y(-70)}">parterre de broderie</text>
    ${reperes.map(([x, z], i) => `<g class="repere" tabindex="0" role="button" aria-label="Aller à l'arrêt ${i + 1} : ${noms[i]}" data-aller="${centres[i]}"><circle cx="${X(x)}" cy="${Y(z)}" r="15"/><text x="${X(x)}" y="${Y(z)}">${i + 1}</text></g>`).join('')}
  </svg>`;
  $$('#carte .repere').forEach((g) => {
    const go = () => allerA(+g.dataset.aller, false);
    g.addEventListener('click', go);
    g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
  });
})();
