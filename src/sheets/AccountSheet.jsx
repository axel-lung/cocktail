import { useState } from 'react';
import { ACCENTS } from '../../shared/catalog.js';
import { Icon, IC, Sheet } from '../components.jsx';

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
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirm, setConfirm] = useState(false);

  // Après déconnexion ou suppression, App affiche l'écran de connexion.
  const run = async (kind, message) => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await actions.auth(kind);
      toast(message);
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  };

  const remove = () => {
    if (!confirm) { setConfirm(true); return; }
    run('delete', 'Ton compte a été supprimé.');
  };

  return (
    <Sheet onClose={onClose} labelledBy="account-title">
      <div className="row-between">
        <h2 id="account-title" className="h2-lg">Mon compte</h2>
        <button type="button" className="icon-btn" aria-label="Fermer" onClick={onClose}><Icon d={IC.x} size={20} sw={2.6} /></button>
      </div>
      <div className="row" style={{ gap: 12 }}>
        <span className="avatar" aria-hidden="true" style={{ background: 'var(--accent)' }}>{user.username[0].toUpperCase()}</span>
        <p style={{ fontSize: 15 }}>Connecté en tant que <strong>{user.username}</strong></p>
      </div>
      <p className="notice">Ton bar, tes favoris et tes créations sont enregistrés sur ton compte : connecte-toi sur un autre appareil pour les retrouver.</p>
      <AccentPicker value={s.prefs.accent} onChange={(v) => actions.setPref('accent', v)} />
      {error && <p className="error-text" role="alert">{error}</p>}
      <div className="grid2" style={{ gap: 8 }}>
        <button type="button" className="btn" disabled={busy} onClick={() => run('logout', 'Tu es déconnecté.')}>Se déconnecter</button>
        <button type="button" className={`btn btn-danger${confirm ? ' armed' : ''}`} disabled={busy} onClick={remove} onBlur={() => setConfirm(false)}>
          {confirm ? 'Confirmer' : 'Supprimer mon compte'}
        </button>
      </div>
      {confirm && <p className="small" style={{ color: 'var(--danger)', fontWeight: 600 }}>Ton compte, ton bar, tes favoris et tes recettes seront définitivement effacés.</p>}
    </Sheet>
  );
}
