import { useState } from 'react';
import { GICON, GROUPS, PACKS } from '../../shared/catalog.js';
import { Icon, IC, SearchField, Segmented, Switch, Thumb } from '../components.jsx';
import { norm, plural } from '../lib.js';

export default function Bar({ ctx }) {
  const { s, actions, I, stockSet, bar, ui, setUi, open, openIngSheet, canEdit } = ctx;
  const [confirmClear, setConfirmClear] = useState(false);
  const readyCount = bar.ready.length;
  const stockCount = s.stock.length;
  const tab = ui.barTab;

  const bq = norm(ui.barQ);
  const bqRaw = ui.barQ.trim();
  const tiles = Object.keys(I).filter((id) => (ui.barCat === 'Tous' || I[id][1] === ui.barCat) && (!bq || norm(I[id][0]).includes(bq)));
  const cats = ['Tous', ...GROUPS].map((label) => ({
    label,
    n: label === 'Tous' ? stockCount : s.stock.filter((id) => I[id][1] === label).length,
  }));
  const showResults = () => { setUi({ barTab: 'res' }); window.scrollTo(0, 0); };

  return (
    <div className="page">
      <div className="row-between up">
        <h1 className="title">Mon bar</h1>
        {stockCount > 0 && (
          <button type="button" className="link-btn" onBlur={() => setConfirmClear(false)}
            onClick={() => { if (!confirmClear) return setConfirmClear(true); actions.clearStock(); setConfirmClear(false); }}>
            {confirmClear ? 'Confirmer : tout vider' : 'Tout vider'}
          </button>
        )}
      </div>
      <div className="up" style={{ animationDelay: '.05s' }}>
        <Segmented label="Mon bar" value={tab} onChange={(barTab) => setUi({ barTab })}
          items={[['ing', `Mes ingrédients (${stockCount})`], ['res', `Cocktails (${readyCount})`]]} />
      </div>

      {tab === 'ing' ? (
        <>
          <section className="panel-sm up" style={{ animationDelay: '.08s', background: '#D6F5E6' }}>
            <div className="row-baseline">
              <h2 className="h2-sm">Dans mon bar</h2>
              <span className="small" style={{ fontWeight: 600, color: '#3F5A4E' }}>{plural(stockCount, 'ingrédient')}</span>
            </div>
            {stockCount ? (
              <div className="row" style={{ flexWrap: 'wrap', gap: 6 }}>
                {s.stock.map((id) => (
                  <span key={id} className="tray-chip pop">
                    <span className="dot" aria-hidden="true" style={{ background: I[id][2], marginRight: 6 }} />{I[id][0]}
                    <button type="button" aria-label={`Retirer ${I[id][0]}`} onClick={() => actions.toggleStock(id)}><Icon d={IC.x} size={14} sw={2.8} /></button>
                  </span>
                ))}
              </div>
            ) : (
              <p style={{ fontSize: 14, lineHeight: 1.4, color: '#3F5A4E' }}>Ton bar est vide. Choisis un kit ou touche les ingrédients ci-dessous.</p>
            )}
          </section>

          <section className="col" style={{ gap: 8 }}>
            <h2 className="h2-sm">Kits rapides</h2>
            <div className="hscroll">
              {PACKS.map(([label, bg, ids]) => {
                const has = ids.every((id) => stockSet.has(id));
                const add = ids.filter((id) => !stockSet.has(id)).length;
                return (
                  <button key={label} type="button" className="pack" aria-pressed={has} style={{ background: has ? 'var(--accent)' : bg }}
                    onClick={() => (has ? actions.removeStock(ids) : actions.addStock(ids))}>
                    <span style={{ fontWeight: 800, fontSize: 15 }}>{label}</span>
                    <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--muted2)' }}>{has ? 'Dans ton bar · retirer' : `+${plural(add, 'ingrédient')}`}</span>
                  </button>
                );
              })}
            </div>
          </section>

          <SearchField label="Chercher un ingrédient" value={ui.barQ} onChange={(barQ) => setUi({ barQ })} placeholder="Chercher un ingrédient…" />

          <div className="hscroll" role="group" aria-label="Catégories d’ingrédients">
            {cats.map(({ label, n }) => (
              <button key={label} type="button" className="chip" style={{ paddingRight: 18 }} aria-pressed={ui.barCat === label} onClick={() => setUi({ barCat: label })}>
                {label}<span className="badge" aria-label={`${n} en stock`}>{n}</span>
              </button>
            ))}
          </div>

          <div className="grid3 grow" style={{ paddingTop: 4 }}>
            {tiles.map((id) => {
              const on = stockSet.has(id);
              const u = on ? 0 : bar.unlocks[id] || 0;
              const [name, grp, color] = I[id];
              return (
                <button key={id} type="button" className="tile" aria-pressed={on} onClick={() => actions.toggleStock(id)}>
                  <span className="tile-icon" style={{ background: color }}><Icon d={GICON[grp]} size={22} sw={2} /></span>
                  <span className="tile-name">{name}</span>
                  {u > 0 && <span className="tile-unlock">+{plural(u, 'cocktail')}</span>}
                  {on && <span className="tile-check pop" aria-hidden="true"><Icon d={IC.check} size={15} sw={3.2} color="#fff" /></span>}
                </button>
              );
            })}
            {canEdit && (
              <button type="button" className="tile tile-new" onClick={() => openIngSheet({ from: 'bar', name: tiles.length === 0 ? bqRaw : '', onCreated: () => setUi({ barQ: '' }) })}>
                <span className="tile-icon" style={{ background: '#fff' }}><Icon d={IC.plus} size={18} sw={2.8} /></span>
                <span className="tile-name">{bqRaw && tiles.length === 0 ? `Créer « ${bqRaw} »` : 'Nouvel ingrédient'}</span>
              </button>
            )}
          </div>
          {!tiles.length && <p className="empty" style={{ padding: 20 }}>Aucun ingrédient ne correspond.</p>}

          <div className="sticky-cta">
            <button type="button" key={readyCount % 2 ? 'a' : 'b'} className={`btn-big ${readyCount % 2 ? 'bumpA' : 'bumpB'}`}
              style={{ background: 'var(--ink)', color: '#fff', boxShadow: '0 5px 0 var(--accent)' }} onClick={showResults}>
              {readyCount > 0 ? `Voir ${plural(readyCount, 'cocktail')} prêt${readyCount > 1 ? 's' : ''}` : 'Voir ce qu’il me manque'}
              <Icon d={IC.arrow} size={20} sw={2.6} color="#fff" />
            </button>
          </div>
        </>
      ) : (
        <>
          <Switch checked={s.prefs.noAlc} onChange={(v) => actions.setPref('noAlc', v)}>Sans alcool uniquement</Switch>
          <section className="panel up" style={{ padding: 18, gap: 10, background: '#D6F5E6' }}>
            <div className="row-between">
              <h2 className="h2">Prêts à shaker</h2>
              <span style={{ minWidth: 32, height: 32, padding: '0 8px', borderRadius: 16, background: 'var(--mint)', display: 'grid', placeItems: 'center', fontWeight: 800 }}>{readyCount}</span>
            </div>
            {bar.ready.map((c, i) => (
              <a key={c.id} className="list-row up" style={{ animationDelay: `${Math.min(i, 10) * 0.05}s` }} {...open(c)}>
                <Thumb c={c} />
                <span className="col" style={{ flex: 1, gap: 2 }}>
                  <span style={{ fontWeight: 800, fontSize: 16 }}>{c.name}</span>
                  <span className="small" style={{ color: '#1B7A5E', fontWeight: 600 }}>Tout est là</span>
                </span>
                <Icon d={IC.chevron} size={20} sw={2.4} />
              </a>
            ))}
            {!readyCount && <p style={{ fontSize: 15, color: '#3F5A4E' }}>Ajoute quelques ingrédients pour voir ce que tu peux faire.</p>}
          </section>

          <section className="panel up" style={{ animationDelay: '.06s', padding: 18, gap: 10, background: '#FFE0E8' }}>
            <h2 className="h2">Il manque un ingrédient</h2>
            {bar.almost.map(({ c, missId }) => (
              <div key={c.id} className="row" style={{ padding: 8, borderRadius: 20, background: '#fff' }}>
                <a className="list-row-main row" style={{ flex: 1, minWidth: 0, gap: 12 }} {...open(c)}>
                  <Thumb c={c} />
                  <span className="col" style={{ flex: 1, minWidth: 0, gap: 2 }}>
                    <span style={{ fontWeight: 800, fontSize: 16 }}>{c.name}</span>
                    <span className="small" style={{ color: 'var(--danger)', fontWeight: 600 }}>Manque : {I[missId][0]}</span>
                  </span>
                </a>
                <button type="button" className="btn-sm" style={{ flex: 'none', padding: '0 12px', fontSize: 13, background: 'var(--accent)' }}
                  aria-label={`J’ai ${I[missId][0]}, l’ajouter à mon bar`} onClick={() => actions.addStock([missId])}>
                  <Icon d={IC.plus} size={14} sw={3} />J’en ai
                </button>
              </div>
            ))}
            {!bar.almost.length && <p style={{ fontSize: 15, color: '#6B3348' }}>Rien pour l’instant, ajoute des ingrédients.</p>}
          </section>
        </>
      )}
    </div>
  );
}
