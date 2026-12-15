// L'ambiance de nuit, fabriquée en direct (Web Audio) : vent dans les pins, grillons, eau du bassin, feu.
// Chaque couche se dose selon la position de la caméra. Coupé par défaut ; rien ne joue avant un geste.
export function creerSon() {
  let ctx = null, maitre = null, couches = null, actif = false;

  function bruit(c, secondes = 4) {
    const b = c.createBuffer(1, c.sampleRate * secondes, c.sampleRate), d = b.getChannelData(0);
    let r = 0;
    for (let i = 0; i < d.length; i++) { r = 0.97 * r + 0.03 * (Math.random() * 2 - 1); d[i] = r * 6 + (Math.random() * 2 - 1) * 0.15; }
    const s = c.createBufferSource(); s.buffer = b; s.loop = true; return s;
  }
  function monter() {
    ctx = new AudioContext();
    maitre = ctx.createGain(); maitre.gain.value = 0; maitre.connect(ctx.destination);
    const couche = () => { const g = ctx.createGain(); g.gain.value = 0; g.connect(maitre); return g; };
    // vent : bruit brun, passe-bas qui respire
    const vent = couche(), sv = bruit(ctx), fv = ctx.createBiquadFilter(); fv.type = 'lowpass'; fv.frequency.value = 420; fv.Q.value = 0.6;
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.07; lg.gain.value = 260; lfo.connect(lg).connect(fv.frequency); lfo.start();
    sv.connect(fv).connect(vent); sv.start();
    // eau : bruit filtré haut, avec de petits clapotis
    const eau = couche(), se = bruit(ctx, 3), fe = ctx.createBiquadFilter(); fe.type = 'bandpass'; fe.frequency.value = 1800; fe.Q.value = 0.8;
    se.connect(fe).connect(eau); se.start();
    // feu : craquements courts sur un souffle grave
    const feu = couche(), sf = bruit(ctx, 2), ff = ctx.createBiquadFilter(); ff.type = 'lowpass'; ff.frequency.value = 260;
    sf.connect(ff).connect(feu); sf.start();
    // grillons : sinus à 4,6 kHz hachés
    const grillons = couche(), osc = ctx.createOscillator(), hache = ctx.createGain(), am = ctx.createOscillator(), amg = ctx.createGain();
    osc.frequency.value = 4600; am.type = 'square'; am.frequency.value = 28; amg.gain.value = 0.5; hache.gain.value = 0.5;
    am.connect(amg).connect(hache.gain); osc.connect(hache).connect(grillons); osc.start(); am.start();
    couches = { vent, eau, feu, grillons };
    // craquements du feu et pulsation des grillons
    const tic = () => {
      if (!ctx) return;
      const t = ctx.currentTime;
      if (Math.random() < 0.5) {
        const o = ctx.createBufferSource(); o.buffer = sf.buffer; const g = ctx.createGain(); const f = ctx.createBiquadFilter();
        f.type = 'highpass'; f.frequency.value = 2200; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.9, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05 + Math.random() * 0.06);
        o.connect(f).connect(g).connect(feu); o.start(t, Math.random()); o.stop(t + 0.15);
      }
      grillons.gain.setTargetAtTime(Math.random() < 0.6 ? couches.grillonsCible || 0 : 0, t, 0.08);
      setTimeout(tic, 120 + Math.random() * 260);
    };
    tic();
  }
  return {
    get actif() { return actif; },
    basculer(on = !actif) {
      if (on && !ctx) monter();
      actif = on;
      if (!ctx) return actif;
      if (on) ctx.resume();
      maitre.gain.setTargetAtTime(on ? 0.5 : 0, ctx.currentTime, 0.4);
      if (!on) setTimeout(() => { if (!actif) ctx.suspend(); }, 1500);
      return actif;
    },
    // dehors : vent et grillons ; près du bassin : eau ; au séjour : feu. Assourdi derrière le verre.
    doser(cam, nuit) {
      if (!ctx || !actif) return;
      const t = ctx.currentTime;
      const dedans = cam.x > -24 && cam.x < 30 && cam.z > -12 && cam.z < 7 && cam.y < 10;
      const dEau = Math.hypot(cam.x + 1, (cam.z - 16.5) * 1.6), dFeu = Math.hypot(cam.x + 10.5, cam.z + 1, cam.y - 1);
      couches.vent.gain.setTargetAtTime((dedans ? 0.05 : 0.35) * (cam.y > 8 ? 1.4 : 1), t, 0.6);
      couches.grillonsCible = (dedans ? 0.004 : 0.022) * nuit;
      couches.eau.gain.setTargetAtTime(Math.max(0, 1 - dEau / 30) * (dedans ? 0.06 : 0.22), t, 0.5);
      couches.feu.gain.setTargetAtTime(Math.max(0, 1 - dFeu / 12) * 0.5, t, 0.4);
    },
  };
}
