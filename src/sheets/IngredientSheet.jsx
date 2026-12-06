import { useState } from 'react';
import { GICON, GROUPS, LIMITS, NIC } from '../../shared/catalog.js';
import { Icon, Sheet, Switch } from '../components.jsx';
import { norm } from '../lib.js';

const COLOR_NAMES = ['Rose', 'Pêche', 'Citron', 'Pomme', 'Menthe', 'Ciel', 'Lavande', 'Sable'];

export default function IngredientSheet({ ctx, opts, onClose }) {
  const { actions, I } = ctx;
  const [name, setName] = useState((opts.name || '').slice(0, LIMITS.name));
  const [grp, setGrp] = useState('Frais');
  const [color, setColor] = useState(0);
  const [inStock, setInStock] = useState(true);

  const n = name.trim();
  const dup = !!n && Object.keys(I).some((id) => norm(I[id][0]) === norm(n));
  const cant = !n || dup;

  const submit = (e) => {
    e.preventDefault();
    if (cant) return;
    const ing = { name: n, grp, color: NIC[color] };
    const id = actions.createIngredient({ ...ing, inStock });
    opts.onCreated?.(id, ing);
    onClose();
  };

  return (
    <Sheet onClose={onClose} labelledBy="ni-title">
      <form onSubmit={submit} className="col" style={{ gap: 16 }}>
        <div className="row" style={{ gap: 14 }}>
          <span aria-hidden="true" style={{ flex: 'none', width: 64, height: 64, borderRadius: '50%', background: NIC[color], border: '2.5px solid var(--ink)', display: 'grid', placeItems: 'center', transition: 'background .25s' }}>
            <Icon d={GICON[grp]} size={28} sw={2} />
          </span>
          <div className="col" style={{ gap: 2, minWidth: 0 }}>
            <h2 id="ni-title" className="h2-lg">Nouvel ingrédient</h2>
            <p style={{ fontSize: 14, color: 'var(--muted)', overflowWrap: 'anywhere' }}>{n || 'Nom de l’ingrédient'} · {grp}</p>
          </div>
        </div>

        <label className="field">Nom
          <input className="input" type="text" value={name} maxLength={LIMITS.name} onChange={(e) => setName(e.target.value)} placeholder="Ex. Sirop de lavande"
            aria-invalid={dup || undefined} aria-describedby={dup ? 'ni-dup' : undefined} />
        </label>

        <fieldset>
          <legend>Catégorie</legend>
          <div className="grid2" style={{ gap: 8 }}>
            {GROUPS.map((g) => (
              <button key={g} type="button" className="chip" aria-pressed={grp === g} onClick={() => setGrp(g)}
                style={{ minHeight: 52, borderRadius: 18, justifyContent: 'flex-start', padding: '0 12px' }}>
                <Icon d={GICON[g]} size={20} sw={2} />{g}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend>Couleur</legend>
          <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
            {NIC.map((c, i) => (
              <button key={c} type="button" className="swatch" aria-label={`Couleur ${COLOR_NAMES[i] || i + 1}`} aria-pressed={color === i} style={{ background: c }} onClick={() => setColor(i)} />
            ))}
          </div>
        </fieldset>

        <Switch checked={inStock} onChange={setInStock}>Je l’ai dans mon bar</Switch>
        {dup && <p id="ni-dup" className="error-text">Cet ingrédient existe déjà.</p>}

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.4fr', gap: 8 }}>
          <button type="button" className="btn" style={{ minHeight: 52, borderRadius: 26 }} onClick={onClose}>Annuler</button>
          <button type="submit" className="btn" disabled={cant}
            style={{ minHeight: 52, borderRadius: 26, fontWeight: 800, background: cant ? '#E4EAE7' : 'var(--accent)' }}>Créer l’ingrédient</button>
        </div>
      </form>
    </Sheet>
  );
}
