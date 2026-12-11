import { useState } from 'react';
import { Icon, IC, Lime } from '../components.jsx';
import { goBack } from '../lib.js';

// Réservé aux gestionnaires (et à l'admin) : le reste du site se consulte sans compte.
// Une fois connecté, App ramène à la page précédente.
export default function Login({ ctx }) {
  const { actions, toast } = ctx;
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    const u = username.trim();
    if (!u || !password) return setError('Indique ton pseudo et ton mot de passe.');
    if (busy) return undefined;
    setBusy(true);
    setError('');
    try {
      const d = await actions.auth('login', { username: u, password });
      toast(`Content de te revoir, ${d.user?.username || u} !`);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
    return undefined;
  };

  return (
    <main id="contenu" className="gate">
      <button type="button" className="icon-btn gate-back" aria-label="Retour" onClick={() => goBack('/')}><Icon d={IC.back} size={22} sw={2.4} /></button>
      <div className="col up" style={{ gap: 14, alignItems: 'center', textAlign: 'center' }}>
        <Lime size={64} className="" />
        <h1 className="title">Espace gestionnaires</h1>
        <p className="muted" style={{ fontSize: 15 }}>Connecte-toi pour ajouter des recettes et des ingrédients, et modifier toutes les recettes.</p>
      </div>

      <form className="col up" style={{ gap: 12, animationDelay: '.05s' }} onSubmit={submit} noValidate>
        <label className="field">Pseudo
          <input className="input" type="text" name="username" value={username} onChange={(e) => setUsername(e.target.value)}
            autoComplete="username" autoCapitalize="none" spellCheck="false" maxLength={24} required />
        </label>
        <label className="field">Mot de passe
          <input className="input" type={show ? 'text' : 'password'} name="password" value={password} onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password" maxLength={200} required />
        </label>
        <div className="row-between" style={{ marginTop: -6 }}>
          <span />
          <button type="button" className="link-btn" aria-pressed={show} onClick={() => setShow(!show)}>{show ? 'Masquer' : 'Afficher'} le mot de passe</button>
        </div>
        {error && <p className="error-text" role="alert">{error}</p>}
        <button type="submit" className="btn btn-dark" disabled={busy} style={{ minHeight: 52 }}>
          {busy ? 'Un instant…' : 'Se connecter'}
        </button>
      </form>
      <p className="small muted up" style={{ textAlign: 'center', animationDelay: '.1s' }}>Pas besoin de compte pour consulter le site. Pour devenir gestionnaire, demande à l’administrateur.</p>
    </main>
  );
}

export function Offline({ onRetry }) {
  const [busy, setBusy] = useState(false);
  const retry = async () => {
    setBusy(true);
    await onRetry();
    setBusy(false);
  };
  return (
    <main id="contenu" className="gate" style={{ textAlign: 'center', alignItems: 'center' }}>
      <Lime size={64} className="" />
      <h1 className="h2-lg">Serveur injoignable</h1>
      <p className="muted">Vérifie ta connexion, puis réessaie.</p>
      <button type="button" className="btn btn-dark" disabled={busy} onClick={retry}>{busy ? 'Un instant…' : 'Réessayer'}</button>
    </main>
  );
}
