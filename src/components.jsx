import { useEffect, useRef } from 'react';
import { G } from '../shared/catalog.js';

export const IC = {
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-5-5',
  back: 'M15 5l-7 7 7 7',
  heart: 'M12 20s-7-4.4-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-2 4.6-9 9-9 9z',
  minus: 'M5 12h14',
  plus: 'M12 5v14M5 12h14',
  check: 'M5 12l5 5 9-10',
  x: 'M6 6l12 12M18 6L6 18',
  photo: 'M4 7h4l2-3h4l2 3h4v13H4zM12 10a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z',
  video: 'M3 6h12v12H3zM15 10l6-3v10l-6-3',
  play: 'M8 5l11 7-11 7z',
  pause: 'M8 5v14M16 5v14',
  arrow: 'M5 12h14M13 6l6 6-6 6',
  chevron: 'M9 5l7 7-7 7',
  pencil: 'M4 20h4L19 9l-4-4L4 16zM14 6l4 4',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 4-6 8-6s8 2 8 6',
  copy: 'M9 9h11v11H9zM5 15V4h11',
};

export function Icon({ d, size = 20, sw = 2.2, color = '#1F1A3D', fill = 'none' }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">
      <path d={d} style={{ fill, stroke: color }} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// Le verre illustré, dessiné à partir de la forme et des couleurs du cocktail.
export function Glass({ c, bubbles = 3, stroke = 2.5, className }) {
  const g = G[c.glass] || G.rocks;
  return (
    <svg viewBox="0 0 100 120" width="100%" height="100%" aria-hidden="true" focusable="false" className={className}>
      <path d={g.l} fill={c.drink} style={{ transition: 'fill .3s' }} />
      {bubbles > 0 && <circle className="bub" cx="44" cy={g.by} r="2.5" fill="#fff" />}
      {bubbles > 1 && <circle className="bub" cx="54" cy={g.by} r="2" fill="#fff" style={{ animationDelay: '.8s' }} />}
      {bubbles > 2 && <circle className="bub" cx="61" cy={g.by} r="3" fill="#fff" style={{ animationDelay: '1.6s' }} />}
      <path d={g.o} fill="#fff" fillOpacity=".35" stroke="#1F1A3D" strokeWidth={stroke} strokeLinejoin="round" />
      <circle cx={g.gx} cy={g.gy} r="10" fill={c.garnish} stroke="#1F1A3D" strokeWidth={stroke} />
      {stroke < 3.5 && <circle cx={g.gx} cy={g.gy} r="5" fill="#fff" opacity=".55" />}
    </svg>
  );
}

// Photos livrées avec le site : src/assets/cocktails/<identifiant>.webp (ou .png, .jpg).
// La liste est établie à la compilation. Une photo importée (c.photo) passe devant.
const PHOTOS = Object.fromEntries(
  Object.entries(import.meta.glob('./assets/cocktails/*.{webp,png,jpg}', { eager: true, query: '?url', import: 'default' }))
    .map(([file, url]) => [file.replace(/^.*\/|\.\w+$/g, ''), url]),
);
export const photoOf = (c) => c.photo || PHOTOS[c.id];

// Le nom du cocktail est toujours écrit à côté : la photo est décorative.
export function Photo({ src, className = '' }) {
  return <img src={src} alt="" loading="lazy" decoding="async" draggable="false" className={`photo ${className}`} />;
}

// La photo du cocktail si elle existe, sinon le verre illustré.
export function CocktailArt({ c, ...glass }) {
  const src = photoOf(c);
  return src ? <Photo src={src} /> : <Glass c={c} {...glass} />;
}

export function ShakerArt({ accent, className, width, height, bubbles = false, style }) {
  return (
    <svg viewBox="0 0 120 200" width={width} height={height} aria-hidden="true" focusable="false" className={className} style={style}>
      <rect x="48" y="8" width="24" height="14" rx="6" style={{ fill: accent }} stroke="#1F1A3D" strokeWidth="3" />
      <path d="M38 22H82L86 54H34Z" fill="#FFD9E4" stroke="#1F1A3D" strokeWidth="3" strokeLinejoin="round" />
      <rect x="30" y="54" width="60" height="12" rx="4" fill="#1F1A3D" />
      <path d="M32 66H88L80 186Q79 192 72 192H48Q41 192 40 186Z" fill="#DCEFFF" stroke="#1F1A3D" strokeWidth="3" strokeLinejoin="round" />
      <path d="M46 82L52 174" stroke="#fff" strokeWidth="7" strokeLinecap="round" opacity=".85" />
      {bubbles && (
        <>
          <circle cx="66" cy="120" r="8" fill="#fff" stroke="#1F1A3D" strokeWidth="2.5" />
          <circle cx="62" cy="150" r="5" fill="#fff" stroke="#1F1A3D" strokeWidth="2.5" />
        </>
      )}
    </svg>
  );
}

export function Lime({ size = 56, className = 'spin' }) {
  return (
    <span className={`lime ${className}`} aria-hidden="true" style={{ width: size, height: size }}>
      <svg viewBox="0 0 40 40" width={size * 0.72} height={size * 0.72}>
        <circle cx="20" cy="20" r="14" fill="#C6F432" stroke="#1F1A3D" strokeWidth="2.5" />
        <path d="M20 6V34M6 20H34M10 10L30 30M30 10L10 30" stroke="#1F1A3D" strokeWidth="2" />
      </svg>
    </span>
  );
}

export function Switch({ checked, onChange, children }) {
  return (
    <button type="button" role="switch" aria-checked={checked} className="switch" onClick={() => onChange(!checked)}>
      <span className="track"><span className="knob" /></span>
      {children}
    </button>
  );
}

export function SearchField({ value, onChange, placeholder, label }) {
  return (
    <label className="search">
      <Icon d={IC.search} />
      <span className="sr-only">{label}</span>
      <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} enterKeyHint="search" autoComplete="off" />
    </label>
  );
}

