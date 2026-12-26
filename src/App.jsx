import { useCallback, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { builtin, COCKTAILS, ING } from '../shared/catalog.js';
import { goBack, linkProps, NAV_KEYS, parseRoute, PATHS, toCocktail, useLocation } from './lib.js';
import { useStore } from './store.js';
import { Icon, Lime } from './components.jsx';
import Home from './screens/Home.jsx';
import Recipes from './screens/Recipes.jsx';
import Detail from './screens/Detail.jsx';
import Bar from './screens/Bar.jsx';
import Ideas from './screens/Ideas.jsx';
import Shaker from './screens/Shaker.jsx';
import Mine from './screens/Mine.jsx';
import Editor from './screens/Editor.jsx';
import Login, { Offline } from './screens/Login.jsx';
import Admin from './screens/Admin.jsx';
import IngredientSheet from './sheets/IngredientSheet.jsx';
import AccountSheet from './sheets/AccountSheet.jsx';

const TABS = [
  ['home', 'Accueil', 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z'],
  ['recipes', 'Recettes', 'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 21V5M8 7h7M8 11h5'],
  ['bar', 'Mon bar', 'M10 2h4v4l2 3v12a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V9l2-3zM8 13h8'],
  ['shaker', 'Shaker', 'M9 2h6v3H9zM7 5h10l-1 4H8zM8 9h8l-1.5 12a1 1 0 0 1-1 1h-3a1 1 0 0 1-1-1z'],
  ['favs', 'Favoris', 'M12 20s-7-4.4-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-2 4.6-9 9-9 9z'],
];
const TITLES = { home: 'Shaker — cocktails à la maison', recipes: 'Recettes', bar: 'Mon bar', shaker: 'Shaker surprise', favs: 'Mes cocktails', ideas: 'Avec quoi ce soir ?', create: 'Recette maison', login: 'Connexion', notfound: 'Page introuvable' };

export default function App() {
  // ----- toasts -----
  const [toastMsg, setToastMsg] = useState(null);
  const toast = useCallback((m) => setToastMsg({ m, k: Date.now() }), []);
  useEffect(() => {
    if (!toastMsg) return undefined;
    const t = setTimeout(() => setToastMsg(null), 4000);
    return () => clearTimeout(t);
  }, [toastMsg]);

  const { s, actions, reload } = useStore(toast);
  const loc = useLocation();
  const route = parseRoute(loc.path);

  // État d'interface conservé d'un écran à l'autre (filtres, onglets…)
  const [ui, setUiState] = useState({ q: '', cat: 'Tous', barTab: 'ing', barCat: 'Tous', barQ: '', favTab: 'favs', pick: null, ideas: [], ideasQ: '', ideasMore: false });
  const setUi = useCallback((patch) => setUiState((u) => ({ ...u, ...patch })), []);
  const [sheet, setSheet] = useState(null);

  const A = s.prefs.accent;
  useEffect(() => { document.documentElement.style.setProperty('--accent', A); }, [A]);

  // ----- données dérivées -----
  const I = useMemo(() => ({ ...ING, ...s.customIng }), [s.customIng]);
  // Recettes de base (dans leur version modifiée s'il y en a une), puis recettes maison.
  const { all, mine } = useMemo(() => {
    const url = (kind, id) => (s[kind][id] ? `/${kind}/${id}?v=${s[kind][id]}` : undefined);
    const withMedia = (c) => ({ ...c, photo: url('photos', c.id), video: url('videos', c.id) });
    const saved = s.recipes.map((r) => toCocktail(r, I));
    const own = saved.filter((c) => c.mine).map(withMedia);
    return { mine: own, all: [...COCKTAILS.map((c) => withMedia(saved.find((x) => x.id === c.id) || c)), ...own] };
  }, [s.recipes, s.photos, s.videos, I]);
  const stockSet = useMemo(() => new Set(s.stock), [s.stock]);
  const favSet = useMemo(() => new Set(s.favs), [s.favs]);
  const noAlc = s.prefs.noAlc;
  const ok = useCallback((c) => !noAlc || !c.alc, [noAlc]);
  const bar = useMemo(() => {
    const withMiss = all.filter(ok).map((c) => ({ c, miss: c.ing.map((x) => x[0]).filter((id) => !stockSet.has(id)) }));
    const unlocks = {};
    withMiss.forEach((x) => { if (x.miss.length === 1) unlocks[x.miss[0]] = (unlocks[x.miss[0]] || 0) + 1; });
    return {
      ready: withMiss.filter((x) => x.miss.length === 0).map((x) => x.c),
      almost: withMiss.filter((x) => x.miss.length === 1).map((x) => ({ c: x.c, missId: x.miss[0] })),
      unlocks,
    };
  }, [all, ok, stockSet]);

  // ----- navigation -----
  const navKey = NAV_KEYS.includes(route.screen) ? route.screen
    : route.screen === 'ideas' ? 'home'
      : route.screen === 'create' && !builtin(route.id) ? 'favs'
        : NAV_KEYS.includes(loc.state.from) ? loc.state.from : 'recipes';
  const open = useCallback((c) => linkProps(`/recettes/${c.id}`, { state: { from: navKey } }), [navKey]);

  useLayoutEffect(() => {
    window.scrollTo(0, loc.pop ? loc.state.scroll || 0 : 0);
  }, [loc]);

  const detailCocktail = route.screen === 'detail' ? all.find((c) => c.id === route.id) : null;
  const signedIn = Boolean(s.user);
  const role = s.user?.role;
  useEffect(() => {
    if (role === 'admin') { document.title = 'Administration — Shaker'; return; }
    const t = route.screen === 'detail' ? (detailCocktail ? detailCocktail.name : 'Recette introuvable') : TITLES[route.screen];
    document.title = route.screen === 'home' ? t : `${t} — Shaker`;
  }, [route.screen, detailCocktail, role]);
  // Connexion ou déconnexion : on ferme la feuille éventuellement ouverte.
  useEffect(() => { setSheet(null); }, [signedIn]);
  // Une fois connecté, on quitte l'écran de connexion pour la page d'où l'on venait.
  useEffect(() => { if (signedIn && route.screen === 'login') goBack('/'); }, [signedIn, route.screen]);

  const openIngSheet = useCallback((opts = {}) => setSheet({ type: 'ing', ...opts }), []);
  const openAccount = useCallback(() => setSheet({ type: 'account' }), []);
  const closeSheet = useCallback(() => setSheet(null), []);

  if (!s.loaded) {
    return <div className="splash" aria-busy="true"><Lime size={72} /><span className="sr-only">Chargement…</span></div>;
  }

  const toasts = (
    <div role="status" aria-live="polite">
      {toastMsg && <div key={toastMsg.k} className="toast">{toastMsg.m}</div>}
    </div>
  );
  if (s.loadError) return <><Offline onRetry={reload} />{toasts}</>;

  // Sans compte on consulte ; seuls les gestionnaires modifient les recettes (toutes,
  // celles de base comprises) et les ingrédients maison, communs à tous.
  const canEdit = role === 'manager';
  const ctx = { s, actions, I, all, mine, ok, stockSet, favSet, bar, ui, setUi, open, navKey, openIngSheet, openAccount, toast, canEdit };
  if (role === 'admin') return <><Admin ctx={ctx} />{toasts}</>;
  if (route.screen === 'login') return <><Login ctx={ctx} />{toasts}</>;

  let screen;
  switch (route.screen) {
    case 'home': screen = <Home ctx={ctx} />; break;
    case 'recipes': screen = <Recipes ctx={ctx} />; break;
    case 'detail': screen = <Detail key={route.id} ctx={ctx} c={detailCocktail} />; break;
    case 'bar': screen = <Bar ctx={ctx} />; break;
    case 'ideas': screen = <Ideas ctx={ctx} />; break;
    case 'shaker': screen = <Shaker ctx={ctx} />; break;
    case 'favs': screen = <Mine ctx={ctx} />; break;
    case 'create':
      screen = canEdit
        ? <Editor key={route.id || loc.state.base || 'new'} ctx={ctx} editId={route.id} baseId={loc.state.base} />
        : (
          <div className="page">
            <h1 className="title">Réservé aux gestionnaires</h1>
            <p className="empty">Il faut un compte pour ajouter ou modifier des recettes. <a {...linkProps(PATHS.login)}>Se connecter</a></p>
          </div>
        );
      break;
    default:
      screen = (
        <div className="page">
          <h1 className="title">Oups…</h1>
          <p className="empty">Cette page n’existe pas. <a {...linkProps('/')}>Retour à l’accueil</a></p>
        </div>
      );
  }

  return (
    <div className="app">
      <main id="contenu">{screen}</main>

      <nav className="nav" aria-label="Navigation principale">
        {TABS.map(([k, label, d]) => (
          <a key={k} {...linkProps(PATHS[k])} aria-current={navKey === k ? 'page' : undefined}>
            <span className="nav-ico"><Icon d={d} size={22} sw={2} /></span>
            {label}
          </a>
        ))}
      </nav>

      {sheet?.type === 'ing' && <IngredientSheet ctx={ctx} opts={sheet} onClose={closeSheet} />}
      {sheet?.type === 'account' && <AccountSheet ctx={ctx} onClose={closeSheet} />}
      {toasts}
    </div>
  );
}
