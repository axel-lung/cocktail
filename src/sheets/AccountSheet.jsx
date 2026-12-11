import { useState } from 'react';
import { ACCENTS } from '../../shared/catalog.js';
import { Icon, IC, Sheet } from '../components.jsx';
import { linkProps, PATHS } from '../lib.js';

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

function PasswordForm({ actions, toast, onDone }) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    if (!current) return setError('Indique ton mot de passe actuel.');
    if (next.length < 8) return setError('Le nouveau mot de passe doit faire au moins 8 caractères.');
    setBusy(true);
    setError('');
    try {
      await actions.changePassword(current, next);
      toast('Mot de passe changé. Tes autres appareils sont déconnectés.');
      onDone();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
    return undefined;
  };
  return (
    <form className="col" style={{ gap: 12 }} onSubmit={submit} noValidate>
      <label className="field">Mot de passe actuel
        <input className="input" type={show ? 'text' : 'password'} value={current} onChange={(e) => setCurrent(e.target.value)}
          autoComplete="current-password" maxLength={200} required />
      </label>
      <label className="field">Nouveau mot de passe
        <input className="input" type={show ? 'text' : 'password'} value={next} onChange={(e) => setNext(e.target.value)}
          autoComplete="new-password" maxLength={200} required aria-describedby="new-pw-hint" />
      </label>
      <div className="row-between" style={{ marginTop: -6 }}>
        <span id="new-pw-hint" className="small muted">8 caractères minimum.</span>
        <button type="button" className="link-btn" aria-pressed={show} onClick={() => setShow(!show)}>{show ? 'Masquer' : 'Afficher'}</button>
      </div>
      {error && <p className="error-text" role="alert">{error}</p>}
      <div className="grid2" style={{ gap: 8 }}>
        <button type="button" className="btn" onClick={onDone}>Annuler</button>
        <button type="submit" className="btn btn-dark" disabled={busy}>{busy ? 'Un instant…' : 'Enregistrer'}</button>
      </div>
    </form>
  );
}

export default function AccountSheet({ ctx, onClose }) {
  const { s, actions, toast } = ctx;
  const user = s.user;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [editPw, setEditPw] = useState(false);

  // Après déconnexion, App ferme cette feuille et on redevient visiteur.
  const logout = async () => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await actions.auth('logout');
      toast('Tu es déconnecté.');
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  };

  const header = (
    <div className="row-between">
      <h2 id="account-title" className="h2-lg">{user ? 'Mon compte' : 'Réglages'}</h2>
      <button type="button" className="icon-btn" aria-label="Fermer" onClick={onClose}><Icon d={IC.x} size={20} sw={2.6} /></button>
    </div>
  );
  const accent = <AccentPicker value={s.prefs.accent} onChange={(v) => actions.setPref('accent', v)} />;

  if (!user) {
    const login = linkProps(PATHS.login);
    return (
      <Sheet onClose={onClose} labelledBy="account-title">
        {header}
        <p className="notice">Ton bar, tes favoris et tes réglages sont gardés dans ce navigateur, sans compte.</p>
        {accent}
        <a className="btn" {...login} onClick={(e) => { login.onClick(e); onClose(); }}>Connexion gestionnaire</a>
      </Sheet>
    );
  }

  return (
    <Sheet onClose={onClose} labelledBy="account-title">
      {header}
      <div className="row" style={{ gap: 12 }}>
        <span className="avatar" aria-hidden="true" style={{ background: 'var(--accent)' }}>{user.username[0].toUpperCase()}</span>
        <p style={{ fontSize: 15 }}><strong>{user.username}</strong><br /><span className="muted">Gestionnaire</span></p>
      </div>
      <p className="notice">
        Tu peux modifier toutes les recettes, et ajouter ou supprimer des recettes et ingrédients maison. Tout le monde voit tes changements.
        Connecte-toi sur un autre appareil pour retrouver ton bar et tes favoris.
      </p>
      {accent}
      {editPw ? (
        <PasswordForm actions={actions} toast={toast} onDone={() => setEditPw(false)} />
      ) : (
        <>
          {error && <p className="error-text" role="alert">{error}</p>}
          <div className="grid2" style={{ gap: 8 }}>
            <button type="button" className="btn" onClick={() => setEditPw(true)}>Changer de mot de passe</button>
            <button type="button" className="btn" disabled={busy} onClick={logout}>Se déconnecter</button>
          </div>
        </>
      )}
    </Sheet>
  );
}
