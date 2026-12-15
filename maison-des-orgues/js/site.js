// Le contenu des pages : plans, récit et ses chiffres animés, suites, réservation en quatre étapes,
// crédits, visite sans 3D, et la fiche d'une pièce. La navigation (routes) est dans main.js.
import { PIECES, DEHORS, NIVEAUX, CHAPITRES, piece, surface, totalHabitable } from './plan.js';
import { svgNiveau, svgCoupe } from './plans.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const nbsp = (s) => s.replace(/ /g, ' ');
const nb = (x, d = 1) => nbsp(x.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d }));
const euros = (x) => nbsp(x.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }));
const moinsDeMouvement = matchMedia('(prefers-reduced-motion: reduce)').matches;
const echapper = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ================= photos : les dix rendus calculés, en vignettes et en grand =================
// vues dont les matières ont été affinées (Seedream) puis recalées au pixel sur le rendu Cycles
export const RETOUCHEES = new Set(['arrivee', 'sejour', 'table', 'bibliotheque', 'spa', 'porte-a-faux']);
export const typePhoto = (id) => (RETOUCHEES.has(id) ? 'Rendu Cycles, matières affinées' : 'Rendu Cycles');
export const srcPhoto = (id, petit = false) => `assets/photo/${petit ? 'petit/' : ''}${id}.webp`;
const altPhoto = (c) => `${c.sur}, de nuit`;
const chapitreDePiece = (id) => CHAPITRES.find((c) => c.piece === id);

function brancherPhotos() {
  const num = (i) => String(i + 1).padStart(2, '0');
  $('[data-galerie]').innerHTML = CHAPITRES.map((c, i) => `<li>
      <button type="button" data-photo-ouvrir="${c.id}" aria-label="Agrandir la photo : ${echapper(c.sur)}">
        <img src="${srcPhoto(c.id, true)}" srcset="${srcPhoto(c.id, true)} 640w, ${srcPhoto(c.id)} 1600w" sizes="(max-width: 760px) 100vw, 50vw" width="640" height="400" loading="lazy" decoding="async" alt="${echapper(altPhoto(c))}">
      </button>
      <p class="nb">${num(i)} · ${echapper(c.sur)}<span>${typePhoto(c.id)}</span></p>
      <h3>${echapper(c.titre)}</h3>
    </li>`).join('');
  $('[data-galerie-mini]').innerHTML = CHAPITRES.map((c, i) => `<li><button type="button" data-photo-ouvrir="${c.id}" aria-label="${num(i)}, ${echapper(c.sur)} : agrandir la photo"><img src="${srcPhoto(c.id, true)}" width="640" height="400" loading="lazy" decoding="async" alt=""></button></li>`).join('');
  $('[data-photos-maison]').innerHTML = ['sejour', 'spa', 'porte-a-faux', 'bibliotheque'].map((id) => {
    const c = CHAPITRES.find((x) => x.id === id);
    return `<li><button type="button" data-photo-ouvrir="${id}" aria-label="Agrandir la photo : ${echapper(c.sur)}"><img src="${srcPhoto(id, true)}" srcset="${srcPhoto(id, true)} 640w, ${srcPhoto(id)} 1600w" sizes="(max-width: 760px) 100vw, 50vw" width="640" height="400" loading="lazy" decoding="async" alt="${echapper(altPhoto(c))}"></button><p class="nb">${echapper(c.sur)}</p></li>`;
  }).join('');

  // visionneuse : <dialog> modal, Échap et ← → restent dans la visionneuse
  const v = $('#visionneuse'), img = $('[data-v-img]', v);
  let i = 0, debordAvant = '';
  const montrer = (k) => {
    i = (k + CHAPITRES.length) % CHAPITRES.length;
    const c = CHAPITRES[i];
    img.src = srcPhoto(c.id); img.alt = altPhoto(c);
    $('[data-v-num]', v).textContent = num(i);
    $('[data-v-type]', v).textContent = typePhoto(c.id);
    $('[data-v-titre]', v).textContent = c.titre;
    $('[data-v-sur]', v).textContent = c.sur;
    $('[data-v-aller]', v).href = `#/visite/${c.id}`;
    new Image().src = srcPhoto(CHAPITRES[(i + 1) % CHAPITRES.length].id);   // la suivante est prête
  };
  const fermer = () => { if (v.open) v.close(); };
  v.addEventListener('close', () => { document.documentElement.style.overflow = debordAvant; });
  document.addEventListener('click', (e) => {
    const b = e.target instanceof Element && e.target.closest('[data-photo-ouvrir]');
    if (!b) return;
    const k = CHAPITRES.findIndex((c) => c.id === b.dataset.photoOuvrir);
    if (k < 0) return;
    montrer(k);
    if (!v.open) { debordAvant = document.documentElement.style.overflow; document.documentElement.style.overflow = 'hidden'; v.showModal(); }
  });
  $('[data-v-prec]', v).addEventListener('click', () => montrer(i - 1));
  $('[data-v-suiv]', v).addEventListener('click', () => montrer(i + 1));
  $('[data-v-fermer]', v).addEventListener('click', fermer);
  $('[data-v-aller]', v).addEventListener('click', fermer);
  v.addEventListener('click', (e) => { if (e.target === v) fermer(); });   // clic sur le fond
  v.addEventListener('keydown', (e) => {
    e.stopPropagation();   // la visite ne doit pas changer de pièce derrière la photo
    if (e.key === 'ArrowLeft') { e.preventDefault(); montrer(i - 1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); montrer(i + 1); }
  });
}

