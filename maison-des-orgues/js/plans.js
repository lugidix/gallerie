// Plans d'architecte et coupe, dessinés en SVG à partir de plan.js.
// Nord en haut : l'axe z du plan descend vers le sud, comme l'axe y du SVG.
import { NIVEAUX, PIECES, DEHORS, MURS, DALLES, VERRIERE, BASSIN, BASSIN_CIEL, TOIT_VEGETAL, surface, ESCALIER } from './plan.js';

const EP = { basalte: 0.45, beton: 0.22, verre: 0.14, garde: 0.06 };
const nb = (v, d = 1) => v.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d }).replace(/ /g, ' ');
const f = (v) => +v.toFixed(3);

// Découpe un mur en morceaux pleins et en ouvertures, le long de sa longueur.
// coupe : hauteur du plan de coupe ; seules les ouvertures qui commencent plus bas sont gardées
export function decouper(m, coupe = Infinity) {
  const [x0, z0, x1, z1] = m.p;
  const L = Math.hypot(x1 - x0, z1 - z0);
  const ouv = (m.o || []).filter((o) => (o.b || 0) < coupe).sort((a, b) => a.a - b.a);
  const pleins = []; let d = 0;
  for (const o of ouv) { if (o.a > d) pleins.push([d, o.a]); d = Math.max(d, o.a + o.l); }
  if (d < L) pleins.push([d, L]);
  return { L, ouv, pleins, dx: (x1 - x0) / L, dz: (z1 - z0) / L };
}

function rect(r, cls, extra = '') {
  return `<rect class="${cls}" x="${f(Math.min(r[0], r[2]))}" y="${f(Math.min(r[1], r[3]))}" width="${f(Math.abs(r[2] - r[0]))}" height="${f(Math.abs(r[3] - r[1]))}" ${extra}/>`;
}

// Un tronçon de mur [a, b] le long du mur m, épaissi de part et d'autre de l'axe.
function troncon(m, a, b, e, cls) {
  const { dx, dz } = decouper(m); const [x0, z0] = m.p;
  const ax = x0 + dx * a, az = z0 + dz * a, bx = x0 + dx * b, bz = z0 + dz * b;
  const nx = -dz * e / 2, nz = dx * e / 2;
  return `<polygon class="${cls}" points="${f(ax + nx)},${f(az + nz)} ${f(bx + nx)},${f(bz + nz)} ${f(bx - nx)},${f(bz - nz)} ${f(ax - nx)},${f(az - nz)}"/>`;
}

function dessinerMur(m) {
  const e = EP[m.t]; const { L, ouv, pleins, dx, dz } = decouper(m, 2); const [x0, z0] = m.p;
  let s = '';
  if (m.t === 'verre') {
    // façade vitrée : deux traits fins et des montants
    s += troncon(m, 0, L, 0.035, 'vitre');
    const pas = m.pas || 2.4;
    for (let d = 0; d <= L + 1e-6; d += pas) s += troncon(m, Math.max(0, d - 0.06), Math.min(L, d + 0.06), 0.2, 'montant');
    for (const o of ouv) s += porte(m, o);
    return s;
  }
  if (m.t === 'garde') return troncon(m, 0, L, 0.05, 'garde');
  for (const [a, b] of pleins) s += troncon(m, a, b, e, 'mur ' + m.t);
  for (const o of ouv) {
    if (['fente', 'cadre', 'bandeau'].includes(o.t)) {
      s += troncon(m, o.a, o.a + o.l, e, 'tableau');           // tableau de baie
      s += troncon(m, o.a, o.a + o.l, 0.035, 'vitre');
    } else s += porte(m, o);
  }
  return s;
  function porte(m, o) {
    if (o.t === 'baie') return '';
    const ax = x0 + dx * o.a, az = z0 + dz * o.a;
    const nx = -dz, nz = dx; // normale
    if (o.t === 'pivot') { // porte pivotante : le vantail tourné de 70°, pivot au tiers
      const px = ax + dx * o.l / 3, pz = az + dz * o.l / 3;
      const c = Math.cos(1.2), sn = Math.sin(1.2);
      const ux = dx * c + nx * sn, uz = dz * c + nz * sn;
      return `<line class="vantail" x1="${f(px - ux * o.l / 3)}" y1="${f(pz - uz * o.l / 3)}" x2="${f(px + ux * o.l * 2 / 3)}" y2="${f(pz + uz * o.l * 2 / 3)}"/><circle class="pivot" cx="${f(px)}" cy="${f(pz)}" r="0.09"/>`;
    }
    const r = o.l; const ex = ax + nx * r, ez = az + nz * r, bx = ax + dx * r, bz = az + dz * r;
    return `<line class="vantail" x1="${f(ax)}" y1="${f(az)}" x2="${f(ex)}" y2="${f(ez)}"/><path class="debat" d="M${f(ex)},${f(ez)} A${f(r)},${f(r)} 0 0 ${dx * nz - dz * nx > 0 ? 0 : 1} ${f(bx)},${f(bz)}"/>`;
  }
}

