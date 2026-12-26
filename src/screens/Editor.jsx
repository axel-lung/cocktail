import { useEffect, useMemo, useRef, useState } from 'react';
import { builtin, G, GL, LEVELS, LIMITS, SW, TIMES, UNIT_DEF, UNITS } from '../../shared/catalog.js';
import { CocktailArt, Icon, IC } from '../components.jsx';
import { goBack, linkProps, navigate, newId, norm, plural } from '../lib.js';
import { preparePhoto } from '../photo.js';
import { prepareVideo } from '../video.js';

const blank = () => ({ name: '', desc: '', glass: 'rocks', color: 0, time: '5 min', level: 'Facile', ing: [], steps: [''], pickQ: '' });
const qtyText = (q) => (q == null ? '' : String(q).replace('.', ','));

// Couleur de la palette la plus proche de celle d'un cocktail du catalogue.
function nearestColor(hex) {
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [r, g, b] = rgb(hex);
  let best = 0, bestD = Infinity;
  SW.forEach(([drink], i) => {
    const [r2, g2, b2] = rgb(drink);
    const d = (r - r2) ** 2 + (g - g2) ** 2 + (b - b2) ** 2;
    if (d < bestD) { bestD = d; best = i; }
  });
  return best;
}

function initialDraft({ editId, baseId, recipes, all, I }) {
  if (editId) {
    // Recette de base : sa version modifiée s'il y en a une, sinon celle du catalogue.
    const base = builtin(editId);
    const r = recipes.find((x) => x.id === editId) || base;
    if (!r) return null;
    return {
      ...blank(), name: r.name, desc: r.desc || '', glass: G[r.glass] ? r.glass : 'rocks', color: r.color ?? (base ? null : 0),
      time: TIMES.includes(r.time) ? r.time : '5 min', level: LEVELS.includes(r.level) ? r.level : 'Facile',
      ing: r.ing.filter(([id]) => I[id]).map(([id, q, u]) => ({ id, q: qtyText(q), u: q == null ? 'à ton goût' : (UNITS.includes(u) ? u : 'pièce(s)') })),
      steps: r.steps?.length ? [...r.steps] : [''],
    };
  }
  const base = baseId && all.find((c) => c.id === baseId);
  if (base) {
    return {
      ...blank(), name: `${base.name} (ma version)`.slice(0, LIMITS.recipeName), desc: base.desc,
      glass: base.glass, color: base.colorIdx ?? nearestColor(base.drink),
      time: TIMES.includes(base.time) ? base.time : '5 min', level: LEVELS.includes(base.level) ? base.level : 'Facile',
      ing: base.ing.map(([id, q, u]) => ({ id, q: qtyText(q), u: q == null ? 'à ton goût' : (UNITS.includes(u) ? u : 'pièce(s)') })),
      steps: [...base.steps],
    };
  }
  return blank();
}

