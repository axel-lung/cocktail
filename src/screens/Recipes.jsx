import { CATS } from '../../shared/catalog.js';
import { CocktailCard, SearchField, Switch } from '../components.jsx';
import { norm, plural } from '../lib.js';

export default function Recipes({ ctx }) {
  const { s, actions, I, all, mine, ok, favSet, ui, setUi, open } = ctx;
  const qn = norm(ui.q);
  const list = all
    .filter(ok)
    .filter((c) => ui.cat === 'Tous' || c.cat === ui.cat)
    .filter((c) => !qn || norm(c.name).includes(qn) || c.ing.some((x) => norm(I[x[0]][0]).includes(qn)));
  const chips = [['Tous', 'Tous'], ...CATS.map(([k]) => [k, k]), ...(mine.length ? [['Création', 'Mes créations']] : [])];

  return (
    <div className="page">
      <div className="row-baseline up">
        <h1 className="title">Recettes</h1>
        <span className="count">{plural(list.length, 'cocktail')}</span>
      </div>
      <div className="up" style={{ animationDelay: '.05s' }}>
        <SearchField label="Rechercher un cocktail ou un ingrédient" value={ui.q} onChange={(q) => setUi({ q })} placeholder="Mojito, gin, fraise…" />
      </div>
      <Switch checked={s.prefs.noAlc} onChange={(v) => actions.setPref('noAlc', v)}>Sans alcool</Switch>
      <div className="hscroll" role="group" aria-label="Catégories">
        {chips.map(([key, label]) => (
          <button key={key} type="button" className="chip" aria-pressed={ui.cat === key} onClick={() => setUi({ cat: key })}>{label}</button>
        ))}
      </div>
      <div className="grid2 grow">
        {list.map((c, i) => (
          <CocktailCard key={c.id} c={c} fav={favSet.has(c.id)} link={open(c)} onToggleFav={() => actions.toggleFav(c.id)} delay={Math.min(i, 12) * 0.04} />
        ))}
      </div>
      {!list.length && <p className="empty">Aucun cocktail ne correspond. Essaie un autre mot ou une autre envie.</p>}
    </div>
  );
}
