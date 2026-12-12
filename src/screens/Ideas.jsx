import { useRef } from 'react';
import { GROUPS } from '../../shared/catalog.js';
import { Icon, IC, MissRow, ReadyRow, SearchField, Segmented, Switch } from '../components.jsx';
import { goBack, norm, plural, suggest } from '../lib.js';

const FIRST = 5; // cocktails incomplets affichés d'emblée

// « Avec quoi ce soir ? » : on part de quelques ingrédients choisis, là où « Mon bar »
// part de tout ce que l'on a.
export default function Ideas({ ctx }) {
  const { s, actions, I, all, ok, stockSet, ui, setUi, open } = ctx;
  const results = useRef(null);
  const noAlc = s.prefs.noAlc;

  // En mode sans alcool, les alcools ne sont ni proposés ni pris en compte.
  const usable = (id) => I[id] && !(noAlc && I[id][1] === 'Alcools');
  const picks = ui.ideas.filter(usable);
  const barCount = s.stock.filter(usable).length;
  const src = barCount ? ui.ideasSrc : 'all';
  const q = src === 'all' ? norm(ui.ideasQ) : '';
  const shown = Object.keys(I).filter(usable)
    .filter((id) => (src === 'all' ? norm(I[id][0]).includes(q) : stockSet.has(id) || picks.includes(id)));

  const { ready, almost } = suggest(all.filter(ok), picks, stockSet);
  const visible = ui.ideasMore ? almost : almost.slice(0, FIRST);
  const toggle = (id) => setUi({ ideas: ui.ideas.includes(id) ? ui.ideas.filter((x) => x !== id) : [...ui.ideas, id], ideasMore: false });
  // Inutile de rappeler l'ingrédient quand un seul est choisi.
  const usedNote = (used) => (picks.length < 2 ? '' : used.length === picks.length ? 'Avec tout ton choix' : `Avec ${used.map((id) => I[id][0]).join(', ')}`);

  const showResults = () => {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    results.current.focus({ preventScroll: true });
    results.current.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
  };

  return (
    <div className="page">
      <div className="row up" style={{ gap: 12 }}>
        <button type="button" className="icon-btn" aria-label="Retour" onClick={() => goBack('/bar')}><Icon d={IC.back} size={22} sw={2.4} /></button>
        <h1 className="title" style={{ fontSize: 28 }}>Avec quoi ce soir ?</h1>
      </div>
      <p style={{ fontSize: 15, color: 'var(--muted)', lineHeight: 1.4 }}>Choisis un ou plusieurs ingrédients : on te propose les cocktails qui vont avec{barCount > 0 && ', en comptant aussi ce qu’il y a dans ton bar'}.</p>

      <div className="col" style={{ gap: 14 }}>
        {barCount > 0 && (
          <Segmented label="Ingrédients proposés" value={src} onChange={(ideasSrc) => setUi({ ideasSrc })}
            items={[['bar', `Mon bar (${barCount})`], ['all', 'Tous']]} />
        )}
        {src === 'all' && <SearchField label="Chercher un ingrédient" value={ui.ideasQ} onChange={(ideasQ) => setUi({ ideasQ })} placeholder="Chercher un ingrédient…" />}
        <div className="row-between" style={{ flexWrap: 'wrap' }}>
          <Switch checked={noAlc} onChange={(v) => actions.setPref('noAlc', v)}>Sans alcool</Switch>
          {picks.length > 0 && <button type="button" className="link-btn" onClick={() => setUi({ ideas: [], ideasMore: false })}>Effacer mon choix ({picks.length})</button>}
        </div>

        {GROUPS.map((g) => {
          const ids = shown.filter((id) => I[id][1] === g);
          return ids.length > 0 && (
            <section key={g} className="col" style={{ gap: 8 }} aria-label={g}>
              <h2 className="h2-sm">{g}</h2>
              <div className="row" style={{ flexWrap: 'wrap' }}>
                {ids.map((id) => (
                  <button key={id} type="button" className="chip" style={{ padding: '0 14px' }} aria-pressed={picks.includes(id)} onClick={() => toggle(id)}>
                    <span className="dot" aria-hidden="true" style={{ background: I[id][2] }} />{I[id][0]}
                  </button>
                ))}
              </div>
            </section>
          );
        })}
        {!shown.length && <p className="empty" style={{ padding: 20 }}>Aucun ingrédient ne correspond.</p>}

        {ready.length + almost.length > 0 && (
          <div className="sticky-cta">
            <button type="button" className="btn-big" style={{ background: 'var(--ink)', color: '#fff', boxShadow: '0 5px 0 var(--accent)' }} onClick={showResults}>
              {ready.length ? `Voir ${plural(ready.length, 'cocktail')} prêt${ready.length > 1 ? 's' : ''}` : 'Voir ce qu’il me manque'}
              <Icon d={IC.arrow} size={20} sw={2.6} color="#fff" />
            </button>
          </div>
        )}
      </div>

      <div ref={results} tabIndex={-1} role="region" aria-label="Cocktails proposés" className="col" style={{ gap: 16, outline: 0, scrollMarginTop: 8 }}>
        {ready.length > 0 && (
          <section className="panel" style={{ padding: 18, gap: 10, background: '#D6F5E6' }}>
            <div className="row-between">
              <h2 className="h2">Prêts à shaker</h2>
              <span style={{ minWidth: 32, height: 32, padding: '0 8px', borderRadius: 16, background: 'var(--mint)', display: 'grid', placeItems: 'center', fontWeight: 800 }}>{ready.length}</span>
            </div>
            {ready.map(({ c, used }) => <ReadyRow key={c.id} c={c} link={open(c)} note={usedNote(used) || 'Tout est là'} />)}
          </section>
        )}
        {almost.length > 0 && (
          <section className="panel" style={{ padding: 18, gap: 10, background: '#FFE0E8' }}>
            <h2 className="h2">Il manque quelque chose</h2>
            {visible.map(({ c, used, miss }) => (
              <MissRow key={c.id} c={c} link={open(c)} note={usedNote(used)} missing={miss.map((id) => I[id][0])}
                onHave={miss.length === 1 ? () => actions.addStock(miss) : undefined} />
            ))}
            {almost.length > visible.length && (
              <button type="button" className="btn" onClick={() => setUi({ ideasMore: true })}>
                {almost.length - visible.length > 1 ? `Voir les ${almost.length - visible.length} autres` : 'Voir le dernier'}
              </button>
            )}
          </section>
        )}
        {picks.length > 0 && !ready.length && !almost.length && (
          <p className="empty">Aucun cocktail{noAlc ? ' sans alcool' : ''} n’utilise {picks.length > 1 ? 'ces ingrédients' : `« ${I[picks[0]][0]} »`}. Essaie avec autre chose.</p>
        )}
      </div>
    </div>
  );
}