export default function Editor({ ctx, editId, baseId }) {
  const { s, actions, I, all, stockSet, setUi, openIngSheet, toast } = ctx;
  const [initial] = useState(() => initialDraft({ editId, baseId, recipes: s.recipes, all, I }));
  const [draft, setDraftState] = useState(initial);
  const [saving, setSaving] = useState(false);
  const setDraft = (patch) => setDraftState((d) => ({ ...d, ...(typeof patch === 'function' ? patch(d) : patch) }));

  // Fixé dès l'ouverture : si l'envoi de la photo échoue, réessayer ne crée pas de doublon.
  const [id] = useState(() => editId || newId('r'));
  // undefined : photo inchangée ; null : à retirer ; { blob, url } : à envoyer.
  const [photo, setPhoto] = useState(undefined);
  const [preparing, setPreparing] = useState(false);
  const fileRef = useRef(null);
  const savedPhoto = editId && all.find((c) => c.id === editId)?.photo;
  const photoUrl = photo === undefined ? savedPhoto : photo?.url;
  // Même principe pour la vidéo.
  const [video, setVideo] = useState(undefined);
  const [checking, setChecking] = useState(false);
  const videoRef = useRef(null);
  const savedVideo = editId && all.find((c) => c.id === editId)?.video;
  const videoUrl = video === undefined ? savedVideo : video?.url;
  useEffect(() => () => { if (video) URL.revokeObjectURL(video.url); }, [video]);
  const mediaChanged = photo !== undefined || video !== undefined;

  const dirty = useMemo(() => JSON.stringify({ ...draft, pickQ: '' }) !== JSON.stringify({ ...initial, pickQ: '' }), [draft, initial]);
  useEffect(() => {
    if ((!dirty && !mediaChanged) || saving) return undefined;
    const warn = (e) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty, mediaChanged, saving]);

  const base = builtin(editId); // recette de base en cours de modification
  const leave = () => {
    if (!editId) setUi({ favTab: 'mine' });
    goBack(editId ? `/recettes/${editId}` : '/favoris');
  };

  if (!draft) {
    return (
      <div className="page">
        <button type="button" className="icon-btn" aria-label="Retour" onClick={() => goBack('/favoris')}><Icon d={IC.back} size={22} sw={2.4} /></button>
        <h1 className="title">Recette introuvable</h1>
        <p className="empty">Cette recette n’existe pas ou plus. <a {...linkProps('/creer')}>Créer une nouvelle recette</a></p>
      </div>
    );
  }

  // Une recette de base peut garder ses couleurs d'origine (color null), hors palette.
  const swatches = [...(base ? [[null, base.drink, 'd’origine']] : []), ...SW.map(([drink, , label], i) => [i, drink, label])];
  const sw = SW[draft.color] || (base ? [base.drink, base.bg] : SW[0]);
  const rows = draft.ing.filter((x) => I[x.id]);
  const setRow = (id, patch) => setDraft((d) => ({ ing: d.ing.map((x) => (x.id === id ? { ...x, ...patch } : x)) }));
  const addIng = (id, grp) => setDraft((d) => (d.ing.some((x) => x.id === id) || d.ing.length >= LIMITS.ing ? { pickQ: '' }
    : { pickQ: '', ing: [...d.ing, { id, q: '', u: UNIT_DEF[grp] || 'cl' }] }));

  const pqRaw = draft.pickQ.trim();
  const pq = norm(pqRaw);
  const exact = Object.keys(I).some((id) => norm(I[id][0]) === pq);
  const pickChips = Object.keys(I)
    .filter((id) => !draft.ing.some((x) => x.id === id) && (!pq || norm(I[id][0]).includes(pq)))
    .sort((a, b) => (stockSet.has(b) ? 1 : 0) - (stockSet.has(a) ? 1 : 0))
    .slice(0, pq ? 24 : 10);
  const full = draft.ing.length >= LIMITS.ing;

  const missing = [draft.name.trim() ? null : 'un nom', rows.length ? null : 'au moins un ingrédient'].filter(Boolean);
  const canSave = !missing.length && !saving && !preparing && !checking;

  const pickPhoto = async (e) => {
    const file = e.target.files[0];
    e.target.value = ''; // pour pouvoir rechoisir le même fichier
    if (!file) return;
    setPreparing(true);
    try {
      setPhoto(await preparePhoto(file, sw[1]));
    } catch (err) {
      toast(err.message);
    }
    setPreparing(false);
  };

  const pickVideo = async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    setChecking(true);
    try {
      setVideo(await prepareVideo(file));
    } catch (err) {
      toast(err.message);
    }
    setChecking(false);
  };

  const save = async () => {
    if (!canSave) return;
    const ing = rows.map((x) => {
      const n = parseFloat(String(x.q).replace(',', '.'));
      const none = x.u === 'à ton goût' || !(n > 0);
      return [x.id, none ? null : Math.min(Math.round(n * 100) / 100, 1000), none ? '' : x.u];
    });
    const steps = draft.steps.map((t) => t.trim()).filter(Boolean);
    const r = { id, name: draft.name.trim(), desc: draft.desc.trim(), glass: draft.glass, color: draft.color, time: draft.time, level: draft.level, ing, steps };
    setSaving(true);
    try {
      // Seule la photo ou la vidéo change : on n'enregistre pas la recette, pour qu'une recette
      // de base continue de suivre le catalogue.
      if (!editId || dirty || !mediaChanged) await actions.saveRecipe(r);
      if (photo !== undefined) await actions.savePhoto(id, photo && photo.blob);
      if (video !== undefined) await actions.saveVideo(id, video && video.blob);
    } catch {
      setSaving(false);
      return;
    }
    if (!base) setUi({ favTab: 'mine' });
    toast(editId ? 'Modifications enregistrées.' : `« ${r.name} » ajoutée aux recettes maison !`);
    if (editId && history.state?.back && (history.state?.idx || 0) > 0) history.back();
    else navigate(`/recettes/${id}`, { replace: true, state: { from: base ? 'recipes' : 'favs' } });
  };

  return (
    <div className="page" style={{ paddingTop: 20, gap: 20 }}>
      <div className="row" style={{ gap: 10 }}>
        <button type="button" className="icon-btn" aria-label="Retour" onClick={leave}><Icon d={IC.back} size={22} sw={2.4} /></button>
        <h1 style={{ fontSize: 30, fontWeight: 800 }}>{editId ? 'Modifier la recette' : 'Nouvelle recette'}</h1>
      </div>

      <div aria-hidden="true" style={{ height: 230, borderRadius: 28, background: sw[1], display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4, transition: 'background .3s' }}>
        <span style={{ display: 'block', width: 156, height: 156 }}><CocktailArt className="flt" c={{ id, photo: photoUrl, glass: draft.glass, drink: sw[0], garnish: base ? base.garnish : '#7BD88F' }} /></span>
        <span style={{ fontFamily: 'var(--display)', fontWeight: 800, fontSize: 22, padding: '0 16px', textAlign: 'center', overflowWrap: 'anywhere' }}>{draft.name.trim() || 'Ton cocktail'}</span>
        <span className="small" style={{ fontWeight: 600, color: 'var(--muted2)' }}>{draft.time} · {draft.level}</span>
      </div>

      <fieldset>
        <legend>Photo</legend>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={pickPhoto} />
        <div className="row" style={{ flexWrap: 'wrap' }}>
          <button type="button" className="btn-sm" disabled={preparing || saving} onClick={() => fileRef.current.click()}>
            <Icon d={IC.photo} size={18} />{preparing ? 'Préparation…' : photoUrl ? 'Changer la photo' : 'Importer une photo'}
          </button>
          {photoUrl && <button type="button" className="btn-sm" disabled={saving} onClick={() => setPhoto(savedPhoto ? null : undefined)}><Icon d={IC.x} size={16} sw={2.6} />Retirer</button>}
        </div>
        <p className="small muted" style={{ marginTop: 8 }}>Recadrée au carré, au centre. Sans photo, on affiche le verre dessiné.</p>
      </fieldset>

      <fieldset>
        <legend>Vidéo</legend>
        <input ref={videoRef} type="file" accept="video/mp4" hidden onChange={pickVideo} />
        {videoUrl && <video key={videoUrl} src={videoUrl} className="video-preview" controls muted playsInline preload="metadata" aria-label="Aperçu de la vidéo" />}
        <div className="row" style={{ flexWrap: 'wrap' }}>
          <button type="button" className="btn-sm" disabled={checking || saving} onClick={() => videoRef.current.click()}>
            <Icon d={IC.video} size={18} />{checking ? 'Vérification…' : videoUrl ? 'Changer la vidéo' : 'Importer une vidéo'}
          </button>
          {videoUrl && <button type="button" className="btn-sm" disabled={saving} onClick={() => setVideo(savedVideo ? null : undefined)}><Icon d={IC.x} size={16} sw={2.6} />Retirer</button>}
        </div>
        <p className="small muted" style={{ marginTop: 8 }}>MP4, {LIMITS.video / 1024 / 1024} Mo maximum. Sur la recette, elle remplace la photo après 3 secondes, sans le son, recadrée en 16:9.</p>
      </fieldset>

      <label className="field">Nom du cocktail
        <input className="input" type="text" value={draft.name} maxLength={LIMITS.recipeName} onChange={(e) => setDraft({ name: e.target.value })} placeholder="Ex. Le Jardin d’été" />
      </label>
      <label className="field">Description
        <textarea className="input" rows={2} value={draft.desc} maxLength={LIMITS.desc} onChange={(e) => setDraft({ desc: e.target.value })} placeholder="En une phrase : à quoi il ressemble ?" />
      </label>

      <fieldset>
        <legend>Verre</legend>
        <div className="grid3" style={{ gap: 8 }}>
          {GL.map(([k, label]) => (
            <button key={k} type="button" className="chip" aria-pressed={draft.glass === k} onClick={() => setDraft({ glass: k })}
              style={{ minHeight: 96, borderRadius: 18, flexDirection: 'column', gap: 4, fontSize: 13, padding: '0 6px' }}>
              <svg viewBox="0 0 100 120" width="40" height="48" aria-hidden="true" focusable="false">
                <path d={G[k].o} fill="none" stroke="#1F1A3D" strokeWidth="5" strokeLinejoin="round" />
              </svg>
              {label}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend>Couleur</legend>
        <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
          {swatches.map(([color, drink, label]) => (
            <button key={label} type="button" className="swatch" aria-label={`Couleur ${label}`} aria-pressed={draft.color === color} style={{ background: drink }} onClick={() => setDraft({ color })} />
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend>Temps</legend>
        <div className="row" style={{ flexWrap: 'wrap' }}>
          {TIMES.map((t) => <button key={t} type="button" className="chip" aria-pressed={draft.time === t} onClick={() => setDraft({ time: t })}>{t}</button>)}
        </div>
      </fieldset>

      <fieldset>
        <legend>Difficulté</legend>
        <div className="row" style={{ flexWrap: 'wrap' }}>
          {LEVELS.map((t) => <button key={t} type="button" className="chip" aria-pressed={draft.level === t} onClick={() => setDraft({ level: t })}>{t}</button>)}
        </div>
      </fieldset>

      <section className="col">
        <div className="row-baseline">
          <h2 className="h2">Ingrédients</h2>
          <span className="small" style={{ fontWeight: 600, color: 'var(--muted)' }}>{rows.length ? `${plural(rows.length, 'ajouté')}` : 'Aucun pour l’instant'}</span>
        </div>
        {rows.map((x) => {
          const [name, , color] = I[x.id];
          const off = x.u === 'à ton goût';
          return (
            <div key={x.id} className="pop" style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '10px 6px 10px 14px', background: '#fff', borderRadius: 20, border: '2px solid var(--line)' }}>
              <div className="row" style={{ gap: 10 }}>
                <span aria-hidden="true" style={{ flex: 'none', width: 16, height: 16, borderRadius: '50%', background: color, border: '2px solid var(--ink)' }} />
                <span style={{ flex: 1, minWidth: 0, fontWeight: 700 }}>{name}</span>
                <button type="button" className="icon-btn" style={{ background: 'none' }} aria-label={`Retirer ${name}`}
                  onClick={() => setDraft((d) => ({ ing: d.ing.filter((y) => y.id !== x.id) }))}>
                  <Icon d={IC.x} size={18} sw={2.6} />
                </button>
              </div>
              <div className="row" style={{ paddingRight: 8 }}>
                <input className="input-sm" style={{ flex: 1 }} type="text" inputMode="decimal" maxLength={7} aria-label={`Quantité de ${name}`}
                  value={off ? '' : x.q} disabled={off} placeholder={off ? '—' : 'Quantité'} onChange={(e) => setRow(x.id, { q: e.target.value.replace(/[^0-9.,]/g, '') })} />
                <select className="input-sm" style={{ flex: 1.3, padding: '0 10px', fontSize: 15 }} aria-label={`Unité pour ${name}`} value={x.u} onChange={(e) => setRow(x.id, { u: e.target.value })}>
                  {UNITS.map((u) => <option key={u} value={u}>{u || 'sans unité'}</option>)}
                </select>
              </div>
            </div>
          );
        })}

        <div style={{ padding: 14, borderRadius: 22, background: '#D6F5E6', display: 'flex', flexDirection: 'column', gap: 10 }}>
          {full ? (
            <p style={{ fontSize: 14, fontWeight: 600 }}>Tu as atteint {LIMITS.ing} ingrédients : c’est le maximum.</p>
          ) : (
            <>
              <label className="search" style={{ height: 48, borderColor: 'var(--ink)' }}>
                <Icon d={IC.search} size={18} />
                <span className="sr-only">Ajouter un ingrédient</span>
                <input type="search" value={draft.pickQ} onChange={(e) => setDraft({ pickQ: e.target.value })} placeholder="Ajouter un ingrédient…" autoComplete="off" enterKeyHint="search" />
              </label>
              <div className="row" style={{ flexWrap: 'wrap' }}>
                {pickChips.map((id) => (
                  <button key={id} type="button" className="btn-sm" style={{ padding: '0 14px 0 10px', fontWeight: 600, fontSize: 14 }} onClick={() => addIng(id, I[id][1])}>
                    <span aria-hidden="true" style={{ width: 14, height: 14, borderRadius: '50%', background: I[id][2], border: '1.5px solid var(--ink)' }} />
                    <span className="sr-only">Ajouter </span>{I[id][0]}
                  </button>
                ))}
                <button type="button" className="btn-sm" style={{ padding: '0 14px 0 10px', border: '2px dashed var(--ink)', background: '#FFF3B0', fontWeight: 800, fontSize: 14 }}
                  onClick={() => openIngSheet({ from: 'recipe', name: pq && !exact ? pqRaw : '', onCreated: (id, ing) => addIng(id, ing.grp) })}>
                  <Icon d={IC.plus} size={16} sw={2.8} />{pq && !exact ? `Créer « ${pqRaw} »` : 'Nouvel ingrédient'}
                </button>
              </div>
            </>
          )}
        </div>
      </section>

      <section className="col">
        <h2 className="h2">Étapes</h2>
        {draft.steps.map((text, i) => (
          <div key={i} className="row" style={{ alignItems: 'flex-start' }}>
            <span aria-hidden="true" className="step-num" style={{ marginTop: 10, background: '#FFF3B0' }}>{i + 1}</span>
            <textarea className="input" rows={2} style={{ flex: 1, minWidth: 0, minHeight: 64, padding: '10px 12px', borderRadius: 16 }} aria-label={`Étape ${i + 1}`}
              value={text} maxLength={LIMITS.step} placeholder="Décris cette étape…"
              onChange={(e) => { const v = e.target.value; setDraft((d) => ({ steps: d.steps.map((y, j) => (j === i ? v : y)) })); }} />
            <button type="button" className="icon-btn" style={{ marginTop: 4, background: 'none' }} aria-label={`Supprimer l’étape ${i + 1}`}
              onClick={() => setDraft((d) => ({ steps: d.steps.length > 1 ? d.steps.filter((_, j) => j !== i) : [''] }))}>
              <Icon d={IC.x} size={18} sw={2.6} />
            </button>
          </div>
        ))}
        {draft.steps.length < LIMITS.steps && (
          <button type="button" className="btn-sm" style={{ alignSelf: 'flex-start' }} onClick={() => setDraft((d) => ({ steps: [...d.steps, ''] }))}>
            <Icon d={IC.plus} size={16} sw={2.8} />Ajouter une étape
          </button>
        )}
        <p className="small muted">Sans étape, on affichera des instructions de base.</p>
      </section>

      <div className="col" style={{ gap: 8, paddingBottom: 8 }}>
        {missing.length > 0 && <p className="error-text" style={{ textAlign: 'center' }}>Il manque {missing.join(' et ')}.</p>}
        <button type="button" className="btn-big" disabled={!canSave} onClick={save}
          style={{ background: canSave ? 'var(--accent)' : '#E4EAE7', boxShadow: '0 5px 0 var(--ink)', fontSize: 19 }}>
          {saving ? (video ? 'Envoi de la vidéo…' : 'Enregistrement…') : editId ? 'Enregistrer les modifications' : 'Enregistrer la recette'}
        </button>
      </div>
    </div>
  );
}
