// Maison des Orgues : rendu, préchargeur, routes (où mène chaque clic), visite guidée et visite libre.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { PIECES, DEHORS, CHAPITRES, NIVEAUX, piece, surface } from './plan.js';
import { svgNiveau } from './plans.js';
import { gestionnaire, reglerAniso, animes, panneaux, temps, flamme, particules } from './lib.js';
import { construireMaison, MAT } from './maison.js';
import { construirePaysage } from './paysage.js';
import { amenager } from './mobilier.js';
import { construireCiel, texteHeure } from './ciel.js';
import { poser as poserVisite, POSE, DEBUTS, chapitreA, ouverturePorte, vuePiece, dedans, verifierParcours } from './visite.js';
import { creerSon } from './son.js';
import { initPages, remplirFiche, montrerPlan, montrerReservation, montrerSansTroisD, brancherPiecesCliquables, typePhoto, srcPhoto } from './site.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const corps = document.body, racine = document.documentElement;
const moinsDeMouvement = matchMedia('(prefers-reduced-motion: reduce)').matches;
const telephone = matchMedia('(pointer: coarse)').matches && Math.min(innerWidth, innerHeight) < 700;
const lisse = (t) => t * t * (3 - 2 * t);
const enDouceur = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const nbsp = (s) => s.replace(/ /g, ' ');

// Le défilement porte la caméra : on ne laisse pas le navigateur le restaurer au rechargement.
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
scrollTo(0, 0);

// ================= pages et navigation (marchent aussi sans 3D) =================
let navigations = 0;   // nombre d'étapes faites dans le site : « fermer » revient en arrière seulement si on vient d'ici
let appliquerRoute = appliquerSans3D;
const aller = (h) => { if (location.hash === h) appliquerRoute(); else location.hash = h; };
initPages({ aller });

// ================= rendu =================
let rendu = null;
try {
  rendu = new THREE.WebGLRenderer({ canvas: $('#scene'), antialias: false, powerPreference: 'high-performance' });
} catch { rendu = null; }

if (!rendu) {
  corps.classList.add('sans-webgl');
  corps.dataset.etat = 'visite';
  montrerSansTroisD('La 3D n’a pas pu démarrer dans ce navigateur. Voici la même visite, en images.');
  addEventListener('hashchange', () => appliquerSans3D());
  appliquerSans3D();
} else {
  demarrer();
}