// ordre de lecture des pièces (fiche : précédente / suivante)
export const ORDRE = ['cour', 'auvent', ...PIECES.map((p) => p.id), 'terrasse', 'bassin', 'orgues'];
export const SUITES = PIECES.filter((p) => p.suite);

// ================= fiche d'une pièce =================
export function remplirFiche(id) {
  const p = piece(id); if (!p) return false;
  const f = $('#fiche');
  $('[data-f-niveau]', f).textContent = DEHORS.includes(p) ? 'Dehors' : NIVEAUX[p.niveau].nom;
  $('[data-f-nom]', f).textContent = p.nom;
  $('[data-f-mesures]', f).textContent = `${nb(surface(p.r))} m²` + (p.h ? ` · ${nb(p.h, 2)} m sous plafond` : '');
  $('[data-f-texte]', f).textContent = p.texte || '';
  const ch = chapitreDePiece(id), bp = $('[data-f-photo]', f);
  bp.hidden = !ch;
  if (ch) {
    const im = bp.querySelector('img'); im.src = srcPhoto(ch.id, true); im.alt = altPhoto(ch);
    bp.dataset.photoOuvrir = ch.id; bp.setAttribute('aria-label', `Agrandir la photo : ${ch.sur}`);
  }
  $('[data-f-sol]', f).textContent = p.sol || '—';
  $('[data-f-murs]', f).textContent = p.murs || '—';
  $('[data-f-lumiere]', f).textContent = p.lumiere || '—';
  $$('.fiche-dl > div', f).forEach((d) => { d.hidden = d.querySelector('dd').textContent === '—'; });
  $('[data-f-plan]', f).innerHTML = svgNiveau(DEHORS.includes(p) ? 'rdc' : p.niveau, { actif: id });
  const prix = $('[data-f-prix]', f), resa = $('[data-f-reserver]', f);
  prix.hidden = resa.hidden = !p.suite;
  if (p.suite) { prix.textContent = `${euros(p.prix)} la nuit · petit déjeuner et spa compris`; resa.href = `#/reserver/dates?suite=${id}`; }
  const i = ORDRE.indexOf(id), prec = ORDRE[(i - 1 + ORDRE.length) % ORDRE.length], suiv = ORDRE[(i + 1) % ORDRE.length];
  const a = $('[data-f-prec]', f), b = $('[data-f-suiv]', f);
  a.href = `#/piece/${prec}`; a.querySelector('span').textContent = piece(prec).nom; a.setAttribute('aria-label', `Pièce précédente : ${piece(prec).nom}`);
  b.href = `#/piece/${suiv}`; b.querySelector('span').textContent = piece(suiv).nom; b.setAttribute('aria-label', `Pièce suivante : ${piece(suiv).nom}`);
  return true;
}

