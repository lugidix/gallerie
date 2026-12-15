/* controles-maison : comportements des contrôles redessinés.
   Prend en charge tout ce qui est dans .cm : <select> (repli si appearance: base-select manque,
   ou partout sous [data-cm-liste="js"]), input[data-calendrier] et input[type=date],
   input[type=number], input[type=range], input[type=file], input[switch].
   Après un ajout dynamique : CM.init(racine). Aucune dépendance. */
(() => {
  'use strict';
  const LANG = document.documentElement.lang || 'fr-FR';
  let compte = 0;
  const uid = (p) => `cm-${p}-${++compte}`;
  const emit = (el, ...types) => types.forEach((t) => el.dispatchEvent(new Event(t, { bubbles: true })));
  const BASE_SELECT = CSS.supports('appearance', 'base-select');
  const libelle = (el) => (el.labels?.[0]?.textContent || el.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ');
  const sansAccent = (s) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

  /* ================= Liste (select) : motif « combobox à sélection seule » ================= */
  function liste(sel) {
    if (sel.dataset.cmFait || sel.multiple || sel.size > 1) return;
    if (BASE_SELECT && !sel.closest('[data-cm-liste="js"]')) return; // le navigateur dessine à la charte
    sel.dataset.cmFait = '1';
    const label = sel.labels?.[0];
    if (label && !label.id) label.id = uid('lbl');
    const wrap = document.createElement('div'); wrap.className = 'cm-liste';
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'cm-liste-btn'; btn.id = uid('btn');
    btn.setAttribute('role', 'combobox'); btn.setAttribute('aria-haspopup', 'listbox'); btn.setAttribute('aria-expanded', 'false');
    const val = document.createElement('span'); val.className = 'cm-liste-val'; btn.append(val);
    const pop = document.createElement('ul');
    pop.className = 'cm-pop'; pop.id = uid('lb'); pop.setAttribute('role', 'listbox'); pop.hidden = true;
    btn.setAttribute('aria-controls', pop.id);
    if (label) { btn.setAttribute('aria-labelledby', label.id); pop.setAttribute('aria-labelledby', label.id); label.htmlFor = btn.id; }
    else if (sel.getAttribute('aria-label')) { btn.setAttribute('aria-label', sel.getAttribute('aria-label')); pop.setAttribute('aria-label', sel.getAttribute('aria-label')); }
    sel.classList.add('cm-cache'); sel.tabIndex = -1; sel.setAttribute('aria-hidden', 'true');
    sel.before(wrap); wrap.append(btn, pop, sel);

    let items = [], actif = -1, tape = '', minuteur;
    const ouvert = () => btn.getAttribute('aria-expanded') === 'true';
    const utilisable = (i) => i >= 0 && i < items.length && !sel.options[i].disabled && !sel.options[i].hidden;
    const suivant = (de, pas) => { let i = de; do i += pas; while (i >= -1 && i <= items.length && !utilisable(i) && i >= 0 && i < items.length); return utilisable(i) ? i : de; };

    function construire() {
      pop.replaceChildren(); let groupe = null;
      items = [...sel.options].map((o, i) => {
        const g = o.parentElement.tagName === 'OPTGROUP' ? o.parentElement : null;
        if (g && g !== groupe) { const h = document.createElement('li'); h.className = 'cm-groupe'; h.setAttribute('role', 'presentation'); h.textContent = g.label; pop.append(h); }
        groupe = g;
        const li = document.createElement('li');
        li.id = uid('opt'); li.className = 'cm-opt'; li.setAttribute('role', 'option'); li.textContent = o.textContent;
        li.hidden = o.hidden;
        if (o.disabled) li.setAttribute('aria-disabled', 'true');
        li.addEventListener('pointerdown', (e) => e.preventDefault()); // le focus reste sur le bouton
        li.addEventListener('pointermove', () => marquer(i, false));
        li.addEventListener('click', () => { if (utilisable(i)) { choisir(i); fermer(); } });
        pop.append(li); return li;
      });
      maj();
    }
    function maj() {
      const i = sel.selectedIndex;
      val.textContent = i >= 0 ? sel.options[i].textContent : (sel.dataset.vide || '');
      items.forEach((li, k) => li.setAttribute('aria-selected', String(k === i)));
      btn.disabled = sel.disabled;
      btn.toggleAttribute('data-vide', !sel.value);
    }
    function marquer(i, defiler = true) {
      if (!utilisable(i)) return;
      items[actif]?.classList.remove('actif'); actif = i; items[i].classList.add('actif');
      btn.setAttribute('aria-activedescendant', items[i].id);
      if (defiler) items[i].scrollIntoView({ block: 'nearest' });
    }
    function ouvrir() {
      if (ouvert() || sel.disabled) return;
      pop.hidden = false; btn.setAttribute('aria-expanded', 'true');
      const r = btn.getBoundingClientRect(), h = Math.min(pop.scrollHeight, 320) + 12;
      pop.classList.toggle('haut', innerHeight - r.bottom < h && r.top > innerHeight - r.bottom);
      marquer(utilisable(sel.selectedIndex) ? sel.selectedIndex : suivant(-1, 1));
      document.addEventListener('pointerdown', dehors, true);
    }
    function fermer() {
      if (!ouvert()) return;
      pop.hidden = true; btn.setAttribute('aria-expanded', 'false'); btn.removeAttribute('aria-activedescendant');
      document.removeEventListener('pointerdown', dehors, true);
    }
    const dehors = (e) => { if (!wrap.contains(e.target)) fermer(); };
    function choisir(i) {
      if (!utilisable(i)) return;
      if (sel.selectedIndex !== i) { sel.selectedIndex = i; emit(sel, 'input', 'change'); }
      btn.removeAttribute('aria-invalid'); maj();
    }
    function chercher(c) {
      clearTimeout(minuteur); tape += c; minuteur = setTimeout(() => { tape = ''; }, 600);
      const t = sansAccent(tape), depart = ouvert() ? actif + (tape.length === 1 ? 1 : 0) : 0;
      for (let j = 0; j < items.length; j++) {
        const i = (Math.max(0, depart) + j) % items.length;
        if (utilisable(i) && sansAccent(sel.options[i].textContent.trim()).startsWith(t)) { ouvert() ? marquer(i) : choisir(i); return; }
      }
    }
    // Entrée et Espace passent par le clic natif du bouton (detail === 0 au clavier)
    btn.addEventListener('click', (e) => {
      if (!ouvert()) return ouvrir();
      if (e.detail === 0) choisir(actif);
      fermer();
    });
    btn.addEventListener('keydown', (e) => {
      const k = e.key, lettre = k.length === 1 && k !== ' ' && !e.ctrlKey && !e.metaKey && !e.altKey;
      if (!ouvert()) {
        if (k === 'ArrowDown' || k === 'ArrowUp') { e.preventDefault(); ouvrir(); }
        else if (k === 'Home' || k === 'End') { e.preventDefault(); ouvrir(); marquer(k === 'Home' ? suivant(-1, 1) : suivant(items.length, -1)); }
        else if (lettre) chercher(k);
        return;
      }
      if (k === 'ArrowDown') { e.preventDefault(); if (!e.altKey) marquer(suivant(actif, 1)); }
      else if (k === 'ArrowUp') { e.preventDefault(); if (e.altKey) { choisir(actif); fermer(); } else marquer(suivant(actif, -1)); }
      else if (k === 'Home') { e.preventDefault(); marquer(suivant(-1, 1)); }
      else if (k === 'End') { e.preventDefault(); marquer(suivant(items.length, -1)); }
      else if (k === 'PageDown' || k === 'PageUp') { e.preventDefault(); let i = actif; for (let n = 0; n < 8; n++) i = suivant(i, k === 'PageDown' ? 1 : -1); marquer(i); }
      else if (k === 'Escape') { e.preventDefault(); fermer(); }
      else if (k === 'Tab') { choisir(actif); fermer(); }
      else if (lettre) chercher(k);
    });
    btn.addEventListener('blur', () => setTimeout(() => { if (!wrap.contains(document.activeElement)) fermer(); }));
    // le site change la valeur par le code : sel.dispatchEvent(new Event('change')) ou sel.cmMaj()
    sel.addEventListener('change', maj);
    sel.cmMaj = maj;
    sel.addEventListener('invalid', (e) => { e.preventDefault(); btn.setAttribute('aria-invalid', 'true'); });
    sel.form?.addEventListener('reset', () => setTimeout(maj));
    new MutationObserver(construire).observe(sel, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled', 'hidden', 'label'] });
    construire();
  }

  /* ================= Calendrier maison ================= */
  const ISO = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const midi = (y, m, j) => new Date(y, m, j, 12);
  const aujourdhui = () => { const t = new Date(); return midi(t.getFullYear(), t.getMonth(), t.getDate()); };
  const lire = (s) => {
    if (!s) return null;
    if (/^aujourd'?hui$/.test(s)) return aujourdhui();
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
    return m ? midi(+m[1], m[2] - 1, +m[3]) : null;
  };
  const ajout = (d, j) => midi(d.getFullYear(), d.getMonth(), d.getDate() + j);
  const decaleMois = (d, m) => { const n = new Date(d.getFullYear(), d.getMonth() + m + 1, 0).getDate(); return midi(d.getFullYear(), d.getMonth() + m, Math.min(d.getDate(), n)); };
  const lundi0 = (d) => (d.getDay() + 6) % 7;
  const fmt = {
    champ: new Intl.DateTimeFormat(LANG, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' }),
    court: new Intl.DateTimeFormat(LANG, { weekday: 'short', day: 'numeric', month: 'short' }), // data-format="court" : champ étroit
    mois: new Intl.DateTimeFormat(LANG, { month: 'long', year: 'numeric' }),
    jour: new Intl.DateTimeFormat(LANG, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
    jcourt: new Intl.DateTimeFormat(LANG, { weekday: 'short' }),
    jlong: new Intl.DateTimeFormat(LANG, { weekday: 'long' }),
  };
  const SEMAINE = [...Array(7)].map((_, i) => { const d = midi(2024, 0, 1 + i); return { court: fmt.jcourt.format(d).replace('.', ''), long: fmt.jlong.format(d) }; }); // 1er janv. 2024 = lundi

  function calendrier(inp) {
    if (inp.dataset.cmFait) return;
    inp.dataset.cmFait = '1';
    if (inp.type !== 'text') inp.type = 'text'; // un <input type=date> oublié est remplacé
    const valeur = document.createElement('input'); valeur.type = 'hidden';
    if (inp.name) { valeur.name = inp.name; inp.removeAttribute('name'); }
    inp.autocomplete = 'off'; inp.inputMode = 'none'; inp.spellcheck = false;
    inp.setAttribute('aria-haspopup', 'dialog'); inp.setAttribute('aria-expanded', 'false');
    if (!inp.placeholder) inp.placeholder = 'Choisir une date';
    const wrap = document.createElement('div'); wrap.className = 'cm-date';
    inp.before(wrap); wrap.append(inp, valeur);
    const icone = document.createElement('button');
    icone.type = 'button'; icone.className = 'cm-date-btn'; icone.tabIndex = -1; icone.setAttribute('aria-hidden', 'true');
    const pop = document.createElement('div');
    pop.className = 'cm-cal'; pop.id = uid('cal'); pop.hidden = true; pop.tabIndex = -1;
    pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', `Choisir : ${libelle(inp) || 'date'}`);
    inp.setAttribute('aria-controls', pop.id);
    pop.innerHTML = '<div class="cm-cal-tete"><button type="button" class="cm-cal-nav prec" aria-label="Mois précédent"></button>'
      + '<p class="cm-cal-mois" aria-live="polite"></p><button type="button" class="cm-cal-nav suiv" aria-label="Mois suivant"></button></div>'
      + `<table><thead><tr>${SEMAINE.map((j) => `<th scope="col" abbr="${j.long}">${j.court}</th>`).join('')}</tr></thead><tbody></tbody></table>`
      + '<div class="cm-cal-pied"><button type="button" class="cm-cal-lien auj">Aujourd’hui</button><button type="button" class="cm-cal-lien eff">Effacer</button></div>';
    wrap.append(icone, pop);
    const corps = pop.querySelector('tbody'), titre = pop.querySelector('.cm-cal-mois');
    const prec = pop.querySelector('.prec'), suiv = pop.querySelector('.suiv');
    let vue = null, focus = null, apercu = null;

    // liaison arrivée → départ : le départ porte data-apres="#arrivee"
    const debutLie = () => (inp.dataset.apres ? document.querySelector(inp.dataset.apres) : null);
    const finLiee = () => (inp.id ? document.querySelector(`[data-apres="#${CSS.escape(inp.id)}"]`) : null);
    const exclus = new Set((inp.dataset.exclure || '').split(',').map((s) => s.trim()).filter(Boolean));
    function bornes() {
      let min = lire(inp.dataset.min), max = lire(inp.dataset.max);
      const a = debutLie()?.cmDate?.();
      if (a) {
        const m = ajout(a, +(inp.dataset.ecart || 1)); if (!min || m > min) min = m;
        if (inp.dataset.ecartMax) { const x = ajout(a, +inp.dataset.ecartMax); if (!max || x < max) max = x; }
      }
      return { min, max };
    }
    const permis = (d) => { const { min, max } = bornes(); return !(min && d < min) && !(max && d > max) && !exclus.has(ISO(d)) && !(typeof inp.cmExclure === 'function' && inp.cmExclure(ISO(d))); };
    const choisie = () => lire(valeur.value);

    function plage() {
      const lie = debutLie();
      const a = lie ? lie.cmDate?.() : choisie();
      const b = lie ? (choisie() || apercu) : finLiee()?.cmDate?.();
      for (const el of corps.querySelectorAll('.cm-jour')) {
        const d = lire(el.dataset.iso);
        el.classList.toggle('entre', !!(a && b && d > a && d < b));
        el.classList.toggle('bout', !!(a && b && a < b && (ISO(d) === ISO(a) || ISO(d) === ISO(b))) && el.getAttribute('aria-pressed') !== 'true');
      }
    }
    function rendre() {
      const s = choisie(), { min, max } = bornes(), auj = ISO(aujourdhui());
      titre.textContent = fmt.mois.format(vue);
      const premier = lundi0(vue), nb = new Date(vue.getFullYear(), vue.getMonth() + 1, 0).getDate();
      corps.replaceChildren();
      for (let r = 0; r < 6; r++) { // toujours 6 rangs : la hauteur ne saute pas d'un mois à l'autre
        const tr = corps.insertRow();
        for (let c = 0; c < 7; c++) {
          const td = tr.insertCell(), j = r * 7 + c - premier + 1;
          if (j < 1 || j > nb) continue;
          const d = midi(vue.getFullYear(), vue.getMonth(), j), b = document.createElement('button');
          b.type = 'button'; b.className = 'cm-jour'; b.textContent = j; b.dataset.iso = ISO(d); b.tabIndex = -1;
          b.setAttribute('aria-label', fmt.jour.format(d));
          if (ISO(d) === auj) b.setAttribute('aria-current', 'date');
          if (!permis(d)) b.setAttribute('aria-disabled', 'true');
          if (s && ISO(d) === ISO(s)) b.setAttribute('aria-pressed', 'true');
          td.append(b);
        }
      }
      const memeMois = (d) => d && d.getMonth() === vue.getMonth() && d.getFullYear() === vue.getFullYear();
      const cible = memeMois(focus) ? focus : memeMois(s) ? s : midi(vue.getFullYear(), vue.getMonth(), 1);
      const fb = corps.querySelector(`[data-iso="${ISO(cible)}"]`); if (fb) fb.tabIndex = 0;
      prec.setAttribute('aria-disabled', String(!!(min && midi(vue.getFullYear(), vue.getMonth(), 0) < min)));
      suiv.setAttribute('aria-disabled', String(!!(max && midi(vue.getFullYear(), vue.getMonth() + 1, 1) > max)));
      plage();
    }
    function aller(d) {
      focus = d;
      if (d.getMonth() !== vue.getMonth() || d.getFullYear() !== vue.getFullYear()) { vue = midi(d.getFullYear(), d.getMonth(), 1); rendre(); }
      corps.querySelectorAll('.cm-jour').forEach((x) => { x.tabIndex = -1; });
      const fb = corps.querySelector(`[data-iso="${ISO(d)}"]`); if (fb) { fb.tabIndex = 0; fb.focus(); }
    }
    function placer() {
      pop.classList.remove('haut', 'droite');
      if (matchMedia('(max-width: 520px)').matches) return;
      const r = inp.getBoundingClientRect(), h = pop.offsetHeight, w = pop.offsetWidth;
      if (innerHeight - r.bottom < h + 12 && r.top > h + 12) pop.classList.add('haut');
      if (r.left + w > innerWidth - 8) pop.classList.add('droite');
    }
    function ouvrir() {
      if (!pop.hidden || inp.disabled) return;
      const s = choisie(), { min } = bornes(), base = s || (min && min > aujourdhui() ? min : aujourdhui());
      vue = midi(base.getFullYear(), base.getMonth(), 1); focus = base; apercu = null;
      rendre(); pop.hidden = false; inp.setAttribute('aria-expanded', 'true'); placer();
      document.addEventListener('pointerdown', dehors, true);
      corps.querySelector('[tabindex="0"]')?.focus();
    }
    function fermer(rendreFocus = true) {
      if (pop.hidden) return;
      pop.hidden = true; inp.setAttribute('aria-expanded', 'false');
      document.removeEventListener('pointerdown', dehors, true);
      if (rendreFocus) inp.focus();
    }
    const dehors = (e) => { if (!wrap.contains(e.target)) fermer(false); };
    function fixer(d, { ferme = true, silence = false } = {}) {
      valeur.value = d ? ISO(d) : ''; inp.value = d ? (inp.dataset.format === 'court' ? fmt.court : fmt.champ).format(d) : '';
      inp.removeAttribute('aria-invalid');
      const fin = finLiee(); // un départ antérieur à la nouvelle arrivée est effacé
      if (fin && d) { const f = fin.cmDate?.(); if (f && f <= d) fin.cmFixer(null); }
      if (!silence) { emit(valeur, 'input', 'change'); emit(inp, 'input', 'change'); }
      if (ferme) {
        fermer();
        const s = d && inp.dataset.suite && document.querySelector(inp.dataset.suite);
        if (s?.cmOuvrir) setTimeout(() => s.cmOuvrir());
      }
    }
    inp.cmDate = choisie;
    inp.cmFixer = (v) => fixer(typeof v === 'string' ? lire(v) : v, { ferme: false });
    inp.cmOuvrir = () => { inp.focus(); ouvrir(); };

    inp.addEventListener('click', ouvrir);
    icone.addEventListener('click', () => (pop.hidden ? (inp.focus(), ouvrir()) : fermer()));
    inp.addEventListener('beforeinput', (e) => e.preventDefault()); // la date se choisit dans le calendrier
    inp.addEventListener('keydown', (e) => {
      if (['ArrowDown', 'Enter', ' '].includes(e.key)) { e.preventDefault(); ouvrir(); }
      else if (e.key === 'Backspace' || e.key === 'Delete') { e.preventDefault(); fixer(null, { ferme: false }); }
    });
    corps.addEventListener('click', (e) => {
      const b = e.target.closest('.cm-jour');
      if (b && b.getAttribute('aria-disabled') !== 'true') fixer(lire(b.dataset.iso));
    });
    corps.addEventListener('keydown', (e) => {
      const b = e.target.closest('.cm-jour'); if (!b) return;
      const d = lire(b.dataset.iso), rtl = getComputedStyle(pop).direction === 'rtl';
      const cible = {
        ArrowLeft: () => ajout(d, rtl ? 1 : -1), ArrowRight: () => ajout(d, rtl ? -1 : 1),
        ArrowUp: () => ajout(d, -7), ArrowDown: () => ajout(d, 7),
        Home: () => ajout(d, -lundi0(d)), End: () => ajout(d, 6 - lundi0(d)),
        PageUp: () => decaleMois(d, e.shiftKey ? -12 : -1), PageDown: () => decaleMois(d, e.shiftKey ? 12 : 1),
      }[e.key];
      if (cible) { e.preventDefault(); aller(cible()); }
    });
    if (inp.dataset.apres) {
      corps.addEventListener('pointerover', (e) => { const b = e.target.closest('.cm-jour'); apercu = b && b.getAttribute('aria-disabled') !== 'true' ? lire(b.dataset.iso) : null; plage(); });
      corps.addEventListener('pointerleave', () => { apercu = null; plage(); });
      corps.addEventListener('focusin', (e) => { const b = e.target.closest('.cm-jour'); if (b && b.getAttribute('aria-disabled') !== 'true') { apercu = lire(b.dataset.iso); plage(); } });
    }
    const changerMois = (m) => { focus = decaleMois(focus || vue, m); vue = midi(focus.getFullYear(), focus.getMonth(), 1); rendre(); };
    prec.addEventListener('click', () => { if (prec.getAttribute('aria-disabled') !== 'true') changerMois(-1); });
    suiv.addEventListener('click', () => { if (suiv.getAttribute('aria-disabled') !== 'true') changerMois(1); });
    pop.querySelector('.auj').addEventListener('click', () => aller(aujourdhui()));
    pop.querySelector('.eff').addEventListener('click', () => fixer(null));
    pop.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); fermer(); } });
    wrap.addEventListener('focusout', (e) => { if (!pop.hidden && !wrap.contains(e.relatedTarget)) fermer(false); });
    inp.form?.addEventListener('reset', () => setTimeout(() => fixer(lire(inp.defaultValue), { ferme: false, silence: true })));
    fixer(lire(inp.value || inp.dataset.valeur || ''), { ferme: false, silence: true });
  }

  /* ================= Compteur (number) ================= */
  function compteur(inp) {
    if (inp.dataset.cmFait || inp.dataset.pas === 'non') return;
    inp.dataset.cmFait = '1';
    const nom = libelle(inp);
    const bouton = (signe, texte) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'cm-pas-btn'; b.textContent = signe; b.setAttribute('aria-label', nom ? `${texte} : ${nom}` : texte); return b; };
    const moins = bouton('−', 'Retirer'), plus = bouton('+', 'Ajouter');
    const w = document.createElement('div'); w.className = 'cm-pas';
    inp.before(w); w.append(moins, inp, plus); inp.inputMode = 'numeric';
    const maj = () => {
      const v = inp.valueAsNumber;
      moins.disabled = inp.disabled || (inp.min !== '' && v <= +inp.min);
      plus.disabled = inp.disabled || (inp.max !== '' && v >= +inp.max);
      if (document.activeElement?.disabled) inp.focus();
    };
    const pas = (s) => { if (Number.isNaN(inp.valueAsNumber)) inp.value = inp.min || 0; else s > 0 ? inp.stepUp() : inp.stepDown(); emit(inp, 'input', 'change'); maj(); };
    moins.addEventListener('click', () => pas(-1)); plus.addEventListener('click', () => pas(1));
    inp.addEventListener('input', maj); inp.cmMaj = maj; maj();
  }

  /* ================= Curseur (range) ================= */
  function curseur(r) {
    if (r.dataset.cmFait) return;
    r.dataset.cmFait = '1';
    const sortie = r.dataset.sortie && document.querySelector(r.dataset.sortie);
    const maj = () => {
      r.style.setProperty('--cm-min', r.min || 0); r.style.setProperty('--cm-max', r.max || 100); r.style.setProperty('--cm-val', r.value);
      if (sortie) { const t = (r.dataset.prefixe || '') + Number(r.value).toLocaleString(LANG) + (r.dataset.unite || ''); sortie.textContent = t; r.setAttribute('aria-valuetext', t); }
    };
    r.addEventListener('input', maj); r.cmMaj = maj; maj();
  }

  /* ================= Fichier ================= */
  function fichier(inp) {
    if (inp.dataset.cmFait) return;
    inp.dataset.cmFait = '1';
    const vide = inp.dataset.vide || (inp.multiple ? 'Aucun fichier' : 'Aucun fichier choisi');
    const lab = document.createElement('label'); lab.className = 'cm-fichier';
    const bouton = document.createElement('span'); bouton.className = 'cm-fichier-btn'; bouton.textContent = inp.dataset.texte || (inp.multiple ? 'Choisir des fichiers' : 'Choisir un fichier');
    const nom = document.createElement('span'); nom.className = 'cm-fichier-nom'; nom.textContent = vide;
    inp.before(lab); inp.classList.add('cm-cache'); lab.append(inp, bouton, nom);
    const maj = () => { const f = [...inp.files]; nom.textContent = f.length ? (f.length === 1 ? f[0].name : `${f.length} fichiers`) : vide; lab.classList.toggle('plein', f.length > 0); };
    inp.addEventListener('change', maj);
    lab.addEventListener('dragover', (e) => { e.preventDefault(); lab.classList.add('survol'); });
    lab.addEventListener('dragleave', () => lab.classList.remove('survol'));
    lab.addEventListener('drop', (e) => { e.preventDefault(); lab.classList.remove('survol'); if (e.dataTransfer.files.length) { inp.files = e.dataTransfer.files; emit(inp, 'input', 'change'); } });
  }

  function init(racine = document) {
    const q = (s) => [...racine.querySelectorAll(s)].filter((el) => el.closest('.cm'));
    q('select').forEach(liste);
    q('input[data-calendrier], input[type=date]').forEach(calendrier);
    q('input[type=number]').forEach(compteur);
    q('input[type=range]').forEach(curseur);
    q('input[type=file]').forEach(fichier);
    if (!('switch' in HTMLInputElement.prototype)) q('input[type=checkbox][switch], input[type=checkbox].cm-inter').forEach((i) => i.setAttribute('role', 'switch'));
  }
  window.CM = { init };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => init());
  else init();
})();
