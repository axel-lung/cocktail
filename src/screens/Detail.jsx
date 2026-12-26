import { useState } from 'react';
import { FavButton, Glass, Icon, IC, Photo, photoOf } from '../components.jsx';
import HeroVideo from '../HeroVideo.jsx';
import { fmt, goBack, linkProps, navigate } from '../lib.js';

export default function Detail({ ctx, c }) {
  const { actions, I, stockSet, favSet, setUi, toast, canEdit } = ctx;
  const [n, setN] = useState(1);
  const [confirmDel, setConfirmDel] = useState(false);

  if (!c) {
    return (
      <div className="page">
        <button type="button" className="icon-btn" aria-label="Retour" onClick={() => goBack('/recettes')}><Icon d={IC.back} size={22} sw={2.4} /></button>
        <h1 className="title">Recette introuvable</h1>
        <p className="empty">Cette recette n’existe pas ou plus. <a {...linkProps('/recettes')}>Voir toutes les recettes</a></p>
      </div>
    );
  }

  const rows = c.ing.map(([id, q, u]) => ({
    id, name: I[id][0], has: stockSet.has(id),
    qty: q == null ? 'à ton goût' : `${fmt(q * n)} ${u}`.trim(),
  }));
  const haveN = rows.filter((r) => r.has).length;
  const fav = favSet.has(c.id);
  const photo = photoOf(c);

  const share = async () => {
    const url = `${location.origin}/recettes/${c.id}`;
    try {
      if (navigator.share) await navigator.share({ title: `${c.name} — Shaker`, text: c.desc, url });
      else { await navigator.clipboard.writeText(url); toast('Lien copié !'); }
    } catch (e) {
      if (e?.name !== 'AbortError') toast('Impossible de partager ce lien.');
    }
  };
  const remove = () => {
    if (!confirmDel) { setConfirmDel(true); return; }
    actions.deleteRecipe(c.id);
    if (c.edited) { // recette de base : la version d'origine revient
      setConfirmDel(false);
      toast(`« ${c.name} » : recette d’origine rétablie.`);
      return;
    }
    setUi({ favTab: 'mine' });
    navigate('/favoris', { replace: true });
    toast(`« ${c.name} » supprimée.`);
  };

  const removeButton = (label) => (
    <button type="button" className={`btn btn-danger${confirmDel ? ' armed' : ''}`} onClick={remove} onBlur={() => setConfirmDel(false)}>
      {confirmDel ? 'Confirmer' : label}
    </button>
  );

  return (
    <div>
      <div className={`hero${c.video ? ' wide' : ''}`} style={{ background: c.bg }}>
        {photo ? <Photo src={photo} className="pop" /> : (
          <>
            <span aria-hidden="true" className="hero-ring spin" />
            <span className="pop" style={{ display: 'block', width: 170, height: 204, position: 'relative' }}><Glass c={c} className="flt" /></span>
          </>
        )}
        {c.video && <HeroVideo key={c.video} src={c.video} />}
        <button type="button" className="icon-btn" style={{ left: 20 }} aria-label="Retour" onClick={() => goBack('/recettes')}>
          <Icon d={IC.back} size={22} sw={2.4} />
        </button>
        <FavButton className="icon-btn" style={{ right: 20 }} size={22} on={fav} onToggle={() => actions.toggleFav(c.id)} />
      </div>

      <div className="sheet-top">
        <div className="col up" style={{ gap: 8 }}>
          <h1 style={{ fontSize: 34, fontWeight: 800 }}>{c.name}</h1>
          {c.desc && <p style={{ fontSize: 16, lineHeight: 1.45, color: 'var(--muted2)' }}>{c.desc}</p>}
          <div className="row" style={{ flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
            <span className="tag" style={{ background: '#FFF3B0' }}>{c.time}</span>
            <span className="tag" style={{ background: '#DCEFFF' }}>{c.level}</span>
            <span className="tag" style={{ background: '#E9E2FF' }}>{c.alc ? 'Avec alcool' : 'Sans alcool'}</span>
            {c.mine && <span className="tag" style={{ background: '#FFE0E8' }}>Recette maison</span>}
          </div>
        </div>

        <div className="stepper up" style={{ animationDelay: '.08s' }}>
          <span style={{ fontWeight: 700 }} id="portions">Portions</span>
          <div className="row" style={{ gap: 6 }} role="group" aria-labelledby="portions">
            <button type="button" className="round-btn" aria-label="Moins de verres" disabled={n <= 1} onClick={() => setN(Math.max(1, n - 1))}><Icon d={IC.minus} size={18} sw={2.6} /></button>
            <span aria-live="polite" style={{ minWidth: 72, textAlign: 'center', fontWeight: 800, fontFamily: 'var(--display)', fontSize: 18 }}>{n > 1 ? `${n} verres` : '1 verre'}</span>
            <button type="button" className="round-btn" style={{ background: 'var(--accent)' }} aria-label="Plus de verres" disabled={n >= 12} onClick={() => setN(Math.min(12, n + 1))}><Icon d={IC.plus} size={18} sw={2.6} /></button>
          </div>
        </div>

        <section className="col up" style={{ animationDelay: '.12s' }}>
          <div className="row-baseline">
            <h2 className="h2">Ingrédients</h2>
            <span className="small" style={{ fontWeight: 600, color: 'var(--muted)' }}>
              {haveN === rows.length ? 'Tout est dans ton bar' : `${haveN}/${rows.length} dans ton bar`}
            </span>
          </div>
          <ul className="ing-list">
            {rows.map((r) => (
              <li key={r.id}>
                <button type="button" className="stock-toggle" aria-pressed={r.has} onClick={() => actions.toggleStock(r.id)}
                  aria-label={r.has ? `${r.name} est dans mon bar — retirer` : `${r.name} n’est pas dans mon bar — ajouter`}>
                  {r.has ? <span className="have"><Icon d={IC.check} size={16} sw={3} /></span> : <span className="miss" />}
                </button>
                <span style={{ flex: 1, fontWeight: 600 }}>{r.name}</span>
                <span style={{ fontSize: 14, color: 'var(--muted)', textAlign: 'right' }}>{r.qty}</span>
              </li>
            ))}
          </ul>
          {haveN < rows.length && <p className="small muted">Touche un rond pour ajouter l’ingrédient à ton bar.</p>}
        </section>

        <section className="col up" style={{ animationDelay: '.16s', paddingBottom: 8 }}>
          <h2 className="h2">Préparation</h2>
          <ol className="steps">
            {c.steps.map((text, i) => (
              <li key={i}>
                <span className="step-num" style={{ background: c.bg }}>{i + 1}</span>
                <span style={{ paddingTop: 5, lineHeight: 1.45 }}>{text}</span>
              </li>
            ))}
          </ol>
        </section>

        {!canEdit ? (
          <button type="button" className="btn" style={{ marginBottom: 8 }} onClick={share}>Partager</button>
        ) : (
          <div className="grid2" style={{ gap: 8, paddingBottom: 8 }}>
            <a className="btn" {...linkProps(`/creer/${c.id}`, { state: { back: true } })}><Icon d={IC.pencil} size={18} />Modifier</a>
            {c.mine ? removeButton('Supprimer') : (
              <>
                <a className="btn" {...linkProps('/creer', { state: { base: c.id } })}><Icon d={IC.copy} size={18} />Ma version</a>
                <button type="button" className="btn" style={c.edited ? undefined : { gridColumn: '1 / -1' }} onClick={share}>Partager</button>
                {c.edited && removeButton('Rétablir l’original')}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