// ================= plans =================
const STYLE_EXPORT = `<style>.mur{fill:#22211f}.vitre,.garde{stroke:#5b7d88;stroke-width:.05;fill:none}.montant,.vantail,.marche,.cote line,.cote path,.tableau,.pergola{stroke:#22211f;stroke-width:.04;fill:none}.mur-fin{stroke:#22211f;stroke-width:.12}.debat{stroke:#22211f;stroke-width:.025;fill:none;stroke-dasharray:.15 .1}.pivot{fill:#b2401f}.axe{stroke:#b2401f;stroke-width:.03;stroke-dasharray:.8 .25 .1 .25}.axe-num circle{fill:none;stroke:#b2401f;stroke-width:.04}.axe-num text{fill:#b2401f}.eau{fill:#c7d3d6;stroke:#5b7d88;stroke-width:.04}.orgues{fill:#ddd8cf;stroke:#22211f;stroke-width:.02}.hachure{stroke:#22211f;stroke-width:.02}.sol-cour{fill:#efd9cf}.vegetal{fill:#e1e2d6}.contour-bas,.vide-trait{stroke:#22211f;stroke-width:.04;stroke-dasharray:.3 .2;fill:none}.toiture{fill:#e6e2da;stroke:#22211f;stroke-width:.03}.verriere{fill:#d3dde0;stroke:#5b7d88;stroke-width:.04}.piece rect{fill:none}text{font-family:'IBM Plex Mono',monospace;fill:#22211f}.nom{font-family:Archivo,sans-serif}.nord path{fill:#22211f}.nord circle{fill:none;stroke:#22211f;stroke-width:.05}.echelle rect{stroke:#22211f;stroke-width:.03}.fleche-esc{stroke:#22211f;stroke-width:.04;fill:none}.coupe-svg .terrain{fill:#3a3936}.coupe-dalle,.coupe-mur{fill:#22211f}.coupe-verre{stroke:#5b7d88;stroke-width:.07;fill:none}.au-dela{fill:none;stroke:#22211f;stroke-width:.025}.homme{stroke:#22211f;stroke-width:.05;fill:none}.niv line{stroke:#22211f;stroke-width:.03}text{font-size:.62px}.lg{font-size:.7px;text-anchor:middle}</style>`;
let planCourant = 'rdc';
export function montrerPlan(niveau = 'rdc') {
  if (!['rdc', 'etage', 'toit', 'coupe'].includes(niveau)) niveau = 'rdc';
  planCourant = niveau;
  $$('.plans-onglets [data-plan]').forEach((b) => { const ok = b.dataset.plan === niveau; b.setAttribute('aria-selected', ok); b.tabIndex = ok ? 0 : -1; });
  $('#p-plan').innerHTML = niveau === 'coupe' ? svgCoupe() : svgNiveau(niveau);
  const pieces = niveau === 'coupe' ? [] : PIECES.filter((p) => p.niveau === niveau).concat(niveau === 'rdc' ? DEHORS : []);
  $('.surfaces tbody').innerHTML = pieces.map((p) => `<tr><td><a href="#/piece/${p.id}">${echapper(p.nom)}</a></td><td class="nb">${nb(surface(p.r))}</td><td class="nb">${p.h ? nb(p.h, 2) : ''}</td></tr>`).join('');
  const tot = PIECES.filter((p) => p.niveau === niveau && niveau !== 'toit').reduce((s, p) => s + surface(p.r), 0);
  $('[data-total]').textContent = niveau === 'coupe' ? '' : niveau === 'toit' ? 'terrasse' : `${nb(tot)} m²`;
  $('.surfaces').hidden = niveau === 'coupe';
}
function brancherPlans() {
  const onglets = $$('.plans-onglets [data-plan]');
  onglets.forEach((b, i) => {
    b.addEventListener('click', () => { history.replaceState(null, '', `#/plans/${b.dataset.plan}`); montrerPlan(b.dataset.plan); });
    b.addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return;
      const n = onglets[(i + d + onglets.length) % onglets.length]; n.focus(); n.click();
    });
  });
  $('[data-telecharger-plan]').addEventListener('click', () => {
    const svg = $('#p-plan svg'); if (!svg) return;
    const c = svg.cloneNode(true); c.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    c.insertAdjacentHTML('afterbegin', STYLE_EXPORT);
    const url = URL.createObjectURL(new Blob([c.outerHTML], { type: 'image/svg+xml' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: `maison-des-orgues-${planCourant}.svg` });
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
  });
}
// un clic (ou Entrée) sur une pièce de n'importe quel plan ouvre sa fiche
export function brancherPiecesCliquables(racine, quand = (id) => { location.hash = `#/piece/${id}`; }) {
  racine.addEventListener('click', (e) => { const g = e.target.closest('.piece[data-id]'); if (g) quand(g.dataset.id); });
  racine.addEventListener('keydown', (e) => { if (e.key !== 'Enter' && e.key !== ' ') return; const g = e.target.closest('.piece[data-id]'); if (g) { e.preventDefault(); quand(g.dataset.id); } });
}

