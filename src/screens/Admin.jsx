import { useCallback, useEffect, useState } from 'react';
import { Lime, Segmented } from '../components.jsx';
import { api, ROLE_LABEL } from '../lib.js';

// Le compte admin ne sert qu'à gérer les comptes : il ne voit que cet écran.
const ROLE_ITEMS = [['manager', ROLE_LABEL.manager], ['user', ROLE_LABEL.user]];
const ROLE_HINT = {
  manager: 'Ajoute, modifie et supprime les recettes et ingrédients maison.',
  user: 'Consulte les recettes ; garde son bar, ses favoris et ses réglages.',
};
const USERNAME_RE = /^[\p{L}\p{N}_.-]{3,24}$/u;

function PasswordField({ id, value, onChange, label = 'Mot de passe' }) {
  const [show, setShow] = useState(false);
  return (
    <div className="col" style={{ gap: 6 }}>
      <label className="field" htmlFor={id}>{label}</label>
      <input id={id} className="input" type={show ? 'text' : 'password'} value={value} onChange={(e) => onChange(e.target.value)}
        autoComplete="new-password" maxLength={200} required aria-describedby={`${id}-hint`} />
      <div className="row-between">
        <span id={`${id}-hint`} className="small muted">8 caractères minimum.</span>
        <button type="button" className="link-btn" aria-pressed={show} onClick={() => setShow(!show)}>{show ? 'Masquer' : 'Afficher'}</button>
      </div>
    </div>
  );
}

function NewAccount({ onCreated, toast }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('user');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    const u = username.trim();
    if (!USERNAME_RE.test(u)) return setError('Le pseudo doit faire 3 à 24 caractères (lettres, chiffres, . _ -).');
    if (password.length < 8) return setError('Le mot de passe doit faire au moins 8 caractères.');
    setBusy(true);
    setError('');
    try {
      const { user } = await api('POST', '/api/admin/users', { username: u, password, role });
      onCreated(user);
      toast(`Compte « ${user.username} » créé (${ROLE_LABEL[user.role].toLowerCase()}).`);
      setUsername('');
      setPassword('');
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
    return undefined;
  };

  return (
    <section className="panel up" style={{ animationDelay: '.05s', background: '#E9E2FF' }} aria-labelledby="new-title">
      <h2 id="new-title" className="h2-lg">Nouveau compte</h2>
      <form className="col" style={{ gap: 12 }} onSubmit={submit} noValidate>
        <label className="field">Pseudo
          <input className="input" type="text" value={username} onChange={(e) => setUsername(e.target.value)}
            autoComplete="off" autoCapitalize="none" spellCheck="false" maxLength={24} required />
        </label>
        <PasswordField id="new-pw" value={password} onChange={setPassword} />
        <div className="col" style={{ gap: 6 }}>
          <span className="field">Rôle</span>
          <Segmented label="Rôle" value={role} onChange={setRole} items={ROLE_ITEMS} />
          <span className="small" style={{ color: 'var(--muted2)' }}>{ROLE_HINT[role]}</span>
        </div>
        {error && <p className="error-text" role="alert">{error}</p>}
        <button type="submit" className="btn btn-dark" disabled={busy} style={{ minHeight: 52 }}>{busy ? 'Un instant…' : 'Créer le compte'}</button>
      </form>
    </section>
  );
}

