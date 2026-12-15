// Ambiance sonore générée (aucun fichier) : vent, hibou, horloge, feu, boîte à musique, oiseaux de l'aube.
// Chaque couche monte ou descend selon l'endroit de la visite.

export function creerSon() {
  let ctx = null, maitre = null, actif = false;
  const couches = {};
  const minuteurs = [];

  function bruit(sec, brun) {
    const b = ctx.createBuffer(1, ctx.sampleRate * sec, ctx.sampleRate);
    const d = b.getChannelData(0);
    let dernier = 0;
    for (let i = 0; i < d.length; i++) {
      const w = Math.random() * 2 - 1;
      if (brun) { dernier = (dernier + 0.02 * w) / 1.02; d[i] = dernier * 3.5; } else d[i] = w;
    }
    return b;
  }
  function couche(nom) { const g = ctx.createGain(); g.gain.value = 0; g.connect(maitre); couches[nom] = g; return g; }
  function reverb() {
    const c = ctx.createConvolver();
    const n = ctx.sampleRate * 2.6, b = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.6); }
    c.buffer = b; return c;
  }
  const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

  function demarrer() {
    ctx = new AudioContext();
    maitre = ctx.createGain(); maitre.gain.value = 0; maitre.connect(ctx.destination);
    const salle = reverb(); const retour = ctx.createGain(); retour.gain.value = 0.35; salle.connect(retour); retour.connect(maitre);

    // vent : bruit brun filtré, qui enfle et retombe
    const vent = ctx.createBufferSource(); vent.buffer = bruit(6, true); vent.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 420; bp.Q.value = 0.6;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07; const lfoG = ctx.createGain(); lfoG.gain.value = 260; lfo.connect(lfoG); lfoG.connect(bp.frequency); lfo.start();
    vent.connect(bp); bp.connect(couche('vent')); vent.start();

    // feu de cheminée : souffle grave + crépitements
    const souffle = ctx.createBufferSource(); souffle.buffer = bruit(4, true); souffle.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260;
    const gFeu = couche('feu'); souffle.connect(lp); lp.connect(gFeu); souffle.start();
    const blanc = bruit(1, false);
    minuteurs.push(setInterval(() => {
      if (!actif || couches.feu.gain.value < 0.02) return;
      for (let k = 0; k < 1 + Math.random() * 3; k++) {
        const s = ctx.createBufferSource(); s.buffer = blanc;
        const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1800 + Math.random() * 3000;
        const g = ctx.createGain(); const t = ctx.currentTime + Math.random() * 0.25;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.5 * Math.random(), t + 0.002); g.gain.exponentialRampToValueAtTime(0.001, t + 0.03 + Math.random() * 0.05);
        s.connect(hp); hp.connect(g); g.connect(gFeu); s.start(t, Math.random() * 0.8, 0.12);
      }
    }, 260));

    // horloge de parquet : tic, tac
    const gHorloge = couche('horloge');
    let tic = 0;
    minuteurs.push(setInterval(() => {
      if (!actif || gHorloge.gain.value < 0.02) return;
      const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = tic++ % 2 ? 1650 : 2100;
      const bpH = ctx.createBiquadFilter(); bpH.type = 'bandpass'; bpH.frequency.value = 2400; bpH.Q.value = 8;
      const g = ctx.createGain(); const t = ctx.currentTime;
      g.gain.setValueAtTime(0.4, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
      o.connect(bpH); bpH.connect(g); g.connect(gHorloge); g.connect(salle); o.start(t); o.stop(t + 0.05);
    }, 1000));

    // boîte à musique : une petite valse à trois temps (mélodie originale)
    const gValse = couche('valse');
    const melodie = [76, 79, 84, 83, 79, 76, 74, 77, 81, 79, 77, 74, 72, 76, 79, 77, 76, 72, 71, 74, 79, 76, 0, 0];
    const basse = [48, 53, 50, 55, 48, 53, 43, 48];
    let n = 0;
    minuteurs.push(setInterval(() => {
      if (!actif || gValse.gain.value < 0.02) return;
      const t = ctx.currentTime;
      const note = melodie[n % melodie.length];
      const jouer = (m, vol, dur, type) => {
        const o = ctx.createOscillator(); o.type = type; o.frequency.value = midi(m);
        const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
        o.connect(g); g.connect(gValse); g.connect(salle); o.start(t); o.stop(t + dur + 0.05);
      };
      if (note) { jouer(note, 0.22, 1.4, 'sine'); jouer(note + 12, 0.05, 0.6, 'triangle'); }
      if (n % 3 === 0) jouer(basse[(n / 3) % basse.length], 0.12, 1.1, 'sine');
      n++;
    }, 380));

    // hibou au loin
    const gHibou = couche('hibou');
    const hou = (t, f, d) => {
      const o = ctx.createOscillator(); o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * 0.9, t + d);
      const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.3, t + 0.06); g.gain.linearRampToValueAtTime(0, t + d);
      o.connect(g); g.connect(gHibou); g.connect(salle); o.start(t); o.stop(t + d + 0.05);
    };
    minuteurs.push(setInterval(() => {
      if (!actif || gHibou.gain.value < 0.02 || Math.random() < 0.4) return;
      const t = ctx.currentTime; hou(t, 390, 0.32); hou(t + 0.55, 370, 0.18); hou(t + 0.8, 360, 0.55);
    }, 6000));

    // oiseaux de l'aube
    const gOiseaux = couche('oiseaux');
    minuteurs.push(setInterval(() => {
      if (!actif || gOiseaux.gain.value < 0.02) return;
      const t0 = ctx.currentTime + Math.random() * 0.3, base = 2200 + Math.random() * 1800;
      for (let k = 0; k < 2 + Math.random() * 5; k++) {
        const t = t0 + k * (0.08 + Math.random() * 0.06);
        const o = ctx.createOscillator(); o.frequency.setValueAtTime(base, t); o.frequency.exponentialRampToValueAtTime(base * (1.2 + Math.random() * 0.6), t + 0.06);
        const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.08, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
        o.connect(g); g.connect(gOiseaux); o.start(t); o.stop(t + 0.12);
      }
    }, 700));
  }

  // niveaux de chaque couche selon l'avancée de la visite
  function cibles(p) {
    const z = (a, b) => (p >= a && p < b ? 1 : 0);
    const dehors = z(0, 0.27), hall = z(0.27, 0.42), bib = z(0.42, 0.53), bal = z(0.53, 0.645), serre = z(0.645, 0.725), tour = z(0.725, 0.872), aube = z(0.872, 1.01);
    return {
      vent: dehors * 0.55 + hall * 0.08 + tour * 0.35 + aube * 0.18 + serre * 0.12,
      hibou: dehors * 0.8 + tour * 0.3,
      horloge: hall * 0.7 + bib * 0.08,
      feu: bib * 0.9 + hall * 0.05,
      valse: bal * 0.7 + serre * 0.12,
      oiseaux: aube * 0.9,
    };
  }

  return {
    activer(v) {
      actif = v;
      if (v && !ctx) demarrer();
      if (!ctx) return;
      if (v) ctx.resume();
      maitre.gain.setTargetAtTime(v ? 0.9 : 0, ctx.currentTime, 0.4);
    },
    maj(p) {
      if (!ctx || !actif) return;
      const c = cibles(p);
      for (const [k, g] of Object.entries(couches)) g.gain.setTargetAtTime(c[k] || 0, ctx.currentTime, 0.6);
    },
  };
}