// ================= récit : six chiffres, six images qui s'animent =================
const NS = 'http://www.w3.org/2000/svg';
const el = (svg, tag, attrs) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); svg.append(e); return e; };
const ease = (t) => 1 - Math.pow(1 - t, 3);
const DESSINS = {
  surface(svg) {   // les deux niveaux se remplissent à l'échelle (48 × 14, 40 × 12 décalé)
    const k = 2.8, a = el(svg, 'rect', { x: 10, y: 34, width: 48 * k * 0.0001, height: 14 * k * 0.9, fill: 'currentColor', opacity: .18 });
    const b = el(svg, 'rect', { x: 10 + 14 * k * .5, y: 12, width: 0, height: 12 * k * 0.6, fill: 'currentColor', opacity: .32 });
    el(svg, 'rect', { x: 10, y: 34, width: 48 * k, height: 14 * k * .9, fill: 'none', stroke: 'currentColor', 'stroke-width': .6, opacity: .5 });
    el(svg, 'rect', { x: 10 + 14 * k * .5, y: 12, width: 40 * k * .8, height: 12 * k * .6, fill: 'none', stroke: 'currentColor', 'stroke-width': .6, opacity: .5 });
    return (t) => { a.setAttribute('width', 48 * k * ease(t)); b.setAttribute('width', 40 * k * .8 * ease(Math.max(0, t * 1.3 - .3))); };
  },
  facade(svg) {   // 42 m de baie : la ligne file, les montants tombent tous les 2,625 m (16 travées)
    const L = el(svg, 'line', { x1: 4, y1: 60, x2: 4, y2: 60, stroke: 'currentColor', 'stroke-width': 1.2 });
    const m = []; for (let d = 0; d <= 42.001; d += 2.625) m.push(el(svg, 'line', { x1: 4 + d * 3.62, y1: 60, x2: 4 + d * 3.62, y2: 60, stroke: '#8fa3a8', 'stroke-width': .8 }));
    const lum = el(svg, 'rect', { x: 4, y: 26, width: 0, height: 34, fill: 'var(--ambre)', opacity: .16 });
    return (t) => {
      const e = ease(t), x = 4 + 152 * e; L.setAttribute('x2', x); lum.setAttribute('width', 152 * e);
      m.forEach((l, i) => { const ti = Math.min(1, Math.max(0, t * 1.4 - i * 0.02)); l.setAttribute('y1', 60 - 34 * ease(ti)); });
    };
  },
  portafaux(svg) {  // la boîte de l'étage glisse au-dessus du vide
    el(svg, 'rect', { x: 10, y: 46, width: 96, height: 20, fill: 'currentColor', opacity: .2 });
    el(svg, 'line', { x1: 0, y1: 66, x2: 106, y2: 66, stroke: 'currentColor', 'stroke-width': .8 });
    el(svg, 'path', { d: 'M106 66 L110 70 L108 78', stroke: 'currentColor', fill: 'none', 'stroke-width': .6, opacity: .5 });
    const boite = el(svg, 'rect', { x: 40, y: 22, width: 80, height: 22, fill: 'currentColor', opacity: .35 });
    const cote = el(svg, 'line', { x1: 106, y1: 16, x2: 106, y2: 16, stroke: 'var(--lave)', 'stroke-width': 1.2 });
    return (t) => { const e = ease(t), d = 24 * e; boite.setAttribute('x', 40 + d); cote.setAttribute('x2', 106 + 24 * e * 1.17); };
  },
  falaise(svg) {   // les colonnes hexagonales s'empilent jusqu'à 12 m
    const cols = []; for (let i = 0; i < 16; i++) {
      const h = 50 - (i % 3) * 4 - (i > 11 ? (i - 11) * 6 : 0);
      cols.push([el(svg, 'rect', { x: 8 + i * 9, y: 76, width: 8, height: 0, fill: 'currentColor', opacity: .25 + (i % 2) * .1 }), h]);
    }
    el(svg, 'line', { x1: 0, y1: 76, x2: 160, y2: 76, stroke: 'currentColor', 'stroke-width': .6, opacity: .5 });
    return (t) => cols.forEach(([r, h], i) => { const e = ease(Math.min(1, Math.max(0, t * 1.6 - i * .04))); r.setAttribute('y', 76 - h * e); r.setAttribute('height', h * e); });
  },
  marches(svg) {   // 22 marches tracées une à une
    const p = el(svg, 'path', { d: '', fill: 'none', stroke: 'currentColor', 'stroke-width': 1 });
    const m = []; for (let i = 0; i <= 22; i++) m.push([10 + i * 6.2, 74 - i * 2.9]);
    return (t) => { const n = Math.round(22 * ease(t)); let d = `M${m[0][0]} ${m[0][1]}`; for (let i = 1; i <= n; i++) d += ` V${m[i][1]} H${m[i][0]}`; p.setAttribute('d', d); };
  },
  hauteur(svg) {   // 2,40 contre 7,80, avec une silhouette à l'échelle
    const a = el(svg, 'rect', { x: 30, y: 76, width: 26, height: 0, fill: 'currentColor', opacity: .22 });
    const b = el(svg, 'rect', { x: 86, y: 76, width: 26, height: 0, fill: 'var(--ambre)', opacity: .35 });
    el(svg, 'line', { x1: 10, y1: 76, x2: 150, y2: 76, stroke: 'currentColor', 'stroke-width': .6 });
    el(svg, 'circle', { cx: 70, cy: 60, r: 1.8, fill: 'currentColor' });
    el(svg, 'path', { d: 'M70 62 V70 M70 70 L68 76 M70 70 L72 76 M67 64 H73', stroke: 'currentColor', 'stroke-width': .8, fill: 'none' });
    return (t) => { const e = ease(t); a.setAttribute('y', 76 - 22 * e); a.setAttribute('height', 22 * e); b.setAttribute('y', 76 - 71 * e); b.setAttribute('height', 71 * e); };
  },
};
function animerChiffre(fig) {
  if (fig.dataset.fait) return; fig.dataset.fait = '1';
  const svg = fig.querySelector('svg'), dessiner = DESSINS[fig.dataset.anim](svg);
  const s = fig.querySelector('[data-compte]'), cible = +s.dataset.compte, dec = +(s.dataset.decimales || 0);
  const ecrire = (v) => { s.textContent = nbsp(v.toLocaleString('fr-FR', { minimumFractionDigits: dec, maximumFractionDigits: dec })); };
  if (moinsDeMouvement) { dessiner(1); ecrire(cible); return; }
  const t0 = performance.now(), D = 1600;
  const pas = (t) => { const k = Math.min(1, (t - t0) / D); dessiner(k); ecrire(cible * ease(k)); if (k < 1) requestAnimationFrame(pas); };
  requestAnimationFrame(pas);
}
function brancherRecit() {
  $('[data-coupe]').innerHTML = svgCoupe();
  // les surfaces viennent du plan, comme partout ailleurs
  const parNiveau = (n) => PIECES.filter((p) => p.niveau === n).reduce((t, p) => t + surface(p.r), 0);
  const fig = $('.chiffre[data-anim="surface"]');
  $('[data-compte]', fig).dataset.compte = Math.round(totalHabitable());
  $('figcaption span', fig).textContent = `${nb(parNiveau('rdc'), 0)} au rez-de-chaussée, ${nb(parNiveau('etage'))} à l’étage`;
  const obs = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { animerChiffre(e.target); obs.unobserve(e.target); } }), { root: $('#f-maison'), threshold: 0.45 });
  $$('.chiffre').forEach((f) => obs.observe(f));
}

