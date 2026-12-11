import { useState } from 'react';
import { Lime, Segmented } from '../components.jsx';

// Le site est privé : tant qu'on n'est pas connecté, on ne voit que cet écran.
export default function Login({ ctx }) {
  const { s, actions, toast } = ctx;
  const [mode, setMode] = useState('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [invite, setInvite] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const register = s.signup && mode === 'register';

  const run = async (kind, body, done) => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const d = await actions.auth(kind, body);
      toast(done(d));
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  };

  const submit = (e) => {
    e.preventDefault();
    const u = username.trim();
    if (register) {
      if (!invite.trim()) return setError('Indique le code d’invitation.');
      if (!/^[\p{L}\p{N}_.-]{3,24}$/u.test(u)) return setError('Ton pseudo doit faire 3 à 24 caractères (lettres, chiffres, . _ -).');
      if (password.length < 8) return setError('Ton mot de passe doit faire au moins 8 caractères.');
      return run('register', { username: u, password, invite: invite.trim() }, (d) => `Bienvenue, ${d.user?.username || u} !`);
    }
    if (!u || !password) return setError('Indique ton pseudo et ton mot de passe.');
    return run('login', { username: u, password }, (d) => `Content de te revoir, ${d.user?.username || u} !`);
  };

  return (
    <main id="contenu" className="gate">
      <div className="col up" style={{ gap: 14, alignItems: 'center', textAlign: 'center' }}>
        <Lime size={64} className="" />
        <h1 className="title">Shaker</h1>
        <p className="muted" style={{ fontSize: 15 }}>
          {register ? 'Crée ton compte avec le code d’invitation.' : 'Connecte-toi pour retrouver ton bar, tes favoris et tes recettes.'}
        </p>
      </div>

      {s.signup && (
        <div className="up" style={{ animationDelay: '.05s' }}>
          <Segmented label="Compte" value={mode} onChange={(m) => { setMode(m); setError(''); }}
            items={[['login', 'Se connecter'], ['register', 'Créer un compte']]} />
        </div>
      )}

      <form className="col up" style={{ gap: 12, animationDelay: '.1s' }} onSubmit={submit} noValidate>
        {register && (
          <label className="field">Code d’invitation
            <input className="input" type="text" name="invite" value={invite} onChange={(e) => setInvite(e.target.value)}
              autoComplete="off" autoCapitalize="none" spellCheck="false" maxLength={200} required />
          </label>
        )}
        <label className="field">Pseudo
          <input className="input" type="text" name="username" value={username} onChange={(e) => setUsername(e.target.value)}
            autoComplete="username" autoCapitalize="none" spellCheck="false" maxLength={24} required />
        </label>
        <label className="field">Mot de passe
          <input className="input" type={show ? 'text' : 'password'} name="password" value={password} onChange={(e) => setPassword(e.target.value)}
            autoComplete={register ? 'new-password' : 'current-password'} maxLength={200} required
            aria-describedby={register ? 'pw-hint' : undefined} />
        </label>
        <div className="row-between" style={{ marginTop: -6 }}>
          {register ? <span id="pw-hint" className="small muted">8 caractères minimum.</span> : <span />}
          <button type="button" className="link-btn" aria-pressed={show} onClick={() => setShow(!show)}>{show ? 'Masquer' : 'Afficher'} le mot de passe</button>
        </div>
        {error && <p className="error-text" role="alert">{error}</p>}
        <button type="submit" className="btn btn-dark" disabled={busy} style={{ minHeight: 52 }}>
          {busy ? 'Un instant…' : register ? 'Créer mon compte' : 'Se connecter'}
        </button>
      </form>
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