function cote(x0, z0, x1, z1, decal, texte) {
  const hor = z0 === z1; const t = 0.35;
  const ax = hor ? x0 : x0 + decal, az = hor ? z0 + decal : z0, bx = hor ? x1 : x1 + decal, bz = hor ? z1 + decal : z1;
  const mx = (ax + bx) / 2, mz = (az + bz) / 2;
  const tick = (x, z) => `<line class="cote-t" x1="${f(x - t)}" y1="${f(z + t)}" x2="${f(x + t)}" y2="${f(z - t)}"/>`;
  return `<g class="cote"><line x1="${f(ax)}" y1="${f(az)}" x2="${f(bx)}" y2="${f(bz)}"/>${tick(ax, az)}${tick(bx, bz)}<text x="${f(mx)}" y="${f(mz - (hor ? 0.45 : 0))}" ${hor ? '' : `transform="rotate(-90 ${f(mx - 0.45)} ${f(mz)})"`} ${hor ? '' : `dx="-0.45"`}>${texte}</text></g>`;
}

// ---------- un niveau ----------
export function svgNiveau(niveau, { actif = null } = {}) {
  const B = niveau === 'rdc' ? [-30, -36, 34, 25] : [-30, -16, 36, 14];
  const [bx0, bz0, bx1, bz1] = B;
  let s = `<svg class="plan-svg" viewBox="${bx0} ${bz0} ${bx1 - bx0} ${bz1 - bz0}" role="group" aria-label="Plan : ${NIVEAUX[niveau].nom}">`;
  s += `<defs><pattern id="hachure-${niveau}" width="0.6" height="0.6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="0.6" class="hachure"/></pattern>
    <pattern id="trame-${niveau}" width="1" height="1" patternUnits="userSpaceOnUse"><path d="M1 0H0V1" class="trame-l"/></pattern></defs>`;
  s += `<rect x="${bx0}" y="${bz0}" width="${bx1 - bx0}" height="${bz1 - bz0}" fill="url(#trame-${niveau})"/>`;
  // axes de la trame porteuse : lettres d'ouest en est, chiffres du nord au sud
  const axesX = [-24, -18, -10, -2.5, 2.5, 10.5, 18.5, 24, 30]; const axesZ = [-7, -2, 7];
  axesX.forEach((x, i) => { s += `<line class="axe" x1="${x}" y1="${bz0 + 2.2}" x2="${x}" y2="${bz1 - 1}"/><circle class="axe-b" cx="${x}" cy="${bz0 + 1.4}" r="0.75"/><text class="axe-t" x="${x}" y="${bz0 + 1.4}">${'ABCDEFGHJ'[i]}</text>`; });
  axesZ.forEach((z, i) => { s += `<line class="axe" x1="${bx0 + 2.2}" y1="${z}" x2="${bx1 - 1}" y2="${z}"/><circle class="axe-b" cx="${bx0 + 1.4}" cy="${z}" r="0.75"/><text class="axe-t" x="${bx0 + 1.4}" y="${z}">${i + 1}</text>`; });

  if (niveau === 'rdc') {
    for (const d of DEHORS) {
      if (d.id === 'orgues') { s += orgues(); continue; }
      s += `<g class="piece dehors${actif === d.id ? ' actif' : ''}" data-id="${d.id}" tabindex="0" role="button" aria-label="${d.nom}">${rect(d.r, 'sol-' + d.id)}<text class="nom" x="${(d.r[0] + d.r[2]) / 2}" y="${(d.r[1] + d.r[3]) / 2}">${d.nom}</text></g>`;
    }
    s += rect(BASSIN.r, 'eau');
    s += `<path class="debord" d="M${BASSIN.r[0]},${BASSIN.r[3] + 0.4} H${BASSIN.r[2]}"/>`;
  }
  if (niveau === 'etage') {
    s += rect(TOIT_VEGETAL.r, 'vegetal') + `<text class="note" x="-17" y="0">toit végétal</text>`;
    s += rect([-24, -7, -10, 7], 'contour-bas') + rect([24, -7, 30, 7], 'contour-bas');
  }
  if (niveau === 'toit') {
    s += rect([-10, -6, 30, 6], 'toiture');
    s += rect(TOIT_VEGETAL.r, 'vegetal');
    s += rect(VERRIERE.r, 'verriere') + `<text class="note" x="0" y="1.4">verrière</text>`;
    s += rect(BASSIN_CIEL.r, 'eau');
    for (let x = 22.5; x < 30; x += 1.0) s += `<line class="pergola" x1="${x}" y1="-6" x2="${x}" y2="6"/>`;
    s += rect([2.5, -6, 6, -3], 'mur beton');
  }
  // pièces
  for (const p of PIECES.filter((q) => q.niveau === niveau)) {
    const [x0, z0, x1, z1] = p.r; const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const petit = Math.min(x1 - x0, z1 - z0) < 4.4;
    s += `<g class="piece${p.suite ? ' suite' : ''}${actif === p.id ? ' actif' : ''}" data-id="${p.id}" tabindex="0" role="button" aria-label="${p.nom}, ${nb(surface(p.r))} mètres carrés">`;
    s += rect([x0 + 0.12, z0 + 0.12, x1 - 0.12, z1 - 0.12], p.vide ? 'sol vide' : 'sol', p.vide ? `style="fill:url(#hachure-${niveau})"` : '');
    s += `<text class="nom" x="${cx}" y="${cz - (petit ? 0.3 : 0.5)}">${p.nom}</text>`;
    if (p.h) s += `<text class="aire" x="${cx}" y="${cz + (petit ? 0.6 : 0.8)}">${nb(surface(p.r))} m²${petit ? '' : ` · h ${nb(p.h, 2)}`}</text>`;
    s += '</g>';
  }
  if (niveau === 'etage') s += rect([-2.5, -3.5, 2.5, 6], 'vide-trait') + `<text class="note" x="0" y="2">vide sur hall</text>`;
  // escalier : marches dessinées d'après ESCALIER (d'est en ouest), voile et fente de lumière
  if (niveau !== 'toit') {
    const E = ESCALIER, zm = (E.z0 + E.z1) / 2;
    let m = ''; for (let i = 0; i <= E.n; i++) { const x = E.x0 - i * E.giron; m += `<line class="marche" x1="${f(x)}" y1="${E.z0}" x2="${f(x)}" y2="${E.z1}"/>`; }
    m += `<line class="mur-fin" x1="2.5" y1="${E.voile}" x2="10.5" y2="${E.voile}"/>`;
    const xh = E.x0 - E.n * E.giron;
    s += `<g class="escalier-plan">${m}<path class="fleche-esc" d="M${E.x0 - 0.2} ${zm} H${f(xh + 0.1)} M${f(xh + 0.6)} ${zm - 0.35} L${f(xh + 0.1)} ${zm} L${f(xh + 0.6)} ${zm + 0.35}"/></g>`;
  }
  // murs
  for (const m of MURS.filter((q) => q.n === niveau)) s += dessinerMur(m);
  // cotes générales
  if (niveau === 'rdc') { s += cote(-24, -7, 24, -7, -1.6, '48,00'); s += cote(-24, -7, -24, 7, -2.2, '14,00'); s += cote(-14, 18.5, 12, 18.5, 1.6, '26,00'); }
  if (niveau === 'etage') { s += cote(-10, -6, 30, -6, -1.8, '40,00'); s += cote(24, 6, 30, 6, 1.6, 'porte-à-faux 6,00'); s += cote(30, -6, 30, 6, 1.6, '12,00'); }
  if (niveau === 'toit') { s += cote(-10, -6, 30, -6, -1.8, '40,00'); s += cote(8, 3, 20, 3, 1.4, '12,00'); }
  // nord, échelle
  const nx = bx1 - 3.2, nz = bz0 + 3.4;
  s += `<g class="nord"><circle cx="${nx}" cy="${nz}" r="1.5"/><path d="M${nx},${nz - 1.4} L${nx + 0.55},${nz + 0.7} L${nx},${nz + 0.3} L${nx - 0.55},${nz + 0.7}Z"/><text x="${nx}" y="${nz - 2.1}">N</text></g>`;
  const ex = bx0 + 3, ez = bz0 + 4.2;
  s += `<g class="echelle">${[0, 1, 2, 3, 4].map((i) => `<rect x="${ex + i * 2}" y="${ez}" width="2" height="0.35" class="${i % 2 ? 'b' : 'n'}"/>`).join('')}<text x="${ex}" y="${ez - 0.6}">0</text><text x="${ex + 10}" y="${ez - 0.6}">10 m</text></g>`;
  return s + '</svg>';
}