// ================= suites =================
function brancherSuites() {
  $('[data-suites]').innerHTML = SUITES.map((s) => {
    const [x0, z0, x1, z1] = s.r, pad = 0.6;
    const plan = svgNiveau('etage', { actif: s.id }).replace(/viewBox="[^"]*"/, `viewBox="${x0 - pad} ${z0 - pad} ${x1 - x0 + pad * 2} ${z1 - z0 + pad * 2}"`);
    return `<li class="suite">
      ${plan}
      <h3>${echapper(s.nom)}</h3>
      <p>${echapper(s.texte || '')}</p>
      <p class="nb">${nb(surface(s.r))} m² · ${s.id === 'suite-parentale' ? 'lit 200 · baignoire de pierre' : 'lit 180 · douche à l’italienne'}</p>
      <p class="prix">${euros(s.prix)} <small>la nuit</small></p>
      <div class="suite-actions"><a class="btn btn-ligne" href="#/libre/${s.id}">Voir en 3D</a><a class="btn btn-plein" href="#/reserver/dates?suite=${s.id}">Réserver</a></div>
    </li>`;
  }).join('');
}

// ================= réservation =================
const ISO = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const jour = (iso) => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d, 12); };
const plus = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12);
const fmtLong = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const fmtCourt = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long' });
// nuits déjà prises : un calendrier reproductible, différent pour chaque suite
const PRISES = (() => {
  const m = new Map(), auj = plus(new Date(), 0);
  SUITES.forEach((s, k) => {
    const set = new Set(); let seed = 31 + k * 17, d = 1 + k * 2;
    const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    while (d < 200) { const n = 2 + Math.floor(r() * 4); for (let i = 0; i < n; i++) set.add(ISO(plus(auj, d + i))); d += n + 1 + Math.floor(r() * 6); }
    m.set(s.id, set);
  });
  return m;
})();
const nuits = (a, b) => { const out = []; for (let d = jour(a); d < jour(b); d = plus(d, 1)) out.push(ISO(d)); return out; };
const libre = (id, a, b) => nuits(a, b).every((n) => !PRISES.get(id).has(n));
const complete = (iso) => SUITES.every((s) => PRISES.get(s.id).has(iso));

