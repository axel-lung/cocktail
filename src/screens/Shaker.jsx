import { useCallback, useEffect, useRef, useState } from 'react';
import { CocktailArt, ShakerArt, Switch } from '../components.jsx';

const SHAKE_MS = 1250;

export default function Shaker({ ctx }) {
  const { s, actions, all, ok, bar, ui, setUi, open, toast } = ctx;
  const [shaking, setShaking] = useState(false);
  const timer = useRef(null);
  const motionAsked = useRef(false);
  const barOnly = s.prefs.barOnly;

  const pick = all.find((c) => c.id === ui.pick);
  const hasPick = !!pick && !shaking;

  // On garde la dernière version de l'état pour le minuteur et le capteur de mouvement.
  const live = useRef({});
  live.current = { all, ok, bar, barOnly, pick: ui.pick, shaking };

  const shake = useCallback(() => {
    if (live.current.shaking) return;
    const { barOnly: only, bar: b } = live.current;
    if (only && !b.ready.length) {
      toast('Aucun cocktail prêt avec ton bar. Ajoute des ingrédients ou désactive « Avec ce que j’ai ».');
      return;
    }
    setShaking(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const st = live.current;
      const base = st.barOnly ? st.bar.ready : st.all.filter(st.ok);
      const pool = base.filter((c) => c.id !== st.pick);
      const list = pool.length ? pool : base;
      const p = list[Math.floor(Math.random() * list.length)];
      setUi({ pick: p ? p.id : st.pick });
      setShaking(false);
    }, SHAKE_MS);
  }, [setUi, toast]);

  useEffect(() => () => clearTimeout(timer.current), []);

  // Secouer le téléphone déclenche aussi le tirage.
  useEffect(() => {
    let last = 0;
    const onMotion = (e) => {
      const a = e.accelerationIncludingGravity;
      if (!a) return;
      const m = Math.abs(a.x || 0) + Math.abs(a.y || 0) + Math.abs(a.z || 0);
      const now = Date.now();
      if (m > 38 && now - last > 1500) { last = now; shake(); }
    };
    window.addEventListener('devicemotion', onMotion);
    return () => window.removeEventListener('devicemotion', onMotion);
  }, [shake]);

  // iOS demande l'autorisation d'accéder au capteur, à la première touche.
  const onButton = () => {
    const DME = window.DeviceMotionEvent;
    if (!motionAsked.current && DME && typeof DME.requestPermission === 'function') {
      motionAsked.current = true;
      DME.requestPermission().catch(() => {});
    }
    shake();
  };

  return (
    <div className="page" style={{ alignItems: 'center', textAlign: 'center' }}>
      <div className="col up" style={{ gap: 6, alignSelf: 'stretch', textAlign: 'left' }}>
        <h1 className="title">Shaker surprise</h1>
        <p style={{ fontSize: 15, color: 'var(--muted)', lineHeight: 1.4 }}>Secoue ton téléphone ou appuie sur le bouton : on tire un cocktail au hasard.</p>
      </div>
      <div className="switches" style={{ alignSelf: 'stretch' }}>
        <Switch checked={s.prefs.noAlc} onChange={(v) => actions.setPref('noAlc', v)}>Sans alcool</Switch>
        <Switch checked={barOnly} onChange={(v) => actions.setPref('barOnly', v)}>Avec ce que j’ai</Switch>
      </div>

      {!hasPick && (
        <div style={{ position: 'relative', width: 260, height: 290, display: 'grid', placeItems: 'center' }}>
          <span aria-hidden="true" style={{ position: 'absolute', width: 240, height: 240, borderRadius: '50%', background: '#FFF3B0', top: 30 }} />
          <span aria-hidden="true" className="flt" style={{ position: 'absolute', left: 14, top: 54, width: 34, height: 34, borderRadius: 9, background: '#DCEFFF', border: '2.5px solid var(--ink)', transform: 'rotate(-12deg)' }} />
          <span aria-hidden="true" className="flt" style={{ position: 'absolute', right: 10, top: 120, width: 28, height: 28, borderRadius: 8, background: '#E9E2FF', border: '2.5px solid var(--ink)', animationDelay: '1s' }} />
          <span aria-hidden="true" className="flt" style={{ position: 'absolute', left: 30, bottom: 30, width: 22, height: 22, borderRadius: '50%', background: '#C6F432', border: '2.5px solid var(--ink)', animationDelay: '2s' }} />
          <ShakerArt accent="var(--accent)" bubbles className={shaking ? 'shake' : 'flt'} width={150} height={250} style={{ position: 'relative', transformOrigin: '50% 70%' }} />
        </div>
      )}

      <div aria-live="polite" style={{ alignSelf: 'stretch' }}>
        {hasPick && (
          <div className="pop" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, padding: '22px 20px', borderRadius: 28, background: pick.bg, border: '2.5px solid var(--ink)' }}>
            <span style={{ fontSize: 13, fontWeight: 800, letterSpacing: '.08em', textTransform: 'uppercase' }}>Ce soir, ce sera…</span>
            <span style={{ display: 'block', width: 144, height: 144 }}><CocktailArt c={pick} className="flt" /></span>
            <h2 style={{ fontSize: 30, fontWeight: 800 }}>{pick.name}</h2>
            <p style={{ fontSize: 15, lineHeight: 1.4, color: 'var(--muted2)' }}>{pick.desc}</p>
            <div className="row" style={{ alignSelf: 'stretch', marginTop: 6 }}>
              <button type="button" className="btn" style={{ flex: 1 }} onClick={onButton}>Encore !</button>
              <a className="btn btn-dark" style={{ flex: 1.4 }} {...open(pick)}>Voir la recette</a>
            </div>
          </div>
        )}
      </div>

      {!hasPick && (
        <button type="button" className="btn-big" disabled={shaking} onClick={onButton}
          style={{ minHeight: 60, borderRadius: 30, background: 'var(--accent)', fontSize: 22, boxShadow: '0 6px 0 var(--ink)' }}>
          {shaking ? 'Ça shake…' : 'Secouer !'}
        </button>
      )}
    </div>
  );
}
