/* Hôtel Albâtre — comportements communs à toutes les pages. */
{
  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* En-tête : plein dès qu'on quitte le haut de page */
  const top = $('.top');
  const sentinel = document.createElement('div');
  sentinel.style.cssText = 'position:absolute;top:0;left:0;width:1px;height:90px;pointer-events:none';
  document.body.prepend(sentinel);
  const headObs = new IntersectionObserver(([e]) => top.classList.toggle('solid', !e.isIntersecting));
  headObs.observe(sentinel);

  /* Menu mobile */
  const burger = $('.burger');
  const setMenu = open => {
    top.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', open);
    burger.querySelector('span').textContent = open ? 'Fermer' : 'Menu';
    document.body.style.overflow = open ? 'hidden' : '';
  };
  burger.addEventListener('click', () => setMenu(!top.classList.contains('open')));
  $$('.nav a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape' && top.classList.contains('open')) { setMenu(false); burger.focus(); } });

  /* Apparitions au défilement (une fois) */
  const revealObs = new IntersectionObserver(entries => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in'); revealObs.unobserve(e.target); }
  }, { rootMargin: '0px 0px -12% 0px' });
  const revealables = $$('.ph, .rv, [data-rv]');
  if (REDUCED) revealables.forEach(el => el.classList.add('in'));
  else revealables.forEach(el => revealObs.observe(el));
  requestAnimationFrame(() => $$('.hero').forEach(h => h.classList.add('in')));

  /* Dessins des chiffres : joués une fois, boucles seulement à l'écran */
  const loopObs = new IntersectionObserver(entries => {
    for (const e of entries) {
      e.target.classList.toggle('loop', e.isIntersecting && !REDUCED);
      if (e.isIntersecting && !e.target.classList.contains('play')) {
        e.target.classList.add('play');
        $$('[data-count]', e.target).forEach(countUp);
      }
    }
  }, { threshold: .3 });
  $$('[data-loop]').forEach(el => loopObs.observe(el));

  function countUp(el) {
    const end = +el.dataset.count;
    if (REDUCED) { el.firstChild.nodeValue = end; return; }
    const t0 = performance.now(), dur = 1800;
    const step = t => {
      const k = Math.min(1, (t - t0) / dur), e = 1 - (1 - k) ** 4;
      el.firstChild.nodeValue = Math.round(end * e);
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /* Marée : modèle semi-diurne (12 h 25), indicatif */
  const tideEls = $$('[data-tide]');
  if (tideEls.length) {
    const T = 12.42 * 3600e3;
    const REF = new Date(2026, 0, 1, 10, 12).getTime();
    const LUNE = 14.77 * 86400e3;
    const hm = d => `${d.getHours()} h ${String(d.getMinutes()).padStart(2, '0')}`;
    const render = () => {
      const now = Date.now();
      const phase = (((now - REF) % T) + T) % T / T;
      const level = Math.cos(2 * Math.PI * phase);
      const rising = phase > .5;
      const next = new Date(now + (rising ? (1 - phase) : (.5 - phase)) * T);
      const coef = Math.round(72 + 26 * Math.cos(2 * Math.PI * ((now - REF) % LUNE) / LUNE));
      for (const el of tideEls) {
        el.querySelector('b').textContent = rising ? 'La mer monte' : 'La mer descend';
        el.querySelector('small').textContent = `${rising ? 'Pleine mer' : 'Basse mer'} à ${hm(next)} · coefficient ${coef}`;
        el.querySelector('.lvl').setAttribute('y', (15 - level * 9).toFixed(1));
      }
    };
    render();
    setInterval(render, 60e3);
  }

  /* Une journée : défilement horizontal natif */
  $$('[data-day]').forEach(box => {
    const list = $('.day', box), prev = $('[data-prev]', box), next = $('[data-next]', box), bar = $('.track i', box);
    const items = $$('li', list);
    const stepW = () => items[0].getBoundingClientRect().width + parseFloat(getComputedStyle(list).columnGap || 0);
    const go = dir => list.scrollBy({ left: dir * stepW(), behavior: REDUCED ? 'auto' : 'smooth' });
    prev.addEventListener('click', () => go(-1));
    next.addEventListener('click', () => go(1));
    list.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
    });
    let raf = 0;
    const update = () => {
      raf = 0;
      const max = list.scrollWidth - list.clientWidth;
      const p = max > 0 ? list.scrollLeft / max : 1;
      const seen = list.clientWidth / list.scrollWidth;
      bar.style.setProperty('--p', (seen + (1 - seen) * p).toFixed(3));
      prev.disabled = list.scrollLeft < 4;
      next.disabled = list.scrollLeft > max - 4;
    };
    list.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
    addEventListener('resize', update);
    update();
  });

  /* Lettre d'information (démonstration : rien n'est envoyé) */
  $$('form.news').forEach(f => f.addEventListener('submit', e => {
    e.preventDefault();
    const input = f.querySelector('input'), msg = f.nextElementSibling;
    if (!input.checkValidity()) { msg.textContent = 'Cette adresse ne semble pas complète.'; input.focus(); return; }
    msg.textContent = 'Merci. Démonstration : aucune adresse n’a été envoyée.';
    f.reset();
  }));

  /* Réservation rapide : on passe les dates à la page Réserver */
  /* Formulaire rapide : les dates passent par le calendrier maison (controles.js),
     qui range la valeur ISO dans un champ caché du même nom. */
  const quick = () => $$('form[data-quick]').forEach(f => {
    const arr = $('#q-arr', f), dep = $('#q-dep', f);
    const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const d0 = new Date(); d0.setDate(d0.getDate() + 14);
    const d1 = new Date(d0); d1.setDate(d1.getDate() + 2);
    arr.cmFixer?.(iso(d0)); dep.cmFixer?.(iso(d1));
    f.addEventListener('submit', e => {
      e.preventDefault();
      const a = f.elements.arr.value, d = f.elements.dep.value;
      if (!a || !d) { const vide = a ? dep : arr; vide.setAttribute('aria-invalid', 'true'); vide.cmOuvrir?.(); return; }
      try { sessionStorage.setItem('albatre-quick', JSON.stringify({ arr: a, dep: d, guests: f.elements.guests.value })); } catch {}
      location.href = 'reserver.html';
    });
  });
  // après controles.js, qui pose les calendriers au chargement du DOM
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', quick) : quick();
}