function demarrer() {
  const dprMax = telephone ? 1 : Math.min(devicePixelRatio, 1.25);
  let dpr = dprMax;
  rendu.setPixelRatio(dpr);
  rendu.setSize(innerWidth, innerHeight);
  rendu.toneMapping = THREE.ACESFilmicToneMapping;
  rendu.shadowMap.enabled = true;
  rendu.shadowMap.type = THREE.PCFSoftShadowMap;
  rendu.shadowMap.autoUpdate = false;
  reglerAniso(Math.min(8, rendu.capabilities.getMaxAnisotropy()));

  const scene = new THREE.Scene();
  // angle vertical : 64° en portrait, 52° en paysage ; au-delà de 2,05:1 l'angle horizontal reste à 90°,
  // celui des rendus Cycles, pour que la photo d'arrêt couvre aussi les écrans très larges
  const angleVertical = (l, h) => l < h ? 64 : Math.min(52, THREE.MathUtils.radToDeg(2 * Math.atan(h / l)));
  const camera = new THREE.PerspectiveCamera(angleVertical(innerWidth, innerHeight), innerWidth / innerHeight, 0.08, 7000);
  scene.add(camera);

  const paysage = construirePaysage(scene);
  const maison = construireMaison(scene);
  const mobilier = amenager(scene);
  const ciel = construireCiel(scene, rendu, { brumes: paysage.brumes, puyMat: paysage.puyMat });

  // flammes du poêle, poussière dorée dans le hall
  for (const p of maison.flammes) { const f = flamme(0.32 + Math.random() * 0.14, 2.4); f.position.copy(p); scene.add(f); }
  const poussiere = particules(160, new THREE.Box3(new THREE.Vector3(-2.3, 0.3, -6.6), new THREE.Vector3(2.3, 7.4, 6.6)), 0xffe2b0, 0.018, 0.05);
  scene.add(poussiere);

  // Le miroir du bassin ne reflète que la maison, le paysage et le ciel : le mobilier intérieur (173 des 240 maillages)
  // et la poussière du hall passent sur le calque 1, que sa caméra ne voit pas. La caméra de la visite et les ombres le voient.
  scene.getObjectByName('mobilier').traverse((o) => o.layers.set(1));
  poussiere.layers.set(1);
  camera.layers.enable(1);
  scene.traverse((o) => { if (o.isLight && o.shadow) o.shadow.camera.layers.enable(1); });

  // 10 lumières, réaffectées aux sources les plus proches de la caméra (pas de recompilation des matières)
  const LUMIERES = [...Array(10)].map(() => { const l = new THREE.PointLight(0xffc58a, 0, 10, 2); scene.add(l); return l; });
  const sources = maison.sources;
  function affecterLumieres() {
    const c = camera.position;
    const tri = sources.map((s) => [s, s.p.distanceToSquared(c)]).sort((a, b) => a[1] - b[1]).slice(0, LUMIERES.length);
    tri.forEach(([s], i) => { const l = LUMIERES[i]; l.position.copy(s.p); l.color.setHex(s.c); l.distance = s.d; l.userData.s = s; });
  }

  // halo
  // Le miroir du bassin redessine toute la scène : une image sur deux suffit, son reflet reste affiché entre-temps.
  const miroir = maison.groupe.getObjectByName('miroir');
  if (miroir) {
    const refleter = miroir.onBeforeRender; let tour = 0;
    miroir.onBeforeRender = function (...args) { if ((tour++ & 1) === 0) refleter.apply(this, args); };
  }

  const compo = new EffectComposer(rendu);
  compo.addPass(new RenderPass(scene, camera));
  const halo = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.5, 0.6, 0.86);
  compo.addPass(halo);
  compo.addPass(new OutputPass());
  compo.setPixelRatio(dpr);

  // visite libre
  const orbite = new OrbitControls(camera, rendu.domElement);
  orbite.enabled = false; orbite.enableDamping = true; orbite.dampingFactor = 0.08; orbite.enablePan = false;
  orbite.autoRotateSpeed = 0.35;
  const CENTRE = new THREE.Vector3(3, 3, 0), DEPART_LIBRE = new THREE.Vector3(30, 13, 42);
  let inactif = 0;
  orbite.addEventListener('start', () => { inactif = 0; orbite.autoRotate = false; });

  // ---------- état ----------
  const E = {
    mode: 'visite', p: 0, pL: 0, chap: -1, interieur: null, vol: null, intro: null, niveauForce: null,
    pos: new THREE.Vector3(), vis: new THREE.Vector3(), heure: 21, heureVers: null,
  };
  const son = creerSon();
  const voile = $('.voile-coupe');
  let voileFondu = 0;

  // ---------- photo à l'arrêt : quand on s'arrête sur un chapitre, le rendu Cycles du même cadrage prend le relais ----------
  const PHOTO_P = POSE;                           // chaque arrêt du rail est le cadrage photographié du chapitre
  const PHOTO_FOV = 64, PHOTO_RATIO = 1.6;         // cadrage des rendus Blender
  const photo = $('.photo-arret'), btnPhoto = $('.btn-photo'), badge = $('.photo-badge');
  const ph = { actif: localStorage.getItem('orgues-photo') !== 'non', chap: -1, attente: null, immobile: 0, cache: 1, aimante: false, couvre: true };
  btnPhoto.setAttribute('aria-pressed', String(ph.actif));
  btnPhoto.addEventListener('click', () => {
    ph.actif = !ph.actif; btnPhoto.setAttribute('aria-pressed', String(ph.actif));
    localStorage.setItem('orgues-photo', ph.actif ? 'oui' : 'non');
  });
  // même angle vertical que la caméra : la photo se superpose à la 3D au pixel près
  function placerPhoto() {
    const rad = THREE.MathUtils.degToRad;
    const h = innerHeight * Math.tan(rad(PHOTO_FOV / 2)) / Math.tan(rad(camera.fov / 2)), w = h * PHOTO_RATIO;
    photo.style.width = `${w}px`; photo.style.height = `${h}px`;
    ph.couvre = w >= innerWidth - 1;               // écran plus large que la photo : on garde la 3D
  }
  placerPhoto();
  function majPhoto(dt) {
    const i = chapitreA(E.pL), cible = PHOTO_P[i];
    const pose = Math.abs(pDefil() - E.pL) < 2e-4;
    const nuit = E.heure >= 20.25 && E.heure <= 24;
    const libre = E.mode === 'visite' && !E.intro && !corps.dataset.fiche && !corps.dataset.feuille && fin.hidden;
    // arrêt presque juste : on glisse jusqu'au cadrage exact, une seule fois, sans lutter contre la main
    if (!pose) ph.aimante = false;
    else if (libre && ph.actif && nuit && !ph.aimante && Math.abs(E.pL - cible) > 6e-4 && Math.abs(E.pL - cible) < 0.012) {
      ph.aimante = true; scrollTo({ top: cible * maxDefil(), behavior: moinsDeMouvement ? 'instant' : 'smooth' });
    }
    const arret = libre && ph.actif && nuit && ph.couvre && pose && Math.abs(E.pL - cible) < 6e-4;
    ph.immobile = arret ? ph.immobile + dt : 0;
    if (i !== ph.chap) { ph.chap = i; ph.attente = `assets/photo/${CHAPITRES[i].id}.webp`; }
    const montrer = ph.immobile > 0.35 && !ph.attente && photo.complete && photo.naturalWidth > 0;
    photo.classList.toggle('visible', montrer);
    corps.toggleAttribute('data-photo', montrer);
    ph.cache = montrer ? 0 : ph.cache + dt;
    // on ne change d'image qu'une fois l'ancienne effacée
    if (ph.attente && ph.cache > 0.3) {
      photo.src = ph.attente; ph.attente = null;
      badge.textContent = `Photo · ${typePhoto(CHAPITRES[i].id).replace('Rendu', 'rendu')}`;
    }
  }

  function regleHeure(h) {
    E.heure = h;
    const et = ciel.regler(h);
    rendu.toneMappingExposure = et.exposition;
    // la nuit, le plâtre des plafonds rayonne une lueur chaude : la maison se lit comme une lanterne de loin
    MAT.plafond.emissive.setHex(0xffbe8c);
    MAT.plafond.emissiveIntensity = 0.11 * et.lanterne;
    const t = texteHeure(h);
    $('[data-heure]').textContent = t; $('#sortie-heure').textContent = t;
    $('#curseur-heure').value = h;
    $('#curseur-heure').setAttribute('aria-valuetext', t);
  }
  regleHeure(21);

  // ---------- préchargeur : le plan du rez-de-chaussée s'encre ----------
  const sp = $('.seuil-plan');
  sp.innerHTML = svgNiveau('rdc');
  const traits = $$(':is(.mur, .vitre, .montant, .garde, .marche, .debat, .vantail, .tableau, .mur-fin)', sp);
  traits.forEach((t, i) => { t.setAttribute('pathLength', '1'); t.style.setProperty('--d', (i / traits.length).toFixed(3)); });
  corps.dataset.etat = 'chargement';
  let charge = 0;
  const QUOI = [[/tex\//, 'Chargement des matières : basalte, béton, chêne fumé'], [/mod\//, 'Chargement du mobilier'], [/hdri\//, 'Chargement du ciel de nuit']];
  gestionnaire.onProgress = (url, n, total) => {
    charge = Math.max(charge, n / total);
    sp.style.setProperty('--P', charge.toFixed(3));
    $('.seuil-barre').style.setProperty('--p', charge.toFixed(3));
    $('.seuil-pc').textContent = `${Math.round(charge * 100)} %`;
    const q = QUOI.find(([r]) => r.test(url)); if (q) $('.seuil-quoi').textContent = q[1];
  };
  let pret = false;
  const finirChargement = async () => {
    if (pret) return; pret = true;
    sp.style.setProperty('--P', 1);
    $('.seuil-quoi').textContent = 'Préparation de la lumière';
    regleHeure(E.heure);
    poserVisite(0, E.pos, E.vis); camera.position.copy(E.pos); camera.lookAt(E.vis);
    affecterLumieres();
    try { await rendu.compileAsync(scene, camera); } catch { /* compilation au premier rendu */ }
    rendu.shadowMap.needsUpdate = true;
    $('.seuil-charge').hidden = true;
    $('.seuil-choix').hidden = false;
    corps.dataset.etat = 'seuil';
    $('[data-entrer="silence"]').focus({ preventScroll: true });
  };
  gestionnaire.onLoad = () => ciel.pret.then(finirChargement);
  setTimeout(finirChargement, 30000);   // un fichier bloqué ne doit pas fermer la porte

  // ---------- entrée : la maison s'extrude depuis le plan, puis la caméra rejoint la cour ----------
  $$('[data-entrer]').forEach((b) => b.addEventListener('click', () => entrer(b.dataset.entrer === 'son')));
  function entrer(avecSon) {
    if (avecSon) basculerSon(true);
    const cible = location.hash && !/^#\/?$/.test(location.hash) ? location.hash : '#/visite';
    corps.dataset.etat = 'intro';
    if (/^#\/visite(\/arrivee)?$/.test(cible) && !moinsDeMouvement) {
      E.intro = { t0: performance.now(), D: 5200 };
      maison.groupe.scale.y = 0.001; mobilier.groupe.visible = false;
    }
    if (location.hash !== cible) history.replaceState(null, '', cible);
    appliquer();
    if (!E.intro) corps.dataset.etat = 'visite';
  }
  // plongée oblique depuis le sud, nord en haut comme sur le plan du seuil : l'extrusion se lit en perspective
  const DESSUS = new THREE.Vector3(3, 62, 30);
  function avancerIntro(now) {
    const k = Math.min(1, (now - E.intro.t0) / E.intro.D);
    const ext = lisse(Math.min(1, k / 0.42));               // 0 → 0,42 : la maison sort du plan
    maison.groupe.scale.y = Math.max(0.001, ext);
    mobilier.groupe.visible = ext > 0.95;
    const vol = enDouceur(Math.min(1, Math.max(0, (k - 0.3) / 0.7)));   // 0,3 → 1 : on rejoint la première image
    poserVisite(E.pL, E.pos, E.vis);
    camera.up.set(0, 0, -1).lerp(new THREE.Vector3(0, 1, 0), vol).normalize();
    camera.position.lerpVectors(DESSUS, E.pos, vol);
    camera.lookAt(new THREE.Vector3(3, 0, 0).lerp(E.vis, vol));
    rendu.shadowMap.needsUpdate = true;
    if (k >= 1) finirIntro();
  }
  function finirIntro() {
    E.intro = null; maison.groupe.scale.y = 1; mobilier.groupe.visible = true; camera.up.set(0, 1, 0);
    corps.dataset.etat = 'visite'; rendu.shadowMap.needsUpdate = true;
  }
  // un geste pendant l'intro la termine
  ['wheel', 'keydown', 'pointerdown', 'touchstart'].forEach((t) => addEventListener(t, () => { if (E.intro && performance.now() - E.intro.t0 > 400) finirIntro(); }, { passive: true }));

  // ---------- défilement → p ----------
  const maxDefil = () => Math.max(1, racine.scrollHeight - innerHeight);
  const pDefil = () => Math.min(1, Math.max(0, scrollY / maxDefil()));
  // p imposé : « Recommencer » repart du portail, avant l'arrêt photographié de l'arrivée
  function allerChapitre(i, doux = true, p = POSE[Math.max(0, Math.min(CHAPITRES.length - 1, i))]) {
    const y = p * maxDefil();
    if (!doux || moinsDeMouvement || Math.abs(p - E.pL) > 0.14) fondu(() => { scrollTo({ top: y, behavior: 'instant' }); E.pL = p; });
    else scrollTo({ top: y, behavior: 'smooth' });
  }

  // ---------- raccord en fondu au noir ----------
  function fondu(milieu, duree = moinsDeMouvement ? 0 : 650) {
    if (!duree) { milieu(); return; }
    const t0 = performance.now();
    let fait = false;
    const pas = (t) => {
      const k = (t - t0) / duree;
      voileFondu = k < 0.45 ? lisse(k / 0.45) : 1 - lisse(Math.min(1, (k - 0.45) / 0.55));
      if (k >= 0.45 && !fait) { fait = true; milieu(); }
      if (k < 1) requestAnimationFrame(pas); else voileFondu = 0;
    };
    requestAnimationFrame(pas);
  }

  // ---------- vols de caméra (visite libre) ----------
  function volVers(pos, vis, { interieur = false } = {}) {
    const fin = () => {
      camera.position.copy(pos); camera.up.set(0, 1, 0);
      if (interieur) { orbite.target.copy(pos).addScaledVector(vis.clone().sub(pos).normalize(), 0.05); }
      else orbite.target.copy(vis);
      regleOrbite(interieur); orbite.update(); E.vol = null;
    };
    const loin = camera.position.distanceTo(pos) > 4;
    if (moinsDeMouvement || interieur || dedans(camera.position) || dedans(pos)) { E.vol = null; if (loin) fondu(fin); else fin(); return; }
    E.vol = { t0: performance.now(), D: 1700, p0: camera.position.clone(), v0: orbite.target.clone(), p1: pos.clone(), v1: vis.clone(), fin };
  }
  function regleOrbite(interieur) {
    E.interieur = interieur;
    orbite.enableZoom = !interieur;
    orbite.minDistance = interieur ? 0.01 : 12; orbite.maxDistance = interieur ? 0.2 : 170;
    orbite.maxPolarAngle = interieur ? Math.PI * 0.86 : 1.47; orbite.minPolarAngle = interieur ? Math.PI * 0.14 : 0.15;
    orbite.rotateSpeed = interieur ? -0.35 : 0.6;   // dedans, on fait tourner le regard, pas la maison
    $('#libre-aide p').textContent = interieur ? 'Glisser pour regarder autour · cliquer une autre pièce pour y aller' : 'Glisser pour tourner · molette ou pincer pour approcher · cliquer une pièce pour y entrer';
  }

  // ================= routes : chaque adresse = un état du site =================
  function appliquer() {
    const brut = location.hash.replace(/^#\/?/, '');
    const [chemin, requete = ''] = brut.split('?');
    const [route, arg] = chemin.split('/');
    const params = new URLSearchParams(requete);
    fermerMenu(); fermerHeure();
    if (corps.dataset.etat === 'chargement' || corps.dataset.etat === 'seuil') {   // on entre d'abord par le seuil…
      if (route !== 'sans-3d') return;
      corps.dataset.etat = 'visite';                                               // …sauf pour la visite en images
    }

    const feuilles = { plans: '#f-plans', maison: '#f-maison', photos: '#f-photos', suites: '#f-suites', reserver: '#f-reserver', credits: '#f-credits' };
    let feuille = null, fiche = false;
    if (!route || route === 'visite') modeVisite(arg);
    else if (route === 'libre') modeLibre(arg);
    else if (route === 'piece' && piece(arg)) { fiche = true; ouvrirFiche(arg); }
    else if (route === 'fin') { modeVisite(); scrollTo({ top: maxDefil(), behavior: 'instant' }); E.pL = 1; }
    else if (route === 'sans-3d') { corps.classList.add('sans-webgl'); montrerSansTroisD('Vous avez choisi la visite sans 3D. <a class="lien-discret" href="#/visite">Revenir à la visite en 3D</a>'); }
    else if (feuilles[route]) {
      feuille = feuilles[route];
      if (route === 'plans') montrerPlan(arg);
      if (route === 'reserver') { const e = montrerReservation(arg, params); if (e !== (arg || 'dates')) { history.replaceState(null, '', `#/reserver/${e}`); } }
    } else { feuille = '#f-404'; $('[data-adresse]').textContent = location.hash; }

    if (route !== 'sans-3d' && corps.classList.contains('sans-webgl')) corps.classList.remove('sans-webgl');
    $('#sans3d').hidden = route !== 'sans-3d';
    // une seule feuille ouverte à la fois
    $$('.feuille').forEach((f) => { f.hidden = `#${f.id}` !== feuille; });
    if (feuille) { corps.dataset.feuille = feuille.slice(3); const f = $(feuille); if (!f.contains(document.activeElement)) f.focus({ preventScroll: true }); }
    else delete corps.dataset.feuille;
    if (!fiche) { $('#fiche').hidden = true; delete corps.dataset.fiche; }
    racine.style.overflow = (feuille || E.mode !== 'visite') ? 'hidden' : '';
    $$('.mode [data-mode]').forEach((a) => a.setAttribute('aria-current', a.dataset.mode === E.mode && !feuille ? 'true' : 'false'));
    $('#libre-aide').hidden = E.mode !== 'libre';
  }
  function modeVisite(chapId) {
    const venaitDeLibre = E.mode !== 'visite';
    E.mode = 'visite'; corps.dataset.mode = 'visite'; orbite.enabled = false; orbite.autoRotate = false; E.vol = null;
    racine.style.overflow = '';
    const i = CHAPITRES.findIndex((c) => c.id === chapId);
    if (i >= 0 && chapitreA(pDefil()) !== i) allerChapitre(i, false);
    else if (venaitDeLibre) fondu(() => { E.pL = pDefil(); });
  }
  function modeLibre(id) {
    const depuisVisite = E.mode !== 'libre';
    E.mode = 'libre'; corps.dataset.mode = 'libre'; orbite.enabled = true; inactif = 0;
    if (id && piece(id)) {
      const v = vuePiece(id);
      E.niveauForce = null;
      if (depuisVisite) orbite.target.copy(E.vis);
      volVers(v.pos, v.vis, { interieur: true });
    } else {
      if (depuisVisite) { orbite.target.copy(E.vis); }
      if (depuisVisite || E.interieur) volVers(DEPART_LIBRE, CENTRE);
    }
  }
  function ouvrirFiche(id) {
    remplirFiche(id);
    const f = $('#fiche'); f.hidden = false; corps.dataset.fiche = id;
    // en visite guidée, la fiche de la pièce où l'on est ne déplace pas la caméra
    const ici = E.mode === 'visite' && CHAPITRES[chapitreA(E.pL)]?.piece === id;
    if (!ici) modeLibre(id);
    f.focus({ preventScroll: true });
    marquerMiniplan(id);
  }
  function retour() {
    if (navigations > 0) history.back();
    else aller(E.mode === 'libre' ? '#/libre' : '#/visite');
  }
  appliquerRoute = appliquer;
  if (/^#\/sans-3d/.test(location.hash)) appliquer();   // la visite en images n'attend pas la 3D
  addEventListener('hashchange', () => { navigations++; appliquer(); });
  $$('[data-fermer]').forEach((b) => b.addEventListener('click', (e) => { e.preventDefault(); retour(); }));
  $('[data-f-aller]').addEventListener('click', () => aller(`#/libre/${corps.dataset.fiche}`));

  // ---------- chapitre, rail, fin ----------
  const rail = $('#rail ol');
  rail.innerHTML = CHAPITRES.map((c, i) => `<li><button type="button" data-chap="${i}" aria-label="${String(i + 1).padStart(2, '0')}, ${c.sur}"><span>${c.sur}</span></button></li>`).join('');
  rail.addEventListener('click', (e) => { const b = e.target.closest('[data-chap]'); if (b) allerChapitre(+b.dataset.chap); });
  // sur téléphone, dix segments de 37 px sont trop étroits pour le doigt : le rail n'y est qu'une barre de progression,
  // et l'on passe d'une pièce à l'autre avec les deux boutons de la carte
  const etroit = matchMedia('(max-width: 760px)');
  const majRail = () => { rail.parentElement.inert = etroit.matches; };
  etroit.addEventListener('change', majRail); majRail();
  const carte = $('#chapitre');
  carte.addEventListener('click', (e) => { const b = e.target.closest('[data-chap-pas]'); if (b) allerChapitre(chapitreA(E.pL) + +b.dataset.chapPas); });
  function majChapitre(i) {
    if (i === E.chap) return;
    E.chap = i;
    const c = CHAPITRES[i], p = piece(c.piece);
    $$('button', rail).forEach((b, k) => { b.toggleAttribute('aria-current', k === i); if (k === i) b.setAttribute('aria-current', 'step'); b.classList.toggle('passe', k < i); });
    $('[data-chap-pas="-1"]', carte).disabled = i === 0;
    $('[data-chap-pas="1"]', carte).disabled = i === CHAPITRES.length - 1;
    carte.classList.add('change');
    setTimeout(() => {
      $('[data-num]', carte).textContent = String(i + 1).padStart(2, '0');
      $('[data-niveau]', carte).textContent = DEHORS.includes(p) ? 'Dehors' : NIVEAUX[p.niveau].nom;
      $('[data-titre]', carte).textContent = c.titre;
      const bp = $('.chapitre-photo', carte);
      bp.dataset.photoOuvrir = c.id; bp.setAttribute('aria-label', `Agrandir la photo : ${c.sur}`);
      $('img', bp).src = srcPhoto(c.id, true);
      $('[data-photo-type]', bp).textContent = typePhoto(c.id);
      $('[data-texte]', carte).textContent = p.texte;
      const d = [`${nbsp(surface(p.r).toLocaleString('fr-FR', { maximumFractionDigits: 1 }))} m²`];
      if (p.h) d.push(`h ${nbsp(p.h.toLocaleString('fr-FR', { minimumFractionDigits: 2 }))} m`);
      if (p.sol) d.push(p.sol);
      $('[data-donnees]', carte).textContent = d.join(' · ');
      const lien = $('[data-fiche]', carte); lien.href = `#/piece/${p.id}`; lien.textContent = `Ouvrir la fiche · ${p.nom}`;
      const r = $('[data-reserver-suite]', carte); r.hidden = !p.suite; if (p.suite) r.href = `#/reserver/dates?suite=${p.id}`;
      carte.classList.remove('change');
    }, moinsDeMouvement ? 0 : 180);
    if (E.mode === 'visite' && !corps.dataset.feuille && !corps.dataset.fiche && corps.dataset.etat === 'visite') history.replaceState(null, '', `#/visite/${c.id}`);
  }
  const fin = $('#fin');
  $('[data-partager]').addEventListener('click', async () => {
    const url = location.href.split('#')[0] + '#/visite';
    try { await navigator.clipboard.writeText(url); $('.fin-statut').textContent = 'Lien copié. Il ouvre la visite depuis la cour.'; }
    catch { $('.fin-statut').textContent = `Copiez ce lien : ${url}`; }
  });
  $('[data-recommencer]').addEventListener('click', () => { allerChapitre(0, false, 0); });

  // ---------- mini-plan ----------
  const mp = $('.miniplan-svg');
  let mpNiveau = null, mpCam = null, mpCone = null;
  function dessinerMiniplan(niv) {
    if (niv === mpNiveau) return;
    mpNiveau = niv;
    mp.innerHTML = svgNiveau(niv);
    const svg = mp.querySelector('svg');
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.innerHTML = '<path class="camera-cone"/><circle class="camera" r="0.9"/>';
    svg.append(g); mpCone = g.firstChild; mpCam = g.lastChild;
    $$('.miniplan-onglets [data-niv]').forEach((b) => b.setAttribute('aria-selected', b.dataset.niv === niv));
    marquerMiniplan(corps.dataset.fiche);
  }
  function marquerMiniplan(id) { $$('.piece', mp).forEach((g) => g.classList.toggle('actif', g.dataset.id === id)); }
  brancherPiecesCliquables(mp, (id) => aller(`#/libre/${id}`));
  $$('.miniplan-onglets [data-niv]').forEach((b) => b.addEventListener('click', () => { E.niveauForce = b.dataset.niv; dessinerMiniplan(b.dataset.niv); majReperes(); }));
  const niveauCamera = (c) => (c.y > 9.2 && c.x > -10.5 && c.x < 30.5 && c.z > -6.5 && c.z < 6.5 ? 'toit' : c.y > 5.2 && c.y < 9.2 && dedans(c) ? 'etage' : 'rdc');
  const _dir = new THREE.Vector3();
  function majMiniplan() {
    dessinerMiniplan(E.niveauForce || niveauCamera(camera.position));
    const c = camera.position; camera.getWorldDirection(_dir);
    const a = Math.atan2(_dir.z, _dir.x), r = 9, o = 0.55;
    mpCam.setAttribute('cx', c.x.toFixed(2)); mpCam.setAttribute('cy', c.z.toFixed(2));
    mpCone.setAttribute('d', `M${c.x.toFixed(2)} ${c.z.toFixed(2)} L${(c.x + Math.cos(a - o) * r).toFixed(2)} ${(c.z + Math.sin(a - o) * r).toFixed(2)} L${(c.x + Math.cos(a + o) * r).toFixed(2)} ${(c.z + Math.sin(a + o) * r).toFixed(2)}Z`);
  }

  // ---------- repères de la visite libre ----------
  const reperes = $('#reperes');
  let listeReperes = [];
  function majReperes() {
    const niv = E.niveauForce || (E.interieur ? niveauCamera(camera.position) : 'rdc');
    const pieces = [...PIECES.filter((p) => p.niveau === niv), ...(niv === 'rdc' ? DEHORS : [])];
    if (reperes.dataset.niv === niv) return;
    reperes.dataset.niv = niv;
    reperes.innerHTML = pieces.map((p) => `<a class="repere" href="#/libre/${p.id}" data-id="${p.id}">${p.nom}</a>`).join('');
    listeReperes = pieces.map((p) => {
      const y = (NIVEAUX[p.niveau]?.y ?? 0) + (p.id === 'orgues' ? -4 : 1.4);
      return { el: reperes.querySelector(`[data-id="${p.id}"]`), v: new THREE.Vector3((p.r[0] + p.r[2]) / 2, y, (p.r[1] + p.r[3]) / 2) };
    });
  }
  const _p = new THREE.Vector3();
  // Les étiquettes les plus proches passent d'abord ; une étiquette qui en chevaucherait une autre se masque.
  const poses = [];
  function placerReperes() {
    for (const r of listeReperes) { r.d = camera.position.distanceTo(r.v); r.l ??= r.el.offsetWidth || 110; }
    listeReperes.sort((a, b) => a.d - b.d);
    poses.length = 0;
    for (const r of listeReperes) {
      _p.copy(r.v).project(camera);
      let visible = _p.z < 1 && Math.abs(_p.x) < 0.95 && Math.abs(_p.y) < 0.9 && r.d > 1.5 && r.d < 150;
      const x = (_p.x + 1) / 2 * innerWidth, y = (1 - _p.y) / 2 * innerHeight;
      if (visible) {
        const boite = [x - r.l / 2 - 4, y - 18, x + r.l / 2 + 4, y + 18];
        visible = boite[0] > 4 && boite[2] < innerWidth - 4 && !poses.some((q) => boite[0] < q[2] && boite[2] > q[0] && boite[1] < q[3] && boite[3] > q[1]);
        if (visible) poses.push(boite);
      }
      r.el.toggleAttribute('data-cache', !visible);
      r.el.tabIndex = visible ? 0 : -1;
      if (visible) { r.el.style.setProperty('--x', `${x.toFixed(1)}px`); r.el.style.setProperty('--y', `${y.toFixed(1)}px`); }
    }
  }
  $('[data-recentrer]').addEventListener('click', () => aller('#/libre'));

  // ---------- menu, heure, son ----------
  const btnMenu = $('.btn-menu'), menu = $('#menu');
  btnMenu.addEventListener('click', () => (menu.hidden ? ouvrirMenu() : fermerMenu()));
  function ouvrirMenu() { menu.hidden = false; btnMenu.setAttribute('aria-expanded', 'true'); btnMenu.textContent = 'Fermer'; menu.querySelector('a').focus(); }
  function fermerMenu(rendreFocus = false) { if (menu.hidden) return; menu.hidden = true; btnMenu.setAttribute('aria-expanded', 'false'); btnMenu.textContent = 'Menu'; if (rendreFocus) btnMenu.focus(); }
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) fermerMenu(); });

  const btnHeure = $('.btn-heure'), popHeure = $('#heure-pop');
  btnHeure.addEventListener('click', () => (popHeure.hidden ? ouvrirHeure() : fermerHeure()));
  function ouvrirHeure() { popHeure.hidden = false; btnHeure.setAttribute('aria-expanded', 'true'); $('#curseur-heure').focus(); }
  function fermerHeure(rendreFocus = false) { if (popHeure.hidden) return; popHeure.hidden = true; btnHeure.setAttribute('aria-expanded', 'false'); if (rendreFocus) btnHeure.focus(); }
  $('#curseur-heure').addEventListener('input', (e) => { E.heureVers = null; regleHeure(+e.target.value); });
  $$('[data-heure-preset]').forEach((b) => b.addEventListener('click', () => {
    const h = +b.dataset.heurePreset;
    if (moinsDeMouvement) regleHeure(h); else E.heureVers = { de: E.heure, a: h, t0: performance.now() };
  }));
  addEventListener('pointerdown', (e) => {
    if (!popHeure.hidden && !e.target.closest('.heure')) fermerHeure();
  });

  const btnSon = $('.btn-son');
  function basculerSon(on) {
    const actif = son.basculer(on);
    btnSon.setAttribute('aria-pressed', actif);
    btnSon.querySelector('use').setAttribute('href', actif ? '#i-son' : '#i-muet');
    btnSon.querySelector('.vh').textContent = actif ? 'Couper le son' : 'Activer le son';
  }
  btnSon.addEventListener('click', () => basculerSon());

  // ---------- clavier ----------
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key, cible = e.target.closest ? e.target : document.body;
    // le calendrier et les listes ouvertes gèrent leur propre Échap
    if (cible.closest('.cm-cal, .cm-liste') || cible.matches('input[aria-expanded="true"], button[aria-haspopup][aria-expanded="true"]:not(.btn-menu, .btn-heure)')) return;
    if (k !== 'Escape' && cible.closest('input, textarea, select, [contenteditable]')) return;
    if (k === 'Escape') {
      if (!popHeure.hidden) return fermerHeure(true);
      if (!menu.hidden) return fermerMenu(true);
      if (corps.dataset.fiche || corps.dataset.feuille) return retour();
      return;
    }
    if (corps.dataset.etat !== 'visite' || corps.dataset.feuille) return;
    if ((k === 'ArrowRight' || k === 'ArrowLeft') && E.mode === 'visite' && !corps.dataset.fiche) { e.preventDefault(); allerChapitre(chapitreA(E.pL) + (k === 'ArrowRight' ? 1 : -1)); }
    else if (k === 'l' || k === 'L') aller(E.mode === 'libre' ? '#/visite' : '#/libre');
    else if ((k === 'r' || k === 'R') && E.mode === 'libre') aller('#/libre');
    else if (k === 'h' || k === 'H') (popHeure.hidden ? ouvrirHeure() : fermerHeure(true));
    else if (k === 's' || k === 'S') basculerSon();
    else if (k === 'm' || k === 'M') (menu.hidden ? ouvrirMenu() : fermerMenu(true));
  });

  // ---------- taille ----------
  // le parcours mesure 1200vh : quand la fenêtre change de taille, le navigateur garde la position en pixels
  // et la caméra sauterait dans une autre pièce ; on garde la même fraction du parcours
  let maxConnu = maxDefil();
  addEventListener('resize', () => {
    const p = Math.min(1, scrollY / maxConnu);
    maxConnu = maxDefil();
    if (E.mode === 'visite' && !E.intro) scrollTo({ top: p * maxConnu, behavior: 'instant' });
    camera.aspect = innerWidth / innerHeight; camera.fov = angleVertical(innerWidth, innerHeight); camera.updateProjectionMatrix();
    placerPhoto();
    rendu.setSize(innerWidth, innerHeight); compo.setSize(innerWidth, innerHeight);
  });

  // ================= boucle =================
  let avant = performance.now(), image = 0, durees = [], dernierAjust = 0, porteAvant = -1;
  const _v = new THREE.Vector3();
  function boucle(now) {
    requestAnimationFrame(boucle);
    const dt = Math.min(0.1, (now - avant) / 1000); avant = now;
    temps.value += dt; image++;
    // une feuille couvre l'écran : on ne redessine la maison qu'une image sur quatre
    if (corps.dataset.feuille && image % 4) return;
    if (corps.dataset.etat === 'chargement' || corps.classList.contains('sans-webgl')) return;

    if (E.heureVers) {
      const k = Math.min(1, (now - E.heureVers.t0) / 1400);
      regleHeure(E.heureVers.de + (E.heureVers.a - E.heureVers.de) * enDouceur(k));
      if (k >= 1) E.heureVers = null;
    }

    let voileVisite = 0;
    if (E.intro) avancerIntro(now);
    else if (E.mode === 'visite') {
      const p = pDefil();
      E.pL += (p - E.pL) * (1 - Math.exp(-dt * (moinsDeMouvement ? 12 : 4.5)));
      if (Math.abs(p - E.pL) < 1e-5) E.pL = p;
      voileVisite = poserVisite(E.pL, E.pos, E.vis);
      camera.position.copy(E.pos); camera.lookAt(E.vis);
      maison.ouverturePorte.v = ouverturePorte(E.pL);
      majChapitre(chapitreA(E.pL));
      const aLaFin = E.pL > 0.985;
      if (aLaFin !== !fin.hidden) { fin.hidden = !aLaFin; corps.toggleAttribute('data-fin', aLaFin); }
    } else {
      maison.ouverturePorte.v = 1;
      if (E.vol) {
        const k = Math.min(1, (now - E.vol.t0) / E.vol.D), e = enDouceur(k);
        camera.position.lerpVectors(E.vol.p0, E.vol.p1, e);
        // on passe un peu plus haut au milieu du vol, pour ne pas raser la maison
        camera.position.y += Math.sin(e * Math.PI) * 10;
        orbite.target.lerpVectors(E.vol.v0, E.vol.v1, e);
        camera.lookAt(orbite.target);
        if (k >= 1) E.vol.fin();
      } else {
        inactif += dt;
        if (!E.interieur && inactif > 8 && !orbite.autoRotate) orbite.autoRotate = true;
        orbite.update(dt);
      }
      majReperes(); placerReperes();
    }
    majPhoto(dt);
    voile.style.opacity = Math.max(voileVisite, voileFondu).toFixed(3);

    // vivant : flammes face à la caméra, lumières réaffectées, feu qui vacille
    for (const f of panneaux) { f.getWorldPosition(_v); f.rotation.y = Math.atan2(camera.position.x - _v.x, camera.position.z - _v.z); }
    for (const fn of animes) fn(temps.value, dt);
    if (image % 12 === 0) affecterLumieres();
    const lanterne = ciel.etat.lanterne;
    for (const l of LUMIERES) {
      const s = l.userData.s; if (!s) continue;
      l.intensity = s.i * lanterne * (s.feu ? 0.82 + 0.18 * Math.sin(temps.value * 13 + Math.sin(temps.value * 7.3) * 2) : 1);
    }
    if (image % 6 === 0) { majMiniplan(); son.doser(camera.position, ciel.etat.nuit); }
    // la porte pivote : ses ombres suivent une image sur trois, puis une dernière fois à l'arrêt
    const vPorte = maison.ouverturePorte.v;
    if (vPorte !== porteAvant && (image % 3 === 0 || vPorte === 0 || vPorte === 1)) { rendu.shadowMap.needsUpdate = true; porteAvant = vPorte; }

    compo.render(dt);

    // définition qui s'adapte : on baisse si l'image ralentit, on remonte si elle est large
    // une page cachée ou un à-coup (onglet en veille, chargement) ne dit rien de la vitesse du rendu
    if (!document.hidden && dt < 0.09) durees.push(dt);
    if (now - dernierAjust > 2500 && durees.length > 60) {
      const moy = durees.reduce((a, b) => a + b, 0) / durees.length, ancien = dpr;
      if (moy > 0.021 && dpr > 0.7) dpr = Math.max(0.7, dpr - 0.15);
      else if (moy < 0.015 && dpr < dprMax) dpr = Math.min(dprMax, dpr + 0.2);
      if (dpr !== ancien) { rendu.setPixelRatio(dpr); compo.setPixelRatio(dpr); }
      durees = []; dernierAjust = now;
    }
  }
  requestAnimationFrame(boucle);

  // outils de vérification, seulement avec ?dev dans l'adresse
  if (new URLSearchParams(location.search).has('dev')) {
    window.orgues = {
      verifierParcours, E, camera, rendu, scene, compo, poserVisite, sources,
      image(l, h, type = 'image/jpeg') {
        const ancien = [innerWidth, innerHeight];
        rendu.setPixelRatio(1); rendu.setSize(l, h, false); compo.setPixelRatio(1); compo.setSize(l, h);
        camera.aspect = l / h; camera.updateProjectionMatrix();
        compo.render(0.016); compo.render(0.016);
        const url = rendu.domElement.toDataURL(type, 0.9);
        rendu.setSize(...ancien); compo.setSize(...ancien); rendu.setPixelRatio(dpr); compo.setPixelRatio(dpr);
        camera.aspect = ancien[0] / ancien[1]; camera.updateProjectionMatrix();
        return url;
      },
      poserA(p) { E.pL = p; scrollTo({ top: p * maxDefil(), behavior: 'instant' }); },
    };
  }
}

function appliquerSans3D() {
  // repli sans WebGL : seules les feuilles et la visite en images
  const route = location.hash.replace(/^#\/?/, '').split(/[/?]/)[0];
  const feuilles = { plans: '#f-plans', maison: '#f-maison', photos: '#f-photos', suites: '#f-suites', reserver: '#f-reserver', credits: '#f-credits' };
  $$('.feuille').forEach((f) => { f.hidden = `#${f.id}` !== feuilles[route]; });
  if (route === 'plans') montrerPlan(location.hash.split('/')[2]);
  if (route === 'reserver') montrerReservation(location.hash.split('/')[2]?.split('?')[0], new URLSearchParams(location.hash.split('?')[1] || ''));
  if (route === 'piece') { remplirFiche(location.hash.split('/')[2]); $('#fiche').hidden = false; } else $('#fiche').hidden = true;
  $('#sans3d').hidden = !!feuilles[route];
  navigations++;
}
