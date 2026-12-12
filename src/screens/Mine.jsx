import { GICON } from '../../shared/catalog.js';
import { CocktailArt, CocktailCard, Icon, IC, Segmented } from '../components.jsx';
import { linkProps } from '../lib.js';

const dashed = (bg) => ({
  minHeight: 100, padding: '10px 12px', borderRadius: 24, textAlign: 'center', border: '2.5px dashed var(--ink)', background: bg, color: 'var(--ink)', textDecoration: 'none',
  display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8,
  fontFamily: 'var(--display)', fontWeight: 800, fontSize: 16,
});
const plusDisc = (
  <span style={{ width: 40, height: 40, borderRadius: '50%', background: '#fff', border: '2px solid var(--ink)', display: 'grid', placeItems: 'center' }}>
    <Icon d={IC.plus} size={18} sw={2.8} />
  </span>
);

export default function Mine({ ctx }) {
  const { s, actions, I, all, mine, favSet, ui, setUi, open, openIngSheet, openAccount, canEdit } = ctx;
  const favs = s.favs.map((id) => all.find((c) => c.id === id)).filter(Boolean);
  const myIngs = Object.keys(s.customIng);
  const name = s.user?.username;

  return (
    <div className="page">
      <div className="row-between up">
        <h1 className="title">Mes cocktails</h1>
        <button type="button" className="avatar" onClick={openAccount} aria-label={name ? `Mon compte (${name})` : 'Réglages et connexion'}>
          {name ? name[0].toUpperCase() : <Icon d={IC.user} />}
        </button>
      </div>
      <div className="up" style={{ animationDelay: '.05s' }}>
        <Segmented label="Mes cocktails" value={ui.favTab} onChange={(favTab) => setUi({ favTab })}
          items={[['favs', `Favoris (${favs.length})`], ['mine', `Recettes maison (${mine.length})`]]} />
      </div>

      {ui.favTab === 'favs' ? (
        <>
          <div className="grid2 grow">
            {favs.map((c, i) => (
              <CocktailCard key={c.id} c={c} fav link={open(c)} onToggleFav={() => actions.toggleFav(c.id)} delay={Math.min(i, 12) * 0.05} />
            ))}
          </div>
          {!favs.length && (
            <p className="empty" style={{ background: '#FFE0E8', color: 'var(--ink)' }}>
              Pas encore de favoris. Touche le cœur sur une recette pour la retrouver ici.
            </p>
          )}
        </>
      ) : (
        <>
          {canEdit && (
            <div className="grid2" style={{ gap: 10 }}>
              <a style={dashed('#FFF3B0')} {...linkProps('/creer')}>{plusDisc}Nouvelle recette</a>
              <button type="button" style={dashed('#E9E2FF')} onClick={() => openIngSheet({ from: 'mine' })}>{plusDisc}Nouvel ingrédient</button>
            </div>
          )}

          <h2 className="h2" style={{ fontSize: 20, marginTop: 4 }}>Recettes maison</h2>
          {mine.map((c, i) => (
            <a key={c.id} className="list-row up" style={{ gap: 14, padding: '10px 14px 10px 10px', borderRadius: 24, background: c.bg, animationDelay: `${Math.min(i, 10) * 0.05}s` }} {...open(c)}>
              <span style={{ flex: 'none', width: 72, height: 80, display: 'block' }}><CocktailArt c={c} bubbles={0} /></span>
              <span className="col" style={{ flex: 1, minWidth: 0, gap: 3 }}>
                <span style={{ fontFamily: 'var(--display)', fontWeight: 800, fontSize: 18 }}>{c.name}</span>
                <span className="small" style={{ color: 'var(--muted2)', lineHeight: 1.35 }}>{c.ing.map((x) => I[x[0]][0]).join(', ')}</span>
              </span>
              <Icon d={IC.chevron} size={20} sw={2.4} />
            </a>
          ))}
          {!mine.length && <p className="empty" style={{ padding: 18, borderRadius: 20 }}>Aucune recette maison pour l’instant.</p>}

          <h2 className="h2" style={{ fontSize: 20, marginTop: 4 }}>Ingrédients maison</h2>
          {myIngs.length ? (
            <ul className="row" style={{ flexWrap: 'wrap', listStyle: 'none', margin: 0, padding: 0 }}>
              {myIngs.map((id) => {
                const [n, grp, color] = I[id];
                return (
                  <li key={id} className="pop" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, minHeight: 44, padding: '6px 0 6px 8px', borderRadius: 22, background: '#fff', border: '2px solid var(--line)', fontWeight: 700, fontSize: 14 }}>
                    <span style={{ flex: 'none', width: 28, height: 28, borderRadius: '50%', background: color, border: '2px solid var(--ink)', display: 'grid', placeItems: 'center' }}>
                      <Icon d={GICON[grp]} size={14} sw={2} />
                    </span>
                    {n}
                    <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--muted)' }}>{grp}</span>
                    {canEdit ? (
                      <button type="button" aria-label={`Supprimer l’ingrédient ${n}`} onClick={() => actions.deleteIngredient(id)}
                        style={{ flex: 'none', width: 40, height: 40, margin: '-6px 0', border: 0, background: 'none', borderRadius: '50%', display: 'grid', placeItems: 'center' }}>
                        <Icon d={IC.x} size={14} sw={2.6} />
                      </button>
                    ) : <span style={{ width: 12 }} />}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p style={{ fontSize: 14, color: 'var(--muted)' }}>
              {canEdit ? 'Crée un ingrédient pour l’utiliser dans les bars et les recettes.' : 'Aucun ingrédient maison pour l’instant.'}
            </p>
          )}
        </>
      )}
    </div>
  );
}