export function Segmented({ items, value, onChange, label }) {
  return (
    <div className="seg" role="tablist" aria-label={label}>
      {items.map(([key, text]) => (
        <button key={key} type="button" role="tab" aria-selected={value === key} onClick={() => onChange(key)}>{text}</button>
      ))}
    </div>
  );
}

export function FavButton({ on, onToggle, className = 'fav-btn', size = 20, style }) {
  return (
    <button type="button" className={className} style={style} aria-label={on ? 'Retirer des favoris' : 'Ajouter aux favoris'} aria-pressed={on} onClick={onToggle}>
      <Icon d={IC.heart} size={size} sw={2} fill={on ? 'var(--accent)' : 'none'} />
    </button>
  );
}

export function CocktailCard({ c, fav, link, onToggleFav, delay = 0 }) {
  return (
    <div className="ccard up" style={{ background: c.bg, animationDelay: `${delay}s` }}>
      <a className="ccard-main" {...link}>
        <span className="ccard-art"><CocktailArt c={c} /></span>
        <span className="ccard-name">{c.name}</span>
        <span className="ccard-meta">{c.time} · {c.level}</span>
      </a>
      <FavButton on={fav} onToggle={onToggleFav} />
    </div>
  );
}

export function Thumb({ c }) {
  return (
    <span className="thumb" style={{ background: c.bg }}>
      <CocktailArt c={c} bubbles={0} stroke={4} />
    </span>
  );
}

// Lignes de résultats : cocktail faisable tout de suite, ou auquel il manque quelque chose.
export function ReadyRow({ c, link, note, delay = 0 }) {
  return (
    <a className="list-row up" style={{ animationDelay: `${delay}s` }} {...link}>
      <Thumb c={c} />
      <span className="col" style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <span style={{ fontWeight: 800, fontSize: 16 }}>{c.name}</span>
        <span className="small" style={{ color: '#1B7A5E', fontWeight: 600 }}>{note}</span>
      </span>
      <Icon d={IC.chevron} size={20} sw={2.4} />
    </a>
  );
}

// missing : noms des ingrédients absents. onHave : « J'en ai », quand il n'en manque
// qu'un ; addTo dit où il est ajouté.
export function MissRow({ c, link, note, missing, onHave, addTo = 'mon bar' }) {
  return (
    <div className="row" style={{ padding: 8, borderRadius: 20, background: '#fff' }}>
      <a className="list-row-main row" style={{ flex: 1, minWidth: 0, gap: 12 }} {...link}>
        <Thumb c={c} />
        <span className="col" style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <span style={{ fontWeight: 800, fontSize: 16 }}>{c.name}</span>
          {note && <span className="small" style={{ color: 'var(--muted2)', fontWeight: 600 }}>{note}</span>}
          <span className="small" style={{ color: 'var(--danger)', fontWeight: 600 }}>Manque : {missing.join(', ')}</span>
        </span>
      </a>
      {onHave && (
        <button type="button" className="btn-sm" style={{ flex: 'none', padding: '0 12px', fontSize: 13, background: 'var(--accent)' }}
          aria-label={`J’ai ${missing[0]}, l’ajouter à ${addTo}`} onClick={onHave}>
          <Icon d={IC.plus} size={14} sw={3} />J’en ai
        </button>
      )}
    </div>
  );
}

// Feuille modale en bas d'écran : Échap ferme, le focus reste dedans.
export function Sheet({ onClose, labelledBy, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const prev = document.activeElement;
    const el = ref.current;
    const first = el?.querySelector('input, button:not(:disabled), textarea, select');
    first?.focus({ preventScroll: true });
    const onKey = (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); onClose(); }
      if (e.key === 'Tab' && el) {
        const f = [...el.querySelectorAll('a[href], button:not(:disabled), input:not(:disabled), textarea, select')];
        if (!f.length) return;
        const a = f[0], z = f[f.length - 1];
        if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
        else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
      }
    };
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      prev?.focus?.({ preventScroll: true });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className="modal">
      <button type="button" aria-label="Fermer" tabIndex={-1} className="modal-backdrop fade" onClick={onClose} />
      <div ref={ref} role="dialog" aria-modal="true" aria-labelledby={labelledBy} className="modal-sheet slide-up">
        <span className="grabber" aria-hidden="true" />
        {children}
      </div>
    </div>
  );
}
