/* ==========================================================
   Marge — comportements et mouvement.
   Mouvement : langage anim-elyse (scroll natif lissé par scrub: 1,
   lignes masquées, masque à 30 tranches, swaps « sortie sèche,
   entrée ample », auto-scroll qui suspend les déclencheurs).
   ========================================================== */
(() => {
  'use strict';

  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const sansAccent = (s) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
  const nombre = new Intl.NumberFormat('fr-FR');
  const annonce = $('#annonce');
  const dire = (txt) => { annonce.textContent = ''; requestAnimationFrame(() => { annonce.textContent = txt; }); };
  const pret = () => document.documentElement.classList.add('pret');
  setTimeout(pret, 3000); // filet : la page ne reste jamais masquée

  /* ================= Horaires : statut en direct ================= */
  const HORAIRES = { 0: [13, 18], 1: null, 2: [10, 19], 3: [10, 19], 4: [10, 22], 5: [10, 19], 6: [10, 19] };
  const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  const ferie = (d) => (d.getMonth() === 11 && d.getDate() === 25) || (d.getMonth() === 0 && d.getDate() === 1);

  function majStatut() {
    const now = new Date();
    const j = now.getDay();
    const h = now.getHours() + now.getMinutes() / 60;
    const plage = ferie(now) ? null : HORAIRES[j];
    let ouvert = false;
    let texte;
    if (plage && h >= plage[0] && h < plage[1]) {
      ouvert = true;
      texte = `Ouvert · ferme à ${plage[1]} h`;
    } else if (plage && h < plage[0]) {
      texte = `Fermé · ouvre à ${plage[0]} h`;
    } else {
      let k = 1;
      for (; k <= 7; k++) {
        const d = new Date(now); d.setDate(now.getDate() + k);
        if (!ferie(d) && HORAIRES[d.getDay()]) break;
      }
      const jour = (j + k) % 7;
      texte = `Fermé · ouvre ${k === 1 ? 'demain' : JOURS[jour]} à ${HORAIRES[jour][0]} h`;
    }
    $$('[data-statut]').forEach((el) => {
      el.classList.toggle('ouvert', ouvert);
      $('[data-statut-texte]', el).textContent = texte;
    });
    $$('[data-statut-copie]').forEach((el) => { el.textContent = texte; });
    $$('.horaires tr').forEach((tr) => tr.classList.toggle('aujourdhui', Number(tr.dataset.jour) === j));
  }
  majStatut();
  setInterval(majStatut, 60_000);
  $$('[data-annee]').forEach((el) => { el.textContent = new Date().getFullYear(); });

  /* ================= Catalogue ================= */
  const FONDS = [
    { type: 'livre', label: 'Roman', titre: 'Les Années', auteur: 'Annie Ernaux', annee: 2008, cote: 'R ERN', retour: null, mots: 'memoire autobiographie', top: 1 },
    { type: 'bd', label: 'Bande dessinée', titre: 'Persepolis', auteur: 'Marjane Satrapi', annee: 2000, cote: 'BD SAT', retour: '9 janv.', mots: 'iran enfance', top: 2 },
    { type: 'musique', label: 'Vinyle', titre: 'Kind of Blue', auteur: 'Miles Davis', annee: 1959, cote: '1.2 DAV', retour: null, mots: 'jazz trompette disque', top: 3 },
    { type: 'jeu', label: 'Jeu', titre: 'Dixit', auteur: 'Jean-Louis Roubira', annee: 2008, cote: 'J DIX', retour: null, mots: 'jeu de societe famille cartes', top: 4 },
    { type: 'livre', label: 'Jeunesse', titre: 'Le Petit Prince', auteur: 'Antoine de Saint-Exupéry', annee: 1943, cote: 'JR SAI', retour: '22 déc.', mots: 'jeunesse conte', top: 5 },
    { type: 'film', label: 'Film', titre: 'Le Voyage de Chihiro', auteur: 'Hayao Miyazaki', annee: 2001, cote: 'F MIY', retour: null, mots: 'animation japon dvd', top: 6 },
    { type: 'livre', label: 'Roman', titre: "L'Étranger", auteur: 'Albert Camus', annee: 1942, cote: 'R CAM', retour: '9 janv.', mots: 'absurde classique' },
    { type: 'livre', label: 'Roman', titre: 'Vingt mille lieues sous les mers', auteur: 'Jules Verne', annee: 1870, cote: 'R VER', retour: null, mots: 'aventure mer classique' },
    { type: 'livre', label: 'Roman', titre: 'Madame Bovary', auteur: 'Gustave Flaubert', annee: 1857, cote: 'R FLA', retour: null, mots: 'classique' },
    { type: 'livre', label: 'Essai', titre: 'Une chambre à soi', auteur: 'Virginia Woolf', annee: 1929, cote: '823 WOO', retour: null, mots: 'feminisme ecriture' },
    { type: 'livre', label: 'Poésie', titre: 'Alcools', auteur: 'Guillaume Apollinaire', annee: 1913, cote: '841 APO', retour: null, mots: 'poesie' },
    { type: 'livre', label: 'Récit', titre: 'La Place', auteur: 'Annie Ernaux', annee: 1983, cote: 'R ERN', retour: '30 déc.', mots: 'pere memoire' },
    { type: 'bd', label: 'Bande dessinée', titre: 'Maus', auteur: 'Art Spiegelman', annee: 1986, cote: 'BD SPI', retour: null, mots: 'histoire guerre' },
    { type: 'bd', label: 'Bande dessinée', titre: 'Le Lotus bleu', auteur: 'Hergé', annee: 1936, cote: 'BD HER', retour: null, mots: 'tintin aventure jeunesse' },
    { type: 'musique', label: 'CD', titre: 'Variations Goldberg', auteur: 'Glenn Gould', annee: 1955, cote: '3.2 BAC', retour: null, mots: 'bach piano classique' },
    { type: 'musique', label: 'Vinyle', titre: 'Mezzanine', auteur: 'Massive Attack', annee: 1998, cote: '2.5 MAS', retour: '4 janv.', mots: 'electronique trip hop disque' },
    { type: 'film', label: 'Film', titre: 'Les Glaneurs et la Glaneuse', auteur: 'Agnès Varda', annee: 2000, cote: 'F VAR', retour: null, mots: 'documentaire dvd' },
    { type: 'jeu', label: 'Jeu', titre: 'Codenames', auteur: 'Vlaada Chvátil', annee: 2015, cote: 'J COD', retour: '27 déc.', mots: 'jeu de societe mots' },
    { type: 'livre', label: 'Jeunesse', titre: 'Max et les Maximonstres', auteur: 'Maurice Sendak', annee: 1963, cote: 'JA SEN', retour: null, mots: 'album jeunesse' },
  ];
  const TYPES = { '': 'tout le fonds', livre: 'les livres', bd: 'les bandes dessinées', musique: 'la musique', film: 'les films', jeu: 'les jeux' };
  const liste = $('#resultats');
  const vide = $('#resultats-vide');
  const resume = $('[data-resume]');

  function ligneResultat(d) {
    const dispo = !d.retour;
    const li = document.createElement('li');
    li.className = 'res';
    li.innerHTML = `
      <span class="res-type"></span>
      <p class="res-titre"><span class="t"></span><span class="res-auteur"></span></p>
      <span class="res-annee"></span>
      <span class="res-cote"></span>
      <span class="res-etat${dispo ? ' dispo' : ''}"></span>
      <button class="btn btn-ligne" type="button" aria-pressed="false"></button>`;
    $('.res-type', li).textContent = d.label;
    $('.t', li).textContent = d.titre;
    $('.res-auteur', li).textContent = d.auteur;
    $('.res-annee', li).textContent = d.annee;
    $('.res-cote', li).textContent = d.cote;
    $('.res-etat', li).textContent = dispo ? 'En rayon' : `Emprunté, retour le ${d.retour}`;
    const b = $('button', li);
    const libre = dispo ? 'Mettre de côté' : 'Réserver';
    b.textContent = libre;
    b.setAttribute('aria-label', `${libre} : ${d.titre}`);
    b.addEventListener('click', () => {
      const fait = b.getAttribute('aria-pressed') !== 'true';
      b.setAttribute('aria-pressed', String(fait));
      b.textContent = fait ? (dispo ? 'Mis de côté' : 'Réservé') : libre;
      dire(fait ? `${d.titre} : ${dispo ? 'mis de côté 3 jours à l’accueil' : 'réservé, on vous prévient au retour'}.` : `${d.titre} : demande annulée.`);
    });
    return li;
  }

  function chercher(q = '', type = '') {
    const mots = sansAccent(q).split(/\s+/).filter(Boolean);
    let res;
    if (!mots.length && !type) {
      res = FONDS.filter((d) => d.top).sort((a, b) => a.top - b.top);
      resume.textContent = 'Les documents les plus demandés de décembre, tous types confondus. Cherchez plus haut pour fouiller le fonds entier.';
    } else {
      res = FONDS.filter((d) => {
        if (type && d.type !== type) return false;
        const meule = sansAccent(`${d.titre} ${d.auteur} ${d.label} ${d.mots}`);
        return mots.every((m) => meule.includes(m));
      });
      const n = res.length;
      const quoi = q.trim() ? ` pour « ${q.trim()} »` : '';
      resume.textContent = `${n} résultat${n > 1 ? 's' : ''}${quoi} dans ${TYPES[type]}.`;
    }
    liste.replaceChildren(...res.map(ligneResultat));
    vide.hidden = res.length > 0;
    if (window.gsap && !REDUCED) {
      gsap.fromTo(liste.children, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.8, stagger: 0.05, ease: 'power3.out', overwrite: true });
    }
    return res.length;
  }

  const formRecherche = $('#form-recherche');
  const champQ = $('#q');
  const champType = $('#type');
  const poserType = (v) => {
    champType.value = v;
    champType.dispatchEvent(new Event('input', { bubbles: true }));
    champType.dispatchEvent(new Event('change', { bubbles: true }));
  };
  formRecherche.addEventListener('submit', (e) => {
    e.preventDefault();
    chercher(champQ.value, champType.value);
    allerA($('#catalogue'));
  });
  $$('[data-suggere]').forEach((b) => b.addEventListener('click', () => {
    champQ.value = b.dataset.suggere;
    if ('type' in b.dataset) poserType(b.dataset.type);
    chercher(champQ.value, champType.value);
  }));
  chercher();

  /* ================= Agenda : filtres et inscriptions ================= */
  const rdvs = $$('.rdv');
  $$('input[name="cat"]').forEach((r) => r.addEventListener('change', () => {
    const cat = r.value;
    const visibles = rdvs.filter((li) => {
      const ok = !cat || li.dataset.cat === cat;
      li.hidden = !ok;
      return ok;
    });
    dire(`${visibles.length} rendez-vous affiché${visibles.length > 1 ? 's' : ''}.`);
    if (window.gsap && !REDUCED) gsap.fromTo(visibles, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.8, stagger: 0.06, overwrite: true });
    if (window.ScrollTrigger) ScrollTrigger.refresh();
  }));
  $$('[data-inscrire]').forEach((b) => b.addEventListener('click', () => {
    const fait = b.getAttribute('aria-pressed') !== 'true';
    const titre = $('h3', b.closest('.rdv')).textContent;
    b.setAttribute('aria-pressed', String(fait));
    b.textContent = fait ? 'Inscrit' : "S'inscrire";
    dire(fait ? `Inscription notée : ${titre}.` : `Inscription annulée : ${titre}.`);
  }));

  /* ================= Formulaires ================= */
  const MAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  function marquer(input, err, faux) {
    input.setAttribute('aria-invalid', String(faux));
    err.hidden = !faux;
    return faux;
  }

  const formResa = $('#form-resa');
  // calendrier : 14 jours devant soi, lundis et jours fériés fermés
  const rDate = $('#r-date');
  const isoLocal = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const limite = new Date(); limite.setDate(limite.getDate() + 14);
  rDate.dataset.max = isoLocal(limite);
  rDate.cmExclure = (s) => { const d = new Date(`${s}T12:00`); return !HORAIRES[d.getDay()] || ferie(d); };
  const pers = $('#r-pers');
  const PLACES = { box: 2, groupe: 8, cabine: 1 };
  $$('input[name="espace"]', formResa).forEach((r) => r.addEventListener('change', () => {
    const max = PLACES[r.value];
    pers.max = max;
    if (Number(pers.value) > max) pers.value = max;
    pers.dispatchEvent(new Event('input', { bubbles: true }));
  }));
  formResa.addEventListener('submit', (e) => {
    e.preventDefault();
    const date = $('#r-date');
    const creneau = $('#r-creneau');
    const carte = $('#r-carte');
    const mail = $('#r-mail');
    const fautes = [
      marquer(date, $('#r-date-err'), !date.value.trim()),
      marquer(creneau, $('#r-creneau-err'), !creneau.value),
      marquer(carte, $('#r-carte-err'), !/^\d{8}$/.test(carte.value.replace(/\s/g, ''))),
      marquer(mail, $('#r-mail-err'), !MAIL.test(mail.value.trim())),
    ];
    const premier = [date, creneau, carte, mail][fautes.indexOf(true)];
    if (premier) {
      const cible = premier.closest('.champ').querySelector('.cm-liste-btn, .cm-date-btn') || premier;
      cible.focus();
      return;
    }
    const espace = $('input[name="espace"]:checked', formResa).closest('label').querySelector('b').textContent;
    const conf = $('#confirmation');
    conf.innerHTML = `<h3>C'est noté.</h3><p>Présentez votre carte à l'accueil en arrivant. La place est gardée quinze minutes.</p>
      <dl><dt>Espace</dt><dd></dd><dt>Jour</dt><dd></dd><dt>Créneau</dt><dd></dd><dt>Personnes</dt><dd></dd></dl>
      <p class="meta">Démonstration : aucune donnée n'est envoyée.</p>`;
    const dd = $$('dd', conf);
    dd[0].textContent = espace;
    dd[1].textContent = date.value;
    dd[2].textContent = creneau.selectedOptions[0].textContent;
    dd[3].textContent = pers.value;
    conf.hidden = false;
    conf.focus();
    if (window.gsap && !REDUCED) gsap.from(conf, { opacity: 0, y: 24, duration: 0.8 });
  });

  const formLettre = $('#form-lettre');
  formLettre.addEventListener('submit', (e) => {
    e.preventDefault();
    const mail = $('#l-mail');
    if (marquer(mail, $('#l-mail-err'), !MAIL.test(mail.value.trim()))) { mail.focus(); return; }
    const merci = $('#lettre-merci');
    merci.textContent = `Merci. La prochaine lettre part mardi vers ${mail.value.trim()} (démonstration : rien n'est envoyé).`;
    merci.hidden = false;
  });
  // L'erreur s'efface dès que la saisie redevient correcte
  $$('input, select').forEach((el) => el.addEventListener('change', () => {
    if (el.getAttribute('aria-invalid') !== 'true') return;
    const err = document.getElementById(el.getAttribute('aria-describedby'));
    const ok = el.type === 'email' ? MAIL.test(el.value.trim()) : el.id === 'r-carte' ? /^\d{8}$/.test(el.value.replace(/\s/g, '')) : !!el.value;
    if (ok && err) marquer(el, err, false);
  }));

  /* ================= Menu mobile (<dialog> modal) ================= */
  const menu = $('#menu');
  const menuBtn = $('.menu-btn');
  menuBtn.addEventListener('click', () => { menu.showModal(); menuBtn.setAttribute('aria-expanded', 'true'); });
  $('.menu-fermer').addEventListener('click', () => menu.close());
  menu.addEventListener('close', () => menuBtn.setAttribute('aria-expanded', 'false'));

  /* ================= Auto-scroll suspendu (anim-elyse 06) ================= */
  let voyage = false;
  function enteteHauteur() { return $('.entete').offsetHeight; }
  function allerA(cible) {
    if (!cible) return;
    const fin = () => {
      if (!cible.hasAttribute('tabindex')) cible.setAttribute('tabindex', '-1');
      cible.focus({ preventScroll: true });
    };
    const decalage = cible.id === 'haut' || cible.id === 'espaces' ? 0 : enteteHauteur();
    if (!window.gsap || !window.ScrollToPlugin || REDUCED) {
      window.scrollTo({ top: cible.getBoundingClientRect().top + scrollY - decalage, behavior: REDUCED ? 'auto' : 'smooth' });
      fin();
      return;
    }
    if (voyage) return;
    voyage = true;
    const triggers = ScrollTrigger.getAll();
    triggers.forEach((st) => st.disable(false));
    let tween;
    const annuler = () => { tween && tween.kill(); terminer(); };
    function terminer() {
      window.removeEventListener('wheel', annuler);
      window.removeEventListener('touchstart', annuler);
      window.removeEventListener('keydown', annuler);
      triggers.forEach((st) => st.enable(false));
      ScrollTrigger.refresh(true);
      ScrollTrigger.update();
      voyage = false;
      fin();
    }
    window.addEventListener('wheel', annuler, { passive: true });
    window.addEventListener('touchstart', annuler, { passive: true });
    window.addEventListener('keydown', annuler);
    tween = gsap.to(window, {
      scrollTo: { y: cible, offsetY: decalage, autoKill: false },
      duration: 1.2, ease: 'power2.inOut', onComplete: terminer,
    });
  }
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || a.hash.length < 2) return;
    const cible = document.getElementById(decodeURIComponent(a.hash.slice(1)));
    if (!cible) return;
    e.preventDefault();
    if (menu.open) menu.close();
    allerA(cible);
  });

  /* ================= Mouvement ================= */
  const debut = () => {
    if (!window.gsap || !window.ScrollTrigger) { pret(); return; }
    gsap.registerPlugin(ScrollTrigger, SplitText, ScrollToPlugin);
    gsap.defaults({ ease: 'power3.out' });
    initEntete();
    initHero();
    initLignes();
    initChiffres();
    initImages();
    initEspaces();
    initCollections();
    initCascades();
    ScrollTrigger.refresh();
  };
  Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 2500))]).then(debut);

  /* --- En-tête à deux états, dès 1 px (anim-elyse 07) --- */
  function initEntete() {
    // lecture de scrollY seulement (aucune mesure de boîte) : sûr au défilement
    const maj = () => document.body.classList.toggle('is-scrolled', scrollY > 1);
    addEventListener('scroll', maj, { passive: true });
    maj();
  }

  /* --- Intro et parallaxe 3 couches (anim-elyse 02) --- */
  function initHero() {
    if (REDUCED) { pret(); return; }
    const titre = SplitText.create('[data-hero="title"]', { type: 'chars', mask: 'chars' });
    const mots = SplitText.create('[data-hero="title-min"]', { type: 'words' });
    gsap.set(titre.chars, { yPercent: 100 });
    gsap.set(mots.words, { opacity: 0, y: 30, rotationX: -45 });
    gsap.set(['[data-hero="subtitle"]', '.recherche'], { opacity: 0, y: 40 });
    gsap.set('[data-hero="scroll"]', { opacity: 0, y: 20 });
    gsap.set('[data-hero="nav"]', { opacity: 0, yPercent: -100 });
    gsap.set('[data-hero="line"]', { opacity: 0, scaleX: 0 });
    pret();

    gsap.timeline()
      .to(titre.chars, { yPercent: 0, duration: 2, stagger: { each: 0.1 } }, 0.8)
      .to(mots.words, { opacity: 1, y: 0, rotationX: 0, duration: 1.2, stagger: 0.04 }, 1.6)
      .to('[data-hero="subtitle"]', { opacity: 1, y: 0, duration: 1.5 }, 2)
      .to('.recherche', { opacity: 1, y: 0, duration: 1.5 }, 2.2)
      .to('[data-hero="scroll"]', { opacity: 1, y: 0, duration: 1 }, 2.8)
      .to('[data-hero="nav"]', { opacity: 1, yPercent: 0, duration: 1 }, 2.8)
      .to('[data-hero="line"]', { opacity: 1, scaleX: 1, duration: 1 }, 4);

    // le fond ralentit, le titre accélère, le contenu s'efface le premier
    gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 1 } })
      .to('[data-hero="img"]', { yPercent: 30, scale: 1.1, ease: 'none', duration: 1 }, 0)
      .to('.hero-titre', { yPercent: -50, opacity: 0, ease: 'none', duration: 1 }, 0)
      .to(['.hero-min', '.hero-bas'], { yPercent: -30, opacity: 0, ease: 'none', duration: 0.67 }, 0)
      .to('.hero-scroll', { opacity: 0, ease: 'none', duration: 0.3 }, 0);
  }

  /* --- Titres et paragraphes en lignes masquées (anim-elyse 04) --- */
  function initLignes() {
    if (REDUCED) return;
    $$('[data-lines]').forEach((el) => {
      SplitText.create(el, {
        type: 'lines', mask: 'lines', autoSplit: true,
        onSplit(self) {
          (self.masks || []).forEach((m) => m.classList.add('ligne-masque'));
          return gsap.from(self.lines, {
            yPercent: 100, duration: 0.9, stagger: 0.08,
            scrollTrigger: { trigger: el, start: 'top 85%' },
          });
        },
      });
    });
  }

  /* --- Chiffres : compte en chiffres tabulaires + trait qui se tire --- */
  function initChiffres() {
    const bloc = $('.chiffres');
    if (REDUCED || !bloc) return;
    const spans = $$('[data-compte]', bloc);
    spans.forEach((s) => { s.textContent = '0'; });
    gsap.set($$('.chiffre-trait', bloc), { scaleX: 0 });
    ScrollTrigger.create({
      trigger: bloc, start: 'top 85%', once: true,
      onEnter: () => {
        gsap.to($$('.chiffre-trait', bloc), { scaleX: 1, duration: 1.2, stagger: 0.12, ease: 'power3.out' });
        spans.forEach((s, i) => {
          const cible = Number(s.dataset.compte);
          const o = { v: 0 };
          gsap.to(o, {
            v: cible, duration: 1.6, delay: i * 0.12, ease: 'power2.out',
            onUpdate: () => { s.textContent = nombre.format(Math.round(o.v)); },
          });
        });
      },
    });
  }

  /* --- Images : 1re en glissé, les autres en rideau scrubé (anim-elyse 03) --- */
  function initImages() {
    if (REDUCED) return;
    $$('[data-slide-in]').forEach((el) => {
      gsap.from(el, { x: 100, opacity: 0, duration: 1.2, ease: 'power2.out', scrollTrigger: { trigger: el, start: 'top 80%' } });
    });
    $$('[data-clip]').forEach((el) => {
      gsap.fromTo($('img', el),
        { clipPath: 'inset(100% 0% 0% 0%)' },
        { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none', scrollTrigger: { trigger: el, start: 'top 90%', end: 'center 60%', scrub: 1 } });
    });
  }

  /* --- Espaces : masque à 30 tranches + swap de texte scrubé (anim-elyse 03 + 04) --- */
  const TRANCHES = 30;
  function degrade(p) {
    const pas = 100 / TRANCHES;
    let g = 'linear-gradient(0deg';
    for (let i = 0; i < TRANCHES; i++) {
      const debutT = i * pas;
      const visible = debutT + pas * p[i];
      g += `, #000 ${debutT}% ${visible}%`;
      if (p[i] < 1) g += `, transparent ${visible}% ${debutT + pas}%`;
    }
    return `${g})`;
  }

  function initEspaces() {
    const section = $('.espaces');
    const imgs = $$('.esp-img', section);
    const txts = $$('.esp-txt', section);
    const pas = $$('.esp-pas > div', section);
    const num = $('[data-esp-num]', section);
    const ferme = degrade(new Array(TRANCHES).fill(0));
    imgs.slice(1).forEach((img) => img.style.setProperty('--mask-gradient', ferme));
    const pose = (i) => { num.textContent = String(i + 1).padStart(2, '0'); };

    // l'en-tête s'efface pendant la traversée (anim-elyse 07)
    ScrollTrigger.create({
      trigger: section, start: 'top top', end: 'bottom bottom',
      onToggle: (self) => document.body.classList.toggle('esp-actif', self.isActive),
    });

    if (REDUCED) {
      const montrer = (k) => {
        imgs.forEach((img, j) => img.style.setProperty('--mask-gradient', j <= k ? 'none' : ferme));
        txts.forEach((t, j) => gsap.set(t, { autoAlpha: j === k ? 1 : 0 }));
        pose(k);
      };
      pas.forEach((p, i) => ScrollTrigger.create({
        trigger: p, start: 'top 50%', onEnter: () => montrer(i + 1), onLeaveBack: () => montrer(i),
      }));
      return;
    }

    const lignes = txts.map((t) => SplitText.create($$('[data-split]', t), { type: 'lines', mask: 'lines' }).lines);
    lignes.slice(1).forEach((l) => gsap.set(l, { yPercent: 100 }));

    pas.forEach((p, i) => {
      const k = i + 1;
      const st = { trigger: p, start: 'top 85%', end: 'top 15%', scrub: 1 };
      const prog = new Array(TRANCHES).fill(0);
      const tl = gsap.timeline({
        scrollTrigger: st,
        onUpdate: () => imgs[k].style.setProperty('--mask-gradient', degrade(prog)),
      });
      for (let j = 0; j < TRANCHES; j++) tl.to(prog, { [j]: 1, duration: 0.5, ease: 'none' }, j * 0.015);

      const texte = gsap.timeline({
        scrollTrigger: { ...st },
        onUpdate() { pose(this.progress() > 0.5 ? k : k - 1); },
      });
      texte
        .to(lignes[k - 1], { yPercent: -100, duration: 0.3, stagger: 0.02, ease: 'power2.in' })
        .to(txts[k - 1], { autoAlpha: 0, duration: 0.1 })
        .set(txts[k], { autoAlpha: 1 })
        .fromTo(lignes[k], { yPercent: 100 }, { yPercent: 0, duration: 0.4, stagger: 0.05, ease: 'power3.out' }, '-=0.05');
    });
  }

  /* --- Collections : Splide lent, texte synchronisé (anim-elyse 05) --- */
  function initCollections() {
    if (!window.Splide) return;
    const txts = $$('.col-txt');
    const onglets = $$('.col-onglets button');
    const lignes = REDUCED ? [] : txts.map((t) => SplitText.create($$('[data-split]', t), { type: 'lines', mask: 'lines' }).lines);
    lignes.slice(1).forEach((l) => gsap.set(l, { yPercent: 100 }));
    let encours = null;

    function bascule(avant, apres) {
      if (avant === apres) return;
      onglets.forEach((o, i) => o.setAttribute('aria-pressed', String(i === apres)));
      if (REDUCED) {
        txts.forEach((t, i) => gsap.set(t, { autoAlpha: i === apres ? 1 : 0 }));
        return;
      }
      if (encours) encours.progress(1);
      encours = gsap.timeline()
        .to(lignes[avant], { yPercent: -100, duration: 0.4, stagger: 0.05, ease: 'power2.in' })
        .set(txts[avant], { autoAlpha: 0 })
        .set(txts[apres], { autoAlpha: 1 })
        .fromTo(lignes[apres], { yPercent: 100 }, { yPercent: 0, duration: 0.8, stagger: 0.1, ease: 'power3.out' });
    }

    const sp = new Splide('.col-slider', {
      type: 'loop', perPage: 1, focus: 'center', autoWidth: true,
      gap: '8vw', speed: REDUCED ? 0 : 1000, flickPower: 800,
      arrows: false, pagination: false, drag: false, isNavigation: true, updateOnMove: true,
      breakpoints: { 900: { gap: '1.5rem' } },
    });
    sp.on('move', (n, p) => bascule(p, n));
    sp.mount();
    onglets.forEach((o, i) => o.addEventListener('click', () => sp.go(i)));
    $('.col-onglets').addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const i = onglets.indexOf(document.activeElement);
      if (i < 0) return;
      const j = (i + (e.key === 'ArrowRight' ? 1 : -1) + onglets.length) % onglets.length;
      onglets[j].focus();
      sp.go(j);
    });
  }

  /* --- Cascades de cartes par section (anim-elyse 07) --- */
  function initCascades() {
    if (REDUCED) return;
    ['.cartes', '.livres', '.rdv-liste', '.chiffres'].forEach((s) => {
      const bloc = $(s);
      if (!bloc) return;
      gsap.from(bloc.children, {
        opacity: 0, y: 24, duration: 1, stagger: 0.1,
        scrollTrigger: { trigger: bloc, start: 'top 75%' },
      });
    });
  }
})();
