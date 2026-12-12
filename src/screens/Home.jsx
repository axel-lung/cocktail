import { CATS, TRENDING } from '../../shared/catalog.js';
import { CocktailArt, Icon, IC, Lime, ShakerArt, Switch } from '../components.jsx';
import { greeting, linkProps, navigate, PATHS, plural } from '../lib.js';

export default function Home({ ctx }) {
  const { s, actions, I, all, ok, bar, setUi, open, openIngSheet, openAccount, canEdit } = ctx;
  const name = s.user?.username;
  const stockCount = s.stock.length;
  const readyCount = bar.ready.length;
  const preview = s.stock.slice(0, 5).map((id) => I[id][0]);
  if (stockCount > 5) preview.push('+' + (stockCount - 5));
  const trending = TRENDING.map((id) => all.find((c) => c.id === id)).filter(ok);

  return (
    <div className="page page-home">
      <header className="up col" style={{ gap: 14 }}>
        <div className="row-between">
          <span className="brand"><Lime size={36} /> Shaker</span>
          <button type="button" className="avatar" onClick={openAccount} aria-label={name ? `Mon compte (${name})` : 'Réglages et connexion'}>
            {name ? name[0].toUpperCase() : <Icon d={IC.user} />}
          </button>
        </div>
        <div className="col" style={{ gap: 6 }}>
          <p style={{ fontSize: 15, fontWeight: 600, color: 'var(--muted)' }}>{greeting()}{name ? `, ${name}` : ''}</p>
          <h1 style={{ fontSize: 36, lineHeight: 1.02, fontWeight: 800 }}>Ce soir, on shake quoi ?</h1>
        </div>
      </header>

      <section className="up" style={{ animationDelay: '.05s', position: 'relative', overflow: 'hidden', background: '#E9E2FF', borderRadius: 28, padding: 22, display: 'flex', alignItems: 'center', gap: 12, minHeight: 150 }}>
        <div className="col" style={{ flex: 1, gap: 8, position: 'relative', zIndex: 1 }}>
          <h2 className="h2-lg">Cocktail surprise</h2>
          <p style={{ fontSize: 15, color: 'var(--muted2)' }}>Secoue, on choisit pour toi.</p>
          <a className="btn btn-dark" style={{ alignSelf: 'flex-start', marginTop: 6 }} {...linkProps('/shaker')}>Secouer</a>
        </div>
        <ShakerArt accent="var(--accent)" className="flt" width={84} height={140} style={{ flex: 'none', position: 'relative', zIndex: 1 }} />
        <span aria-hidden="true" style={{ position: 'absolute', right: -30, top: -30, width: 120, height: 120, borderRadius: '50%', background: '#D6CBFF' }} />
        <span aria-hidden="true" style={{ position: 'absolute', right: 90, bottom: -24, width: 56, height: 56, borderRadius: '50%', background: '#FFD9E4' }} />
      </section>

      <section className="panel up" style={{ animationDelay: '.08s', background: '#DCEFFF' }}>
        <h2 className="h2-lg">Avec quoi ce soir ?</h2>
        <p style={{ fontSize: 15, color: 'var(--muted2)', lineHeight: 1.4 }}>Choisis quelques ingrédients que tu as sous la main, on te propose les cocktails qui vont avec.</p>
        <a className="btn btn-accent" {...linkProps(PATHS.ideas)}>Choisir mes ingrédients</a>
      </section>

      <section className="panel up" style={{ animationDelay: '.1s', background: '#D6F5E6' }}>
        <div className="row-between">
          <h2 className="h2-lg">Mon bar</h2>
          <span className="tag" style={{ background: 'var(--mint)' }}>{readyCount} prêt{readyCount > 1 ? 's' : ''}</span>
        </div>
        {stockCount ? (
          <>
            <p style={{ fontSize: 15, color: '#3F5A4E' }}>{plural(stockCount, 'ingrédient')} en stock · {plural(readyCount, 'cocktail')} faisable{readyCount > 1 ? 's' : ''} tout de suite</p>
            <div className="row" style={{ flexWrap: 'wrap', gap: 6 }}>
              {preview.map((p) => <span key={p} className="pill">{p}</span>)}
            </div>
            <button type="button" className="btn btn-accent" onClick={() => { setUi({ barTab: 'res' }); navigate('/bar'); }}>Voir ce que je peux faire</button>
          </>
        ) : (
          <>
            <p style={{ fontSize: 15, color: '#3F5A4E', lineHeight: 1.4 }}>Coche ce que tu as à la maison : on te dit ce que tu peux préparer.</p>
            <button type="button" className="btn btn-accent" onClick={() => { setUi({ barTab: 'ing' }); navigate('/bar'); }}>Remplir mon bar</button>
          </>
        )}
      </section>

      {canEdit && (
        <section className="panel up" style={{ animationDelay: '.12s', background: '#FFF3B0', padding: 20 }}>
          <h2 className="h2-lg">Le carnet maison</h2>
          <p style={{ fontSize: 15, color: '#5C5330', lineHeight: 1.4 }}>Ajoute des recettes et des ingrédients maison : tout le monde les verra.</p>
          <div className="grid2" style={{ gap: 8 }}>
            <a className="btn btn-dark" style={{ fontSize: 14, padding: '0 10px' }} {...linkProps('/creer')}>Nouvelle recette</a>
            <button type="button" className="btn" style={{ fontSize: 14, padding: '0 10px' }} onClick={() => openIngSheet({ from: 'home' })}>Nouvel ingrédient</button>
          </div>
        </section>
      )}

      <div className="up" style={{ animationDelay: '.15s' }}>
        <Switch checked={s.prefs.noAlc} onChange={(v) => actions.setPref('noAlc', v)}>Mode sans alcool</Switch>
      </div>

      <section className="col" style={{ gap: 12 }}>
        <div className="row-between">
          <h2 className="h2">Tendances</h2>
          <a className="link-btn" style={{ display: 'inline-flex', alignItems: 'center' }} {...linkProps('/recettes')} onClick={(e) => { linkProps('/recettes').onClick(e); setUi({ cat: 'Tous', q: '' }); }}>Tout voir</a>
        </div>
        <div className="hscroll" style={{ gap: 12 }}>
          {trending.map((c, i) => (
            <a key={c.id} className="mini-card up" style={{ background: c.bg, animationDelay: `${i * 0.05}s` }} {...open(c)}>
              <span className="ccard-art"><CocktailArt c={c} /></span>
              <span className="ccard-name">{c.name}</span>
              <span className="ccard-meta">{c.time} · {c.level}</span>
            </a>
          ))}
        </div>
      </section>

      <section className="col" style={{ gap: 12 }}>
        <h2 className="h2">Envie de…</h2>
        <div className="grid2" style={{ gap: 10 }}>
          {CATS.map(([label, bg]) => {
            const n = all.filter(ok).filter((c) => c.cat === label).length;
            return (
              <button key={label} type="button" onClick={() => { setUi({ cat: label, q: '' }); navigate('/recettes'); }}
                style={{ minHeight: 72, padding: '14px 16px', border: 0, borderRadius: 20, background: bg, textAlign: 'left', display: 'flex', flexDirection: 'column', gap: 2 }}>
                <span style={{ fontFamily: 'var(--display)', fontWeight: 800, fontSize: 18 }}>{label}</span>
                <span className="small" style={{ color: 'var(--muted2)' }}>{plural(n, 'recette')}</span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
