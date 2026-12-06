import { useState } from 'react';
import { ACCENTS } from '../../shared/catalog.js';
import { Icon, IC, Segmented, Sheet } from '../components.jsx';

function AccentPicker({ value, onChange }) {
  return (
    <fieldset>
      <legend>Couleur de l’app</legend>
      <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
        {ACCENTS.map(([hex, label]) => (
          <button key={hex} type="button" className="swatch" aria-label={label} aria-pressed={value === hex} style={{ background: hex }} onClick={() => onChange(hex)} />
        ))}
      </div>
    </fieldset>
  );
}

export default function AccountSheet({ ctx, onClose }) {
  const { s, actions, toast } = ctx;
  const user = s.user;
  const [mode, setMode] = useState('register');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirm, setConfirm] = useState(false);
  const hasData = s.stock.length > 0 || s.favs.length > 0 || s.recipes.length > 0 || Object.keys(s.customIng).length > 0;

  const run = async (kind, body, done) => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const d = await actions.auth(kind, body);
      toast(done(d));
      onClose();
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  };

  const submit = (e) => {
    e.preventDefault();
    const u = username.trim();
    if (mode === 'register') {
      if (!/^[\p{L}\p{N}_.-]{3,24}$/u.test(u)) return setError('Ton pseudo doit faire 3 à 24 caractères (lettres, chiffres, . _ -).');
      if (password.length < 8) return setError('Ton mot de passe doit faire au moins 8 caractères.');
      return run('register', { username: u, password }, (d) => `Bienvenue, ${d.user?.username || u} ! Ton bar est enregistré.`);
    }
    if (!u || !password) return setError('Indique ton pseudo et ton mot de passe.');
    return run('login', { username: u, password }, (d) => `Content de te revoir, ${d.user?.username || u} !`);
  };

  const remove = () => {
    if (!confirm) { setConfirm(true); return; }
    run('delete', undefined, () => (user ? 'Ton compte a été supprimé.' : 'Tes données ont été effacées.'));
  };

  return (
    <Sheet onClose={onClose} labelledBy="account-title">
      <div className="row-between">
        <h2 id="account-title" className="h2-lg">{user ? 'Mon compte' : 'Garder mon bar'}</h2>
        <button type="button" className="icon-btn" aria-label="Fermer" onClick={onClose}><Icon d={IC.x} size={20} sw={2.6} /></button>
      </div>

      {user ? (
        <>
          <div className="row" style={{ gap: 12 }}>
            <span className="avatar" aria-hidden="true" style={{ background: 'var(--accent)' }}>{user.username[0].toUpperCase()}</span>
            <p style={{ fontSize: 15 }}>Connecté en tant que <strong>{user.username}</strong></p>
          </div>
          <p className="notice">Ton bar, tes favoris et tes créations sont enregistrés sur ton compte : connecte-toi sur un autre appareil pour les retrouver.</p>
          <AccentPicker value={s.prefs.accent} onChange={(v) => actions.setPref('accent', v)} />
          {error && <p className="error-text" role="alert">{error}</p>}
          <div className="grid2" style={{ gap: 8 }}>
            <button type="button" className="btn" disabled={busy} onClick={() => run('logout', undefined, () => 'Tu es déconnecté.')}>Se déconnecter</button>
            <button type="button" className={`btn btn-danger${confirm ? ' armed' : ''}`} disabled={busy} onClick={remove} onBlur={() => setConfirm(false)}>
              {confirm ? 'Confirmer' : 'Supprimer mon compte'}
            </button>
          </div>
          {confirm && <p className="small" style={{ color: 'var(--danger)', fontWeight: 600 }}>Ton compte, ton bar, tes favoris et tes recettes seront définitivement effacés.</p>}
        </>
      ) : (
        <>
          <p className="notice">
            Sans compte, ton bar, tes favoris et tes créations restent sur ce navigateur. Crée un compte pour ne rien perdre et les retrouver sur tous tes appareils.
          </p>
          <Segmented label="Compte" value={mode} onChange={(m) => { setMode(m); setError(''); }}
            items={[['register', 'Créer un compte'], ['login', 'Se connecter']]} />
          <form className="col" style={{ gap: 12 }} onSubmit={submit} noValidate>
            <label className="field">Pseudo
              <input className="input" type="text" name="username" value={username} onChange={(e) => setUsername(e.target.value)}
                autoComplete="username" autoCapitalize="none" spellCheck="false" maxLength={24} required />
            </label>
            <label className="field">Mot de passe
              <input className="input" type={show ? 'text' : 'password'} name="password" value={password} onChange={(e) => setPassword(e.target.value)}
                autoComplete={mode === 'register' ? 'new-password' : 'current-password'} maxLength={200} required
                aria-describedby={mode === 'register' ? 'pw-hint' : undefined} />
            </label>
            <div className="row-between" style={{ marginTop: -6 }}>
              {mode === 'register' ? <span id="pw-hint" className="small muted">8 caractères minimum.</span> : <span />}
              <button type="button" className="link-btn" aria-pressed={show} onClick={() => setShow(!show)}>{show ? 'Masquer' : 'Afficher'} le mot de passe</button>
            </div>
            {error && <p className="error-text" role="alert">{error}</p>}
            {mode === 'login' && hasData && <p className="small muted">Ce que tu as fait sans compte sera ajouté à ton compte.</p>}
            <button type="submit" className="btn btn-dark" disabled={busy} style={{ minHeight: 52 }}>
              {busy ? 'Un instant…' : mode === 'register' ? 'Créer mon compte' : 'Se connecter'}
            </button>
          </form>
          <AccentPicker value={s.prefs.accent} onChange={(v) => actions.setPref('accent', v)} />
          {hasData && (
            <>
              <button type="button" className={`btn btn-danger${confirm ? ' armed' : ''}`} disabled={busy} onClick={remove} onBlur={() => setConfirm(false)}>
                {confirm ? 'Confirmer : tout effacer' : 'Effacer mes données'}
              </button>
              {confirm && <p className="small" style={{ color: 'var(--danger)', fontWeight: 600 }}>Ton bar, tes favoris et tes recettes de ce navigateur seront définitivement effacés.</p>}
            </>
          )}
        </>
      )}
    </Sheet>
  );
}