function orgues() {
  // falaise d'orgues : rangées d'hexagones vus de dessus
  let s = '<g class="orgues" aria-hidden="true">'; const r = 0.7;
  for (let row = 0; row < 6; row++) for (let i = -40; i < 34; i++) {
    const x = i * r * 1.732 + (row % 2) * r * 0.866, z = 20.4 + row * r * 1.5;
    if (z > 24) continue;
    const pts = []; for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; pts.push(`${f(x + Math.cos(a) * r * 0.95)},${f(z + Math.sin(a) * r * 0.95)}`); }
    s += `<polygon points="${pts.join(' ')}"/>`;
  }
  return s + '<text class="note" x="0" y="23.6">falaise d’orgues basaltiques</text></g>';
}

// ---------- coupe nord-sud dans l'axe du hall (x = 0) ----------
// Lue dans plan.js : vestibule, auvent, hall double hauteur, passerelle, verrière, terrasse, bassin, falaise.
export function svgCoupe() {
  const Y = (y) => f(-y);
  const R = (z0, z1, y0, y1, cls) => `<rect class="${cls}" x="${f(z0)}" y="${Y(y1)}" width="${f(z1 - z0)}" height="${f(y1 - y0)}"/>`;
  let s = `<svg class="coupe-svg" viewBox="-36 -11 72 26" role="img" aria-label="Coupe nord-sud dans l’axe du hall, de la cour à la falaise d’orgues">`;
  // sol coupé : cour, socle de la maison, terrasse, bassin creusé, falaise qui tombe de 12 m
  s += `<path class="terrain" d="M-36,${Y(-0.15)} H-12.4 V${Y(0)} H14.4 V${Y(-1.45)} H18.6 V${Y(-0.25)} H19.4 L19.9,${Y(-1.2)} L20.5,${Y(-3.6)} L21.1,${Y(-6.4)} L21.9,${Y(-9.2)} L22.8,${Y(-12)} H36 V${Y(-15)} H-36 Z"/>`;
  for (let k = 0; k < 10; k++) s += `<line class="colonne" x1="${f(19.9 + k * 0.3)}" y1="${Y(-1.2 - k * 1.1)}" x2="${f(19.9 + k * 0.3)}" y2="${Y(-12)}"/>`;
  s += R(14.6, 18.6, -1.35, -0.08, 'eau') + `<line class="debord-c" x1="18.6" y1="${Y(-0.08)}" x2="19.4" y2="${Y(-0.25)}"/>`;
  // dalles coupées
  s += R(-16, -12, 3.0, 3.4, 'coupe-dalle');                       // auvent
  s += R(-12.2, -7, 2.4, 2.7, 'coupe-dalle');                      // plafond du vestibule
  s += R(-7.2, -3.5, 4.2, 4.5, 'coupe-dalle');                     // passerelle
  s += R(6, 7.2, 4.2, 4.5, 'coupe-dalle');                         // rive sud
  s += R(-6.2, -3.5, 7.45, 7.8, 'coupe-dalle');                    // toit au nord de la verrière
  s += R(6, 7, 7.45, 7.8, 'coupe-dalle');
  // murs coupés : porte pivotante du vestibule, tympan du hall, façade nord de l'étage
  s += R(-12.2, -11.75, 0, 0.12, 'coupe-mur');
  s += `<line class="vantail-c" x1="-12" y1="${Y(0.05)}" x2="-12" y2="${Y(2.35)}"/>`;
  s += R(-7.2, -6.75, 2.4, 4.2, 'coupe-mur') + R(-6.2, -5.75, 4.5, 7.45, 'coupe-mur');
  // vitrages coupés
  s += `<line class="coupe-verre" x1="7" y1="${Y(0)}" x2="7" y2="${Y(4.2)}"/><line class="coupe-verre" x1="6" y1="${Y(4.5)}" x2="6" y2="${Y(7.45)}"/>`;
  s += `<path class="coupe-verre" d="M-3.5,${Y(7.8)} L1.25,${Y(8.25)} L6,${Y(7.8)}"/>`;
  s += `<line class="coupe-garde" x1="-3.5" y1="${Y(4.5)}" x2="-3.5" y2="${Y(5.55)}"/>`;
  // au-delà, en élévation : refend du hall (x = 2,5) avec ses deux baies, garde-corps du salon
  s += R(-7, 7, 0, 7.8, 'au-dela') + R(-5.4, -1.4, 0, 3.0, 'au-dela') + R(1.6, 6.2, 0, 4.2, 'au-dela');
  // personnages à l'échelle (1,75 m)
  const homme = (z, y) => `<g class="homme"><circle cx="${z}" cy="${Y(y + 1.6)}" r="0.14"/><line x1="${z}" y1="${Y(y + 1.45)}" x2="${z}" y2="${Y(y + 0.75)}"/><line x1="${z}" y1="${Y(y + 0.75)}" x2="${z - 0.2}" y2="${Y(y)}"/><line x1="${z}" y1="${Y(y + 0.75)}" x2="${z + 0.2}" y2="${Y(y)}"/></g>`;
  s += homme(-20, -0.15) + homme(-9.5, 0) + homme(0.5, 0) + homme(-4.8, 4.5) + homme(10.5, 0);
  // niveaux
  for (const [y, t] of [[7.8, '+7,80'], [4.5, '+4,50'], [2.4, '+2,40'], [0, '±0,00'], [-12, '−12,00']]) s += `<g class="niv"><line x1="-35" y1="${Y(y)}" x2="-31.5" y2="${Y(y)}"/><path d="M-33.6,${f(Y(y) - 0.45)} l0.35,0.45 l0.35,-0.45z"/><text x="-31.2" y="${Y(y)}">${t}</text></g>`;
  for (const [z, y, t] of [[-24, 0.9, 'cour'], [-9.6, 1.2, 'vestibule'], [-14, 3.9, 'auvent'], [2.2, 2.0, 'hall'], [-4.8, 6.9, 'passerelle'], [1.3, 8.85, 'verrière'], [10.4, 2.5, 'terrasse'], [16.6, 0.7, 'bassin'], [27, -5.5, 'falaise d’orgues']]) s += `<text class="lg" x="${z}" y="${Y(y)}">${t}</text>`;
  s += `<text class="lg titre" x="-35" y="-9.6">Coupe A-A dans l’axe du hall · nord à gauche, vallée à droite</text>`;
  return s + '</svg>';
}