const ETAPES = ['dates', 'suite', 'coordonnees', 'verification'];
const resa = { suite: null, etape: 'dates', numero: null };
const courrielOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
function erreur(id, msg) {
  const p = $(`#e-${id}`); if (p) p.textContent = msg || '';
  const champ = $(`#${id}`); if (champ) champ.setAttribute('aria-invalid', msg ? 'true' : 'false');
  return !msg;
}
const dateDe = (sel) => { const d = $(sel).cmDate?.(); return d ? ISO(d) : ''; };
function valeurs() {
  const f = $('#resa');
  return {
    // le calendrier maison affiche la date en clair ; la date elle-même se lit par cmDate()
    arrivee: dateDe('#arrivee'), depart: dateDe('#depart'), voyageurs: +$('#voyageurs').value || 1,
    prenom: f.elements.prenom.value.trim(), nom: f.elements.nom.value.trim(), courriel: f.elements.courriel.value.trim(), tel: f.elements.tel.value.trim(),
    heure: f.elements['arrivee-heure'].selectedOptions[0]?.textContent || '', message: f.elements.message.value.trim(),
    rappel: f.elements.rappel.checked, conditions: f.elements.conditions.checked,
  };
}
function valider(etape, montrer = true) {
  const v = valeurs(); let ok = true;
  const e = (id, msg) => { if (montrer) erreur(id, msg); return !msg; };
  if (etape === 'dates') {
    ok = e('arrivee', v.arrivee ? '' : 'Choisissez une date d’arrivée.') & ok;
    ok = e('depart', !v.depart ? 'Choisissez une date de départ.' : nuits(v.arrivee, v.depart).length < 2 ? 'Deux nuits minimum.' : '') & ok;
    if (ok && !SUITES.some((s) => libre(s.id, v.arrivee, v.depart))) ok = e('depart', 'Toutes les suites sont prises sur ces dates. Essayez de décaler d’un jour ou deux.');
  }
  if (etape === 'suite') ok = e('suite', resa.suite && libre(resa.suite, v.arrivee, v.depart) ? '' : 'Choisissez une suite libre sur vos dates.');
  if (etape === 'coordonnees') {
    ok = e('prenom', v.prenom ? '' : 'Indiquez votre prénom.') & ok;
    ok = e('nom', v.nom ? '' : 'Indiquez votre nom.') & ok;
    ok = e('courriel', !v.courriel ? 'Indiquez une adresse e-mail pour la réponse.' : courrielOk(v.courriel) ? '' : 'Cette adresse ne semble pas complète (exemple : prenom@domaine.fr).') & ok;
  }
  if (etape === 'verification') ok = e('conditions', v.conditions ? '' : 'Cochez la case pour confirmer avoir lu les conditions.');
  return !!ok;
}
function total() {
  const v = valeurs(), s = resa.suite && piece(resa.suite);
  if (!s || !v.arrivee || !v.depart || !libre(s.id, v.arrivee, v.depart)) return null;
  const n = nuits(v.arrivee, v.depart).length, taxe = 2.5 * v.voyageurs * n;
  return { n, s, taxe, somme: n * s.prix + taxe };
}
function majTotal() {
  const t = total(), v = valeurs();
  const n = v.arrivee && v.depart ? nuits(v.arrivee, v.depart).length : 0;
  const k = n ? SUITES.filter((s) => libre(s.id, v.arrivee, v.depart)).length : 0;
  $('[data-nuits]').textContent = n ? `${n} nuit${n > 1 ? 's' : ''} · ${k === 0 ? 'aucune suite libre' : k === 1 ? 'une seule suite libre' : `${k} suites libres`} sur ces dates` : '';
  $('[data-total-resa]').textContent = t ? `${t.s.nom} · ${euros(t.somme)}` : '';
}
function rendreChoixSuites() {
  const v = valeurs();
  $('[data-aide-suite]').textContent = v.arrivee && v.depart ? `Du ${fmtCourt.format(jour(v.arrivee))} au ${fmtCourt.format(jour(v.depart))}. Les suites prises sur ces nuits sont grisées.` : '';
  $('[data-choix-suites]').innerHTML = SUITES.map((s) => {
    const ok = libre(s.id, v.arrivee, v.depart);
    return `<label class="cm-choix"><input type="radio" name="suite" value="${s.id}" ${ok ? '' : 'disabled'} ${resa.suite === s.id && ok ? 'checked' : ''}>
      <b>${echapper(s.nom)}</b><span>${nb(surface(s.r))} m² · <span class="prix">${euros(s.prix)}</span> la nuit</span>${ok ? '' : '<span class="pris">Prise sur ces dates</span>'}</label>`;
  }).join('');
  if (resa.suite && !libre(resa.suite, v.arrivee, v.depart)) resa.suite = null;
}
function rendreRecap() {
  const v = valeurs(), t = total();
  const lignes = [
    ['Suite', t.s.nom], ['Arrivée', `${fmtLong.format(jour(v.arrivee))}, ${v.heure.toLowerCase()}`], ['Départ', `${fmtLong.format(jour(v.depart))}, avant 11 h`],
    ['Voyageurs', `${v.voyageurs}`], ['Au nom de', `${v.prenom} ${v.nom}`], ['Réponse à', v.courriel + (v.tel ? ` · ${v.tel}` : '')],
    ...(v.message ? [['Votre mot', v.message]] : []),
    ['Détail', `${t.n} nuits × ${euros(t.s.prix)} + taxe de séjour ${euros(t.taxe)}`],
  ];
  $('[data-recap]').innerHTML = lignes.map(([a, b]) => `<div><dt>${a}</dt><dd>${echapper(b)}</dd></div>`).join('') + `<div class="total"><dt>Total</dt><dd>${euros(t.somme)}</dd></div>`;
}
// Affiche une étape ; si une étape d'avant n'est pas valide, on y revient (on ne saute pas d'étape par l'adresse).
export function montrerReservation(etape = 'dates', params = new URLSearchParams()) {
  if (params.get('suite') && SUITES.some((s) => s.id === params.get('suite'))) resa.suite = params.get('suite');
  const form = $('#resa'), conf = $('[data-confirmation]');
  if (etape === 'confirmation') {
    if (!resa.numero) return 'dates';
    form.hidden = true; conf.hidden = false; $('.etapes').hidden = true; conf.focus({ preventScroll: true });
    return etape;
  }
  form.hidden = false; conf.hidden = true; $('.etapes').hidden = false;
  if (!ETAPES.includes(etape)) etape = 'dates';
  for (const avant of ETAPES.slice(0, ETAPES.indexOf(etape))) if (!valider(avant, false)) { etape = avant; break; }
  resa.etape = etape;
  $$('[data-etape]', form).forEach((f) => { f.hidden = f.dataset.etape !== etape; });
  $$('[data-etape-ind]').forEach((li) => {
    const i = ETAPES.indexOf(li.dataset.etapeInd), j = ETAPES.indexOf(etape);
    li.toggleAttribute('aria-current', i === j); if (i === j) li.setAttribute('aria-current', 'step');
    li.classList.toggle('fait', i < j);
  });
  if (etape === 'suite') rendreChoixSuites();
  if (etape === 'verification') rendreRecap();
  $('[data-resa-prec]').hidden = etape === 'dates';
  $('[data-resa-suiv]').textContent = etape === 'verification' ? 'Envoyer la demande' : 'Continuer';
  majTotal();
  return etape;
}
function brancherReservation(aller) {
  const form = $('#resa'), arr = $('#arrivee'), dep = $('#depart');
  const auj = new Date();
  arr.dataset.min = ISO(plus(auj, 1)); arr.dataset.max = ISO(plus(auj, 365));
  dep.dataset.max = ISO(plus(auj, 380));
  arr.cmExclure = (iso) => complete(iso);
  form.addEventListener('change', (e) => {
    if (e.target.name === 'suite') { resa.suite = e.target.value; erreur('suite', ''); }
    if (e.target.getAttribute('aria-invalid') === 'true') erreur(e.target.id, '');
    if (['arrivee', 'depart'].includes(e.target.name)) { erreur('arrivee', ''); erreur('depart', ''); }
    majTotal();
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!valider(resa.etape)) { const inv = form.querySelector('[aria-invalid="true"]'); inv?.focus(); return; }
    const i = ETAPES.indexOf(resa.etape);
    if (i < ETAPES.length - 1) { aller(`#/reserver/${ETAPES[i + 1]}`); return; }
    // avant d'envoyer, on revérifie tout : une étape modifiée entre-temps ramène à elle
    const fautive = ETAPES.find((et) => !valider(et, false));
    if (fautive) { aller(`#/reserver/${fautive}`); setTimeout(() => valider(fautive), 0); return; }
    // demande « envoyée » : rien ne part sur le réseau, la maison est imaginaire
    const v = valeurs(), t = total();
    resa.numero = `ORG-${String(new Date().getFullYear()).slice(2)}${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    $('[data-numero]').textContent = resa.numero;
    $('[data-prenom-conf]').textContent = v.prenom;
    $('[data-conf-texte]').textContent = `${t.s.nom}, du ${fmtLong.format(jour(v.arrivee))} au ${fmtLong.format(jour(v.depart))} : ${t.n} nuits, ${euros(t.somme)} au total. Rien n’est débité avant notre réponse. Un récapitulatif part à ${v.courriel}.`;
    const fin = (d) => d.replace(/-/g, '');
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Maison des Orgues//FR', 'BEGIN:VEVENT', `UID:${resa.numero}@maison-des-orgues`,
      `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`, `DTSTART;VALUE=DATE:${fin(v.arrivee)}`, `DTEND;VALUE=DATE:${fin(v.depart)}`,
      `SUMMARY:Maison des Orgues · ${t.s.nom}`, `DESCRIPTION:Demande ${resa.numero}. Arrivée ${v.heure.toLowerCase()}.`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const lien = $('[data-ics]'); if (lien.href.startsWith('blob:')) URL.revokeObjectURL(lien.href);
    lien.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
    $('[data-revoir]').href = `#/libre/${t.s.id}`;
    aller('#/reserver/confirmation');
  });
  $('[data-resa-prec]').addEventListener('click', () => { const i = ETAPES.indexOf(resa.etape); aller(`#/reserver/${ETAPES[Math.max(0, i - 1)]}`); });
}

