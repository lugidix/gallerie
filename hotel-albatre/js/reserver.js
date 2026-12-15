/* Page « Réserver » : un état, une fonction render(). Démonstration : rien n'est envoyé. */
{
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const ROOMS = [
    { id: 'vigie', name: 'Vigie', m2: 22, cap: 2, adults: 2, price: 240, img: 'img/ch-vigie.webp', d: '22 m² · douche · plein ouest', stock: 8 },
    { id: 'falaise', name: 'Falaise', m2: 34, cap: 3, adults: 2, price: 320, img: 'img/ch-falaise.webp', d: '34 m² · baignoire · 2 adultes + 1 enfant', stock: 10 },
    { id: 'grand-large', name: 'Grand Large', m2: 48, cap: 3, adults: 3, price: 450, img: 'img/voilage.webp', d: '48 m² · bain face à la mer · salon', stock: 5 },
    { id: 'suite', name: 'Suite du Phare', m2: 72, cap: 4, adults: 4, price: 690, img: 'img/bain-pierre.webp', d: '72 m² · bain îlot · table pour huit', stock: 1 },
  ];
  const TAXE = 2.53, BREAKFAST = 28;

  let rituel = null, quick = null;
  try { rituel = JSON.parse(sessionStorage.getItem('albatre-rituel')); } catch {}
  try { quick = JSON.parse(sessionStorage.getItem('albatre-quick')); } catch {}

  const OPTS = [
    { id: 'pdj', name: 'Petit-déjeuner face à la mer', d: 'Beurre de la ferme, pain au levain, œufs à la coque', unit: 'nuit', on: true },
    { id: 'diner', name: 'Un dîner à Marée', d: 'Menu en sept temps, le premier soir', unit: 'diner' },
    { id: 'rituel', name: rituel ? 'Votre rituel du bain' : 'Rituel sauna et bassin', d: rituel ? rituel.steps.join(', ') : 'Sauna face au large puis bassin d’eau de mer, 1 h 45', unit: 'adulte', eur: rituel ? rituel.eur : 65, on: !!rituel },
    { id: 'navette', name: 'Navette depuis la gare', d: 'Bréauté-Beuzeville, à l’heure de votre train', unit: 'offert' },
    { id: 'tot', name: 'Arrivée anticipée à 11 h', d: 'Chambre prête pour le déjeuner', unit: 'fixe', eur: 40 },
  ];

  /* Dates locales : on travaille à midi pour éviter les changements d'heure */
  const day = (y, m, d) => new Date(y, m, d, 12);
  const key = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const fromKey = k => { const [y, m, d] = k.split('-').map(Number); return day(y, m - 1, d); };
  const addDays = (d, n) => day(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const nightsBetween = (a, b) => Math.round((b - a) / 864e5);
  const now = new Date(), today = day(now.getFullYear(), now.getMonth(), now.getDate());
  const fShort = new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
  const fLong = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const fMonth = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' });
  const eur = n => `${Math.round(n).toLocaleString('fr-FR')} €`;

  /* Disponibilités fictives, stables d'une visite à l'autre */
  const hash = d => { let h = (d.getFullYear() * 400 + d.getMonth() * 32 + d.getDate()) >>> 0; h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return (h ^ (h >>> 16)) >>> 0; };
  const isFull = d => d > addDays(today, 3) && hash(d) % 100 < 13;
  const roomLeft = (room, d) => Math.max(0, Math.min(room.stock, (hash(d) >> 3) % (room.stock + 2)));
  const nightPrice = (room, d) => {
    const wd = d.getDay(), m = d.getMonth();
    let p = room.price;
    if (wd === 5 || wd === 6) p *= 1.15;
    if (m === 6 || m === 7) p *= 1.25;
    return Math.round(p);
  };

  const S = { arr: null, dep: null, adults: 2, kids: 0, room: null, opts: new Set(OPTS.filter(o => o.on).map(o => o.id)), view: day(today.getFullYear(), today.getMonth(), 1) };

  /* Entrées venant des autres pages */
  if (quick && quick.arr && quick.dep) {
    const a = fromKey(quick.arr), b = fromKey(quick.dep);
    if (a >= today && b > a && nightsBetween(a, b) <= 14) { S.arr = a; S.dep = b; S.view = day(a.getFullYear(), a.getMonth(), 1); }
    S.adults = Math.min(4, Math.max(1, +quick.guests || 2));
  }
  const hash0 = location.hash.slice(1);
  if (ROOMS.some(r => r.id === hash0)) S.room = hash0;
  if (hash0 === 'table') S.opts.add('diner');

  const rangeHasFull = (a, b) => { for (let d = a; d < b; d = addDays(d, 1)) if (isFull(d)) return true; return false; };
  const guests = () => S.adults + S.kids;
  const fits = r => guests() <= r.cap && S.adults <= r.adults;
  const roomFree = r => { if (!S.arr || !S.dep) return true; for (let d = S.arr; d < S.dep; d = addDays(d, 1)) if (roomLeft(r, d) === 0) return false; return true; };

  /* ——— Calendrier ——— */
  const monthsEl = $('[data-months]'), rangeEl = $('[data-range]');
  function renderCal() {
    const html = [0, 1].map(off => {
      const first = day(S.view.getFullYear(), S.view.getMonth() + off, 1);
      const lead = (first.getDay() + 6) % 7;
      const len = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
      let cells = ['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((d, i) => `<span class="dow" aria-hidden="true" title="${['lundi','mardi','mercredi','jeudi','vendredi','samedi','dimanche'][i]}">${d}</span>`).join('');
      cells += '<span></span>'.repeat(lead);
      for (let i = 1; i <= len; i++) {
        const d = day(first.getFullYear(), first.getMonth(), i);
        const past = d < today, full = isFull(d);
        const sel = (S.arr && +d === +S.arr) || (S.dep && +d === +S.dep);
        const mid = S.arr && S.dep && d > S.arr && d < S.dep;
        const cls = ['day-b', full && 'full', sel && 'sel', mid && 'mid', +d === +today && 'today'].filter(Boolean).join(' ');
        const canDep = S.arr && !S.dep && d > S.arr && !rangeHasFull(S.arr, d) && nightsBetween(S.arr, d) <= 14;
        const disabled = past || (full && !canDep);
        const state = full ? 'complet' : past ? 'passé' : 'disponible';
        cells += `<button type="button" class="${cls}" data-k="${key(d)}" ${disabled ? 'disabled' : ''} aria-pressed="${!!sel}" aria-label="${fLong.format(d)}, ${state}">${i}</button>`;
      }
      return `<div class="month"><h3>${fMonth.format(first)}</h3><div class="grid7">${cells}</div></div>`;
    }).join('');
    monthsEl.innerHTML = html;
    $('[data-month="-1"]').disabled = S.view <= day(today.getFullYear(), today.getMonth(), 1);
    rangeEl.textContent = !S.arr ? 'Touchez votre jour d’arrivée.'
      : !S.dep ? `Arrivée le ${fShort.format(S.arr)}. Touchez maintenant le jour du départ.`
      : `${fShort.format(S.arr)} → ${fShort.format(S.dep)}, ${nightsBetween(S.arr, S.dep)} nuit${nightsBetween(S.arr, S.dep) > 1 ? 's' : ''}`;
  }
  monthsEl.addEventListener('click', e => {
    const b = e.target.closest('button[data-k]');
    if (!b) return;
    const d = fromKey(b.dataset.k);
    if (!S.arr || S.dep || d <= S.arr) { if (isFull(d)) return; S.arr = d; S.dep = null; }
    else if (!rangeHasFull(S.arr, d) && nightsBetween(S.arr, d) <= 14) S.dep = d;
    else { S.arr = isFull(d) ? null : d; S.dep = null; }
    render();
    const again = monthsEl.querySelector(`[data-k="${b.dataset.k}"]`);
    if (again) again.focus();
  });
  $$('[data-month]').forEach(b => b.addEventListener('click', () => {
    S.view = day(S.view.getFullYear(), S.view.getMonth() + +b.dataset.month, 1);
    render();
  }));

  /* ——— Voyageurs ——— */
  $$('[data-g]').forEach(b => b.addEventListener('click', () => {
    const k = b.dataset.g, d = +b.dataset.d;
    if (k === 'adults') S.adults = Math.min(4, Math.max(1, S.adults + d));
    else S.kids = Math.min(3, Math.max(0, S.kids + d));
    if (S.adults + S.kids > 4) S[k] -= d;
    render();
  }));

  /* ——— Chambres ——— */
  const roomsEl = $('[data-rooms]');
  function renderRooms() {
    const n = S.arr && S.dep ? nightsBetween(S.arr, S.dep) : 0;
    roomsEl.innerHTML = ROOMS.map(r => {
      const ok = fits(r) && roomFree(r);
      const total = n ? stayRoomTotal(r) : 0;
      const left = S.arr ? roomLeft(r, S.arr) : r.stock;
      const why = !fits(r) ? `Pour ${r.cap} personnes au plus` : !roomFree(r) ? 'Complète à ces dates' : left <= 2 ? `Plus que ${left} à ces dates` : '';
      return `<label class="rc"><input type="radio" name="room" value="${r.id}" ${S.room === r.id ? 'checked' : ''} ${ok ? '' : 'disabled'}>
        <img src="${r.img}" width="128" height="96" alt="" loading="lazy">
        <div><b>${esc(r.name)}</b><span class="d">${esc(r.d)}</span>${why ? `<span class="left">${why}</span>` : ''}</div>
        <div class="p">${n ? `<strong>${eur(total)}</strong>${n} nuit${n > 1 ? 's' : ''}` : `<strong>${eur(r.price)}</strong>la nuit, dès`}</div></label>`;
    }).join('');
  }
  roomsEl.addEventListener('change', e => { S.room = e.target.value; render(); });
  function stayRoomTotal(r) { let t = 0; for (let d = S.arr; d < S.dep; d = addDays(d, 1)) t += nightPrice(r, d); return t; }

  /* ——— Options ——— */
  const optsEl = $('[data-opts]');
  function optPrice(o, n) {
    if (o.id === 'pdj') return n >= 2 ? 0 : BREAKFAST * guests() * Math.max(n, 1);
    if (o.id === 'diner') return 95 * S.adults + 32 * S.kids;
    if (o.id === 'rituel') return o.eur * S.adults;
    if (o.unit === 'offert') return 0;
    return o.eur;
  }
  function renderOpts() {
    const n = S.arr && S.dep ? nightsBetween(S.arr, S.dep) : 0;
    optsEl.innerHTML = OPTS.map(o => {
      const p = optPrice(o, n);
      const label = o.id === 'pdj' && n >= 2 ? 'offert dès 2 nuits' : p === 0 ? 'offert' : eur(p);
      return `<li><label class="opt"><input type="checkbox" value="${o.id}" ${S.opts.has(o.id) ? 'checked' : ''}><div><b>${esc(o.name)}</b><span>${esc(o.d)}</span></div><span class="price">${label}</span></label></li>`;
    }).join('');
  }
  optsEl.addEventListener('change', e => { e.target.checked ? S.opts.add(e.target.value) : S.opts.delete(e.target.value); renderSum(); });

  /* ——— Récapitulatif ——— */
  const linesEl = $('[data-sum-lines]'), totalEl = $('[data-total]'), barEl = $('[data-total-bar]'), imgEl = $('[data-sum-img]');
  function lines() {
    const out = [];
    const room = ROOMS.find(r => r.id === S.room);
    const n = S.arr && S.dep ? nightsBetween(S.arr, S.dep) : 0;
    out.push(['Dates', n ? `${fShort.format(S.arr)} → ${fShort.format(S.dep)}` : 'à choisir', null]);
    out.push(['Voyageurs', `${S.adults} adulte${S.adults > 1 ? 's' : ''}${S.kids ? `, ${S.kids} enfant${S.kids > 1 ? 's' : ''}` : ''}`, null]);
    out.push(['Chambre', room ? room.name : 'à choisir', null]);
    if (room && n) {
      out.push([`${n} nuit${n > 1 ? 's' : ''}`, eur(stayRoomTotal(room)), stayRoomTotal(room)]);
      for (const o of OPTS) if (S.opts.has(o.id)) { const p = optPrice(o, n); out.push([o.name, p ? eur(p) : 'offert', p]); }
      const t = TAXE * S.adults * n;
      out.push(['Taxe de séjour', eur(t), t]);
    }
    return out;
  }
  function renderSum() {
    const L = lines();
    linesEl.innerHTML = L.map(([a, b]) => `<div class="r"><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('');
    const total = L.reduce((s, l) => s + (l[2] || 0), 0);
    const txt = total ? eur(total) : '— €';
    totalEl.textContent = txt; barEl.textContent = txt;
    const room = ROOMS.find(r => r.id === S.room);
    const src = room ? room.img : 'img/hero.webp';
    if (!imgEl.src.endsWith(src)) imgEl.src = src;
    $('[data-done="dates"]').textContent = S.arr && S.dep ? 'choisies' : 'à choisir';
    $('[data-done="dates"]').classList.toggle('done', !!(S.arr && S.dep));
    $('[data-done="room"]').textContent = room ? room.name : 'à choisir';
    $('[data-done="room"]').classList.toggle('done', !!room);
    return { L, total };
  }

  function render() {
    const r = ROOMS.find(x => x.id === S.room);
    if (r && !(fits(r) && roomFree(r))) S.room = null;
    $('[data-out="adults"]').textContent = S.adults;
    $('[data-out="kids"]').textContent = S.kids;
    $('[data-g="adults"][data-d="-1"]').disabled = S.adults <= 1;
    $('[data-g="adults"][data-d="1"]').disabled = guests() >= 4;
    $('[data-g="kids"][data-d="-1"]').disabled = S.kids <= 0;
    $('[data-g="kids"][data-d="1"]').disabled = guests() >= 4;
    renderCal(); renderRooms(); renderOpts(); renderSum();
  }

  /* ——— Envoi ——— */
  const form = $('#book'), errEl = $('[data-form-err]');
  const fieldOk = input => {
    const ok = input.checkValidity();
    const box = input.closest('.field, .check');
    if (box) box.classList.toggle('bad', !ok);
    input.setAttribute('aria-invalid', !ok);
    return ok;
  };
  $$('input[required], input[pattern], input[type=email]', form).forEach(i => i.addEventListener('blur', () => { if (i.value || i.type === 'checkbox') fieldOk(i); }));
  form.addEventListener('input', e => { const box = e.target.closest('.bad'); if (box) fieldOk(e.target); });
  form.addEventListener('change', e => { if (e.target.name === 'cgv') fieldOk(e.target); });

  form.addEventListener('submit', e => {
    e.preventDefault();
    errEl.textContent = '';
    if (!S.arr || !S.dep) { errEl.textContent = 'Choisissez vos dates d’arrivée et de départ.'; $('#s-dates').scrollIntoView({ block: 'start' }); monthsEl.querySelector('button:not(:disabled)')?.focus({ preventScroll: true }); return; }
    if (!S.room) { errEl.textContent = 'Choisissez une chambre.'; $('#s-room').scrollIntoView({ block: 'start' }); roomsEl.querySelector('input:not(:disabled)')?.focus({ preventScroll: true }); return; }
    const inputs = $$('input[name=first], input[name=last], input[name=mail], input[name=tel], input[name=cgv]', form);
    const bad = inputs.filter(i => !fieldOk(i));
    if (bad.length) { errEl.textContent = 'Quelques champs sont à compléter.'; bad[0].focus(); return; }
    const { L, total } = renderSum();
    const ref = 'ALB-' + Math.random().toString(36).slice(2, 6).toUpperCase();
    const dlg = $('#ok');
    $('#ok-t').textContent = `Merci, ${form.elements.first.value.trim()}.`;
    $('[data-ref]').textContent = ref;
    $('[data-ok-lines]').innerHTML = [...L.slice(0, 3), ['Total', eur(total)]].map(([a, b]) => `<div class="r"><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('');
    dlg.showModal();
  });

  render();
}