function AccountRow({ u, onChanged, onRemoved, toast }) {
  const [mode, setMode] = useState(null); // null | 'pw' | 'del'
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const call = async (fn) => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await fn();
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  };
  const setRole = (role) => role !== u.role && call(async () => {
    const { user } = await api('PATCH', `/api/admin/users/${u.id}`, { role });
    onChanged(user);
    toast(`${user.username} est maintenant ${ROLE_LABEL[user.role].toLowerCase()}.`);
  });
  const savePassword = (e) => {
    e.preventDefault();
    if (password.length < 8) return setError('Le mot de passe doit faire au moins 8 caractères.');
    return call(async () => {
      await api('PATCH', `/api/admin/users/${u.id}`, { password });
      toast(`Nouveau mot de passe enregistré pour ${u.username}. Ses appareils sont déconnectés.`);
      setPassword('');
      setMode(null);
    });
  };
  const remove = () => call(async () => {
    await api('DELETE', `/api/admin/users/${u.id}`);
    onRemoved(u.id);
    toast(`Compte « ${u.username} » supprimé.`);
  });

  return (
    <li className="col" style={{ gap: 12, padding: 16, borderRadius: 24, background: '#fff', border: '2px solid var(--line)' }}>
      <div className="row" style={{ gap: 12 }}>
        <span className="avatar" aria-hidden="true" style={{ background: u.role === 'manager' ? 'var(--accent)' : '#fff', flex: 'none' }}>{u.username[0].toUpperCase()}</span>
        <span className="col" style={{ gap: 2, minWidth: 0 }}>
          <strong style={{ fontSize: 17, overflowWrap: 'anywhere' }}>{u.username}</strong>
          <span className="small muted">Créé le {new Date(u.created_at).toLocaleDateString('fr-FR')}</span>
        </span>
      </div>
      <Segmented label={`Rôle de ${u.username}`} value={u.role} onChange={setRole} items={ROLE_ITEMS} />
      {mode === 'pw' && (
        <form className="col" style={{ gap: 10 }} onSubmit={savePassword} noValidate>
          <PasswordField id={`pw-${u.id}`} value={password} onChange={setPassword} label={`Nouveau mot de passe de ${u.username}`} />
          <div className="grid2" style={{ gap: 8 }}>
            <button type="button" className="btn" onClick={() => { setMode(null); setPassword(''); setError(''); }}>Annuler</button>
            <button type="submit" className="btn btn-dark" disabled={busy}>Enregistrer</button>
          </div>
        </form>
      )}
      {mode === 'del' && (
        <p className="small" style={{ color: 'var(--danger)', fontWeight: 600 }}>
          Son bar, ses favoris et ses réglages seront effacés. Les recettes maison restent.
        </p>
      )}
      {error && <p className="error-text" role="alert">{error}</p>}
      {mode !== 'pw' && (
        <div className="grid2" style={{ gap: 8 }}>
          {mode === 'del' ? (
            <button type="button" className="btn" onClick={() => setMode(null)}>Annuler</button>
          ) : (
            <button type="button" className="btn" onClick={() => { setMode('pw'); setError(''); }}>Mot de passe</button>
          )}
          <button type="button" className={`btn btn-danger${mode === 'del' ? ' armed' : ''}`} disabled={busy}
            onClick={() => (mode === 'del' ? remove() : setMode('del'))}>
            {mode === 'del' ? 'Confirmer' : 'Supprimer'}
          </button>
        </div>
      )}
    </li>
  );
}

export default function Admin({ ctx }) {
  const { s, actions, toast } = ctx;
  const [users, setUsers] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoadError('');
    try {
      const d = await api('GET', '/api/admin/users');
      setUsers(d.users);
    } catch (err) {
      setLoadError(err.message);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const logout = async () => {
    setBusy(true);
    try {
      await actions.auth('logout');
      toast('Tu es déconnecté.');
    } catch (err) {
      toast(err.message);
      setBusy(false);
    }
  };
  const byName = (a, b) => a.username.localeCompare(b.username, 'fr', { sensitivity: 'base' });
  const managers = users ? users.filter((u) => u.role === 'manager').length : 0;

  return (
    <main id="contenu" className="admin">
      <header className="row-between up" style={{ flexWrap: 'wrap', rowGap: 12 }}>
        <span className="brand"><Lime size={36} className="" /> Administration</span>
        <button type="button" className="btn-sm" style={{ flex: 'none', whiteSpace: 'nowrap', padding: '0 16px' }} disabled={busy} onClick={logout}>Se déconnecter</button>
      </header>
      <p className="notice up">
        Connecté en tant que <strong>{s.user.username}</strong>. Ce compte sert uniquement à créer et gérer les comptes ;
        son mot de passe se change dans le fichier <code>.env</code> du serveur.
      </p>

      <NewAccount toast={toast} onCreated={(u) => setUsers((list) => [...(list || []), u].sort(byName))} />

      <section className="col up" style={{ gap: 12, animationDelay: '.1s' }} aria-labelledby="list-title">
        <div className="row-baseline">
          <h2 id="list-title" className="h2-lg">Comptes{users ? ` (${users.length})` : ''}</h2>
          {users && users.length > 0 && <span className="small muted">{managers} gestionnaire{managers > 1 ? 's' : ''}</span>}
        </div>
        {loadError && (
          <div className="col" style={{ gap: 8 }}>
            <p className="error-text" role="alert">{loadError}</p>
            <button type="button" className="btn" onClick={load}>Réessayer</button>
          </div>
        )}
        {!users && !loadError && <p className="muted" aria-busy="true">Chargement…</p>}
        {users && !users.length && <p className="empty">Aucun compte pour l’instant. Crée le premier ci-dessus.</p>}
        {users && users.length > 0 && (
          <ul className="col" style={{ gap: 10, listStyle: 'none', margin: 0, padding: 0 }}>
            {users.map((u) => (
              <AccountRow key={u.id} u={u} toast={toast}
                onChanged={(nu) => setUsers((list) => list.map((x) => (x.id === nu.id ? nu : x)))}
                onRemoved={(id) => setUsers((list) => list.filter((x) => x.id !== id))} />
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