// ================= crédits, sans 3D =================
async function brancherCredits() {
  try {
    const r = await fetch('assets/mod/credits.json'); if (!r.ok) return;
    const c = await r.json();
    $('[data-credits-modeles]').innerHTML = Object.values(c).map((m) => `<li>${echapper(m.nom)} : ${echapper(m.auteurs.join(', '))}</li>`).join('');
  } catch { $('[data-credits-modeles]').innerHTML = '<li>Liste indisponible hors ligne.</li>'; }
}
export function montrerSansTroisD(raison) {
  $('[data-raison]').innerHTML = raison;
  $('[data-sans3d]').innerHTML = CHAPITRES.map((c, i) => {
    const p = piece(c.piece);
    return `<li><img src="assets/img/chap-${c.id}.jpg" width="1600" height="1000" loading="lazy" alt="${echapper(c.sur)}, de nuit"><div><p class="nb">${String(i + 1).padStart(2, '0')} · ${echapper(c.sur)}</p><h3>${echapper(c.titre)}</h3><p>${echapper(p?.texte || '')}</p><p><a class="lien-discret" href="#/piece/${c.piece}">Ouvrir la fiche</a></p></div></li>`;
  }).join('');
}

export function initPages({ aller }) {
  brancherPlans(); brancherRecit(); brancherSuites(); brancherPhotos(); brancherReservation(aller); brancherCredits();
  $$('#p-plan, .suites').forEach((r) => brancherPiecesCliquables(r));
  return { totalHabitable: totalHabitable() };
}
